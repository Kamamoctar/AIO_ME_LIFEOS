import webpush from 'web-push'

interface Env {
  MISBAHA_SCHEDULES: KVNamespace
  ALLOWED_ORIGIN: string
  VAPID_CONTACT: string
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string
}

interface AnonymousSchedule {
  subscription: webpush.PushSubscription
  reminders: Array<{ at: string; key: string; sent?: boolean }>
  briefingTime?: string
  expiresAt: string
}

function cors(env: Env) {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN,
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    'vary': 'origin',
  }
}

async function endpointHash(endpoint: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function validSchedule(value: unknown): value is AnonymousSchedule {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<AnonymousSchedule>
  if (!candidate.subscription?.endpoint || !Array.isArray(candidate.reminders) || candidate.reminders.length > 100) return false
  if (!candidate.expiresAt || Number.isNaN(Date.parse(candidate.expiresAt))) return false
  const maxFuture = Date.now() + 49 * 3_600_000
  return candidate.reminders.every((reminder) => {
    const at = Date.parse(reminder.at)
    return Number.isFinite(at) && at > Date.now() - 5 * 60_000 && at < maxFuture && typeof reminder.key === 'string' && reminder.key.length < 180
  })
}

async function saveSchedule(request: Request, env: Env) {
  if (request.headers.get('origin') !== env.ALLOWED_ORIGIN) return new Response('Origin interdite', { status: 403, headers: cors(env) })
  const body: unknown = await request.json().catch(() => null)
  if (!validSchedule(body)) return new Response('Programme invalide', { status: 400, headers: cors(env) })
  const key = `schedule:${await endpointHash(body.subscription.endpoint)}`
  const ttl = Math.max(60, Math.min(48 * 3600, Math.floor((Date.parse(body.expiresAt) - Date.now()) / 1000)))
  await env.MISBAHA_SCHEDULES.put(key, JSON.stringify(body), { expirationTtl: ttl })
  return Response.json({ accepted: body.reminders.length, expiresAt: body.expiresAt }, { headers: cors(env) })
}

async function deliverDueReminders(env: Env) {
  webpush.setVapidDetails(env.VAPID_CONTACT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY)
  const now = Date.now()
  let cursor: string | undefined
  do {
    const page = await env.MISBAHA_SCHEDULES.list({ prefix: 'schedule:', cursor })
    for (const key of page.keys) {
      const schedule = await env.MISBAHA_SCHEDULES.get<AnonymousSchedule>(key.name, 'json')
      if (!schedule) continue
      let changed = false
      for (const reminder of schedule.reminders) {
        const at = Date.parse(reminder.at)
        if (!reminder.sent && at <= now && at > now - 2 * 60_000) {
          try {
            await webpush.sendNotification(schedule.subscription, JSON.stringify({
              title: 'Misbaha',
              body: 'Une fenêtre de récitation commence maintenant.',
              tag: reminder.key,
              url: '/?action=tasbih',
            }))
          } catch (error) {
            const status = (error as { statusCode?: number }).statusCode
            if (status === 404 || status === 410) {
              await env.MISBAHA_SCHEDULES.delete(key.name)
              break
            }
          }
          reminder.sent = true
          changed = true
        }
      }
      if (changed) {
        const ttl = Math.max(60, Math.floor((Date.parse(schedule.expiresAt) - now) / 1000))
        await env.MISBAHA_SCHEDULES.put(key.name, JSON.stringify(schedule), { expirationTtl: ttl })
      }
    }
    cursor = page.list_complete ? undefined : page.cursor
  } while (cursor)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) })
    const url = new URL(request.url)
    if (request.method === 'POST' && url.pathname === '/schedule') return saveSchedule(request, env)
    if (request.method === 'GET' && url.pathname === '/health') return Response.json({ ok: true })
    return new Response('Not found', { status: 404 })
  },
  async scheduled(_event: ScheduledEvent, env: Env, context: ExecutionContext) {
    context.waitUntil(deliverDueReminders(env))
  },
} satisfies ExportedHandler<Env>
