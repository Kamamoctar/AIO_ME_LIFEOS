export interface PlatformCapabilities {
  isIOS: boolean
  iosVersion: number | null
  isStandalone: boolean
  canPush: boolean
  canVibrate: boolean
  canWakeLock: boolean
}

export function getPlatformCapabilities(): PlatformCapabilities {
  const ua = navigator.userAgent
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const versionMatch = ua.match(/OS (\d+)[_.](\d+)/)
  const iosVersion = versionMatch ? Number(`${versionMatch[1]}.${versionMatch[2]}`) : null
  const standaloneMedia = window.matchMedia('(display-mode: standalone)').matches
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
  const isStandalone = standaloneMedia || navigatorWithStandalone.standalone === true
  return {
    isIOS,
    iosVersion,
    isStandalone,
    canPush: 'PushManager' in window && (!isIOS || (isStandalone && (iosVersion ?? 0) >= 16.4)),
    canVibrate: 'vibrate' in navigator && !isIOS,
    canWakeLock: 'wakeLock' in navigator,
  }
}
