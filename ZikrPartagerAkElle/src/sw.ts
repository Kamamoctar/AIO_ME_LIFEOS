/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare let self: ServiceWorkerGlobalScope

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
clientsClaim()
self.skipWaiting()
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

self.addEventListener('push', (event) => {
  let payload: { title?: string; body?: string; tag?: string; url?: string } = {}
  try { payload = event.data?.json() ?? {} } catch { payload = {} }
  event.waitUntil(self.registration.showNotification(payload.title ?? 'Misbaha', {
    body: payload.body ?? 'Une fenêtre de récitation commence maintenant.',
    tag: payload.tag ?? 'misbaha-reminder',
    icon: '/pwa-192x192.png',
    badge: '/badge-96x96.png',
    data: { url: payload.url ?? '/' },
    silent: false,
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/'
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
    const existing = windows.find((client) => 'focus' in client)
    if (existing) {
      await existing.focus()
      return existing.navigate(url)
    }
    return self.clients.openWindow(url)
  }))
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'SHOW_LOCAL_REMINDER') return
  const { tag, body } = event.data
  event.waitUntil(self.registration.showNotification('Misbaha', {
    body: body ?? 'Une récitation est prévue maintenant.',
    tag: tag ?? 'misbaha-local',
    icon: '/pwa-192x192.png',
    badge: '/badge-96x96.png',
  }))
})
