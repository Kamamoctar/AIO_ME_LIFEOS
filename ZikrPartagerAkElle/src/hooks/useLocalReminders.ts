import { useEffect, useRef } from 'react'
import type { AppSettings, ProgramItem } from '../types'

export function useLocalReminders(program: ProgramItem[], settings?: AppSettings) {
  const notified = useRef(new Set<string>())
  useEffect(() => {
    if (!settings) return
    const active = program.filter((item) => item.status === 'active' && (item.remainingCount ?? 1) > 0)
    if (active.length) void navigator.setAppBadge?.(active.length)
    else void navigator.clearAppBadge?.()
    if (!settings.notificationsEnabled || document.visibilityState !== 'visible') return
    for (const item of active) {
      if (notified.current.has(item.id)) continue
      notified.current.add(item.id)
      window.dispatchEvent(new CustomEvent('misbaha:reminder', { detail: item }))
      if ('Notification' in window && Notification.permission === 'granted') {
        navigator.serviceWorker?.controller?.postMessage({
          type: 'SHOW_LOCAL_REMINDER',
          tag: item.id,
          body: `La fenêtre « ${item.label} » est ouverte.`,
        })
      }
    }
  }, [program, settings])
}
