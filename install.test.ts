import { describe, it, expect, beforeEach } from 'vitest'
import {
  detectInstallPlatform,
  dismissInstallBanner,
  INSTALL_DISMISSED_KEY,
  isInstallDismissed,
} from './install'

describe('PWA install platform detection', () => {
  it('returns installed when already running in standalone mode', () => {
    expect(detectInstallPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', true, false)).toBe(
      'installed',
    )
    expect(detectInstallPlatform('Mozilla/5.0 (Linux; Android 15)', true, true)).toBe('installed')
  })

  it('returns native when beforeinstallprompt is available', () => {
    expect(detectInstallPlatform('Mozilla/5.0 (Linux; Android 15)', false, true)).toBe('native')
  })

  it('detects iOS on iPhone and iPadOS Safari', () => {
    expect(detectInstallPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', false, false)).toBe('ios')
    expect(detectInstallPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', false, false, 5)).toBe('ios')
  })

  it('falls back to android-manual on Android without native prompt and desktop-manual on desktop', () => {
    expect(detectInstallPlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9)', false, false)).toBe('android-manual')
    expect(detectInstallPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', false, false, 0)).toBe('desktop-manual')
  })

  it('persists install banner dismissal in localStorage', () => {
    const store = new Map<string, string>()
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    })

    expect(isInstallDismissed()).toBe(false)
    dismissInstallBanner()
    expect(store.get(INSTALL_DISMISSED_KEY)).toBe('1')
    expect(isInstallDismissed()).toBe(true)
  })
})
