export type InstallPlatform = 'installed' | 'native' | 'ios' | 'android-manual' | 'desktop-manual'

export const INSTALL_DISMISSED_KEY = 'still:install-dismissed'

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone === true) return true
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(display-mode: standalone)').matches
  }
  return false
}

export function detectInstallPlatform(
  userAgent: string,
  isStandalone: boolean,
  hasNativePrompt: boolean,
  maxTouchPoints = 0,
): InstallPlatform {
  if (isStandalone) return 'installed'
  if (hasNativePrompt) return 'native'
  const ua = userAgent || ''
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)
  if (isIos) return 'ios'
  if (/Android/i.test(ua)) return 'android-manual'
  return 'desktop-manual'
}

export function isInstallDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissInstallBanner(): void {
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1')
  } catch {
    /* ignore storage errors */
  }
}
