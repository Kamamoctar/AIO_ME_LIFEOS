import { useEffect } from 'react'

type WakeLockSentinel = { release: () => Promise<void>; released: boolean }
type NavigatorWithWakeLock = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinel> } }

export function useWakeLock(enabled = true) {
  useEffect(() => {
    if (!enabled) return
    let sentinel: WakeLockSentinel | null = null
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        sentinel = await (navigator as NavigatorWithWakeLock).wakeLock?.request('screen') ?? null
      } catch {
        sentinel = null
      }
    }
    const onVisibility = () => { if (document.visibilityState === 'visible') void acquire() }
    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinel && !sentinel.released) void sentinel.release()
    }
  }, [enabled])
}
