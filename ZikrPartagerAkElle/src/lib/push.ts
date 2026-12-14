import type { AppSettings, ProgramItem } from '../types'

function fromBase64Url(value: string) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
}

export async function enablePush() {
  const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
  if (!publicKey) throw new Error('La clé VAPID du serveur push n’est pas configurée.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Autorisation de notification refusée.')
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: fromBase64Url(publicKey),
  })
}

export async function sendAnonymousTomorrowSchedule(
  subscription: PushSubscription,
  items: ProgramItem[],
  settings: AppSettings,
) {
  const endpoint = import.meta.env.VITE_PUSH_ENDPOINT as string | undefined
  if (!endpoint) throw new Error('L’adresse du serveur push n’est pas configurée.')
  const reminders = items
    .filter((item) => item.kind !== 'libre')
    .map((item) => ({ at: item.start.toISOString(), key: item.id.replace(/:[^:]+:/, ':item:') }))
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      reminders,
      briefingTime: settings.briefingTime,
      expiresAt: new Date(Date.now() + 48 * 3_600_000).toISOString(),
    }),
  })
  if (!response.ok) throw new Error('Le serveur de notifications n’a pas accepté le programme.')
}
