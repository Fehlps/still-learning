import { isStandaloneDisplay } from './install'

export type ReminderState =
  | 'off'
  | 'active'
  | 'ios-install-required'
  | 'blocked'
  | 'unsupported'

export type ReminderSettings = {
  enabled: boolean
  lastNotifiedAt: number | null
  nextReminderAt: number | null
  stage: 1 | 2
}

export const REMINDER_STORAGE_KEY = 'still:reminders-v1'
export const REMINDER_INTERVAL_MS = 12 * 60 * 60 * 1000

const VAPID_PUBLIC_KEY = (
  import.meta as ImportMeta & { env?: Record<string, string | undefined> }
).env?.VITE_VAPID_PUBLIC_KEY ?? ''

export function hasVapidKey(): boolean {
  return VAPID_PUBLIC_KEY.trim().length > 20
}

export function isIosDevice(userAgent?: string, maxTouchPoints?: number): boolean {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  const tp = maxTouchPoints ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0)
  return /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && tp > 1)
}

export function isNotificationSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'Notification' in window && 'serviceWorker' in navigator
}

export function detectReminderState(params: {
  supported: boolean
  permission: NotificationPermission | 'unsupported'
  isIos: boolean
  isStandalone: boolean
  enabled: boolean
}): ReminderState {
  if (params.isIos && !params.isStandalone) return 'ios-install-required'
  if (!params.supported || params.permission === 'unsupported') return 'unsupported'
  if (params.permission === 'denied') return 'blocked'
  if (params.permission === 'granted' && params.enabled) return 'active'
  return 'off'
}

export function buildReminderPayload(params: {
  streak: number
  stage: 1 | 2
  minutes: number
}): { title: string; body: string; tag: string; actionTitle: string; url: string } {
  const streakLabel =
    params.streak > 0
      ? ` de ${params.streak} ${params.streak === 1 ? 'dia' : 'dias'}`
      : ''

  if (params.stage === 2) {
    return {
      title:
        params.streak > 0
          ? `Sua ofensiva${streakLabel} vence hoje`
          : 'Não deixe sua prática de hoje passar',
      body: 'Falta 1 missão rápida para não zerar sua sequência.',
      tag: 'still-learning-streak-urgent',
      actionTitle: 'Salvar ofensiva',
      url: '/?start=mission',
    }
  }

  return {
    title: 'Hora da sua Missão Diária',
    body: `${params.minutes} minutos de inglês hoje mantêm sua ofensiva${streakLabel} viva.`,
    tag: 'still-learning-streak-daily',
    actionTitle: 'Começar missão',
    url: '/?start=mission',
  }
}

export function computeNextReminderMs(params: {
  lastCompletedDay: string | null
  today: string
  lastNotifiedAt: number | null
  nextReminderAt: number | null
  now: number
}): number {
  const { lastCompletedDay, today, lastNotifiedAt, nextReminderAt, now } = params

  // If the learner already completed today's Missão Diária, silence until tomorrow's window
  if (lastCompletedDay === today) {
    const tomorrow = new Date(now)
    tomorrow.setHours(9, 0, 0, 0)
    if (tomorrow.getTime() <= now) {
      tomorrow.setDate(tomorrow.getDate() + 1)
    }
    return Math.max(REMINDER_INTERVAL_MS, tomorrow.getTime() - now)
  }

  if (nextReminderAt && nextReminderAt > now) {
    return nextReminderAt - now
  }

  if (lastNotifiedAt && lastNotifiedAt + REMINDER_INTERVAL_MS > now) {
    return lastNotifiedAt + REMINDER_INTERVAL_MS - now
  }

  return REMINDER_INTERVAL_MS
}

export function formatCountdown(ms: number): string {
  const clamped = Math.max(60_000, ms)
  const totalMinutes = Math.round(clamped / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours <= 0) return `${minutes}min`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${String(minutes).padStart(2, '0')}min`
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i)
  }
  return output
}

export function readReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDER_STORAGE_KEY)
    if (!raw) return { enabled: false, lastNotifiedAt: null, nextReminderAt: null, stage: 1 }
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>
    return {
      enabled: parsed.enabled === true,
      lastNotifiedAt: typeof parsed.lastNotifiedAt === 'number' ? parsed.lastNotifiedAt : null,
      nextReminderAt: typeof parsed.nextReminderAt === 'number' ? parsed.nextReminderAt : null,
      stage: parsed.stage === 2 ? 2 : 1,
    }
  } catch {
    return { enabled: false, lastNotifiedAt: null, nextReminderAt: null, stage: 1 }
  }
}

export function writeReminderSettings(settings: ReminderSettings): void {
  try {
    localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    /* ignore storage errors */
  }
}

export function getCurrentReminderState(enabled: boolean): ReminderState {
  const ios = isIosDevice()
  const standalone = isStandaloneDisplay()
  const supported = isNotificationSupported()
  const permission: NotificationPermission | 'unsupported' = supported
    ? Notification.permission
    : 'unsupported'
  return detectReminderState({ supported, permission, isIos: ios, isStandalone: standalone, enabled })
}

async function getPushSubscription(createIfMissing: boolean): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null
  const reg = await navigator.serviceWorker.ready
  const existing = await reg.pushManager.getSubscription()
  if (existing || !createIfMissing) return existing
  if (!hasVapidKey()) return null
  const keyBytes = urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes.buffer as ArrayBuffer,
  })
}

export async function enableReminders(meta: {
  streak: number
  minutes: number
  lastCompletedDay: string | null
}): Promise<{ ok: boolean; state: ReminderState; settings: ReminderSettings; error?: string }> {
  const ios = isIosDevice()
  const standalone = isStandaloneDisplay()
  if (ios && !standalone) {
    return {
      ok: false,
      state: 'ios-install-required',
      settings: readReminderSettings(),
    }
  }
  if (!isNotificationSupported()) {
    return {
      ok: false,
      state: 'unsupported',
      settings: readReminderSettings(),
      error: 'Este navegador não suporta notificações.',
    }
  }

  let permission: NotificationPermission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      state: permission === 'denied' ? 'blocked' : 'off',
      settings: readReminderSettings(),
    }
  }

  const now = Date.now()
  const nextSettings: ReminderSettings = {
    enabled: true,
    lastNotifiedAt: null,
    nextReminderAt: now + REMINDER_INTERVAL_MS,
    stage: 1,
  }
  writeReminderSettings(nextSettings)

  try {
    const subscription = await getPushSubscription(true)
    if (subscription) {
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'subscribe',
          subscription: subscription.toJSON(),
          streak: meta.streak,
          minutes: meta.minutes,
          lastCompletedDay: meta.lastCompletedDay,
          timezoneOffset: new Date().getTimezoneOffset(),
        }),
      }).catch(() => {})
    }
  } catch {
    /* Local notifications still work even if PushManager subscription fails */
  }

  return { ok: true, state: 'active', settings: nextSettings }
}

export async function disableReminders(): Promise<ReminderSettings> {
  const next: ReminderSettings = {
    enabled: false,
    lastNotifiedAt: null,
    nextReminderAt: null,
    stage: 1,
  }
  writeReminderSettings(next)

  try {
    const subscription = await getPushSubscription(false)
    if (subscription) {
      const endpoint = subscription.endpoint
      await subscription.unsubscribe().catch(() => {})
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unsubscribe', endpoint }),
      }).catch(() => {})
    }
  } catch {
    /* ignore */
  }

  return next
}

export async function syncReminderProgress(meta: {
  streak: number
  minutes: number
  lastCompletedDay: string | null
}): Promise<void> {
  const settings = readReminderSettings()
  if (!settings.enabled) return
  try {
    const subscription = await getPushSubscription(false)
    if (!subscription) return
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'subscribe',
        subscription: subscription.toJSON(),
        streak: meta.streak,
        minutes: meta.minutes,
        lastCompletedDay: meta.lastCompletedDay,
        timezoneOffset: new Date().getTimezoneOffset(),
      }),
    }).catch(() => {})
  } catch {
    /* ignore */
  }
}

export async function triggerTestReminder(meta: {
  streak: number
  minutes: number
}): Promise<{ ok: boolean; via: 'push' | 'local' | 'none'; error?: string }> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return { ok: false, via: 'none', error: 'Ative as notificações primeiro.' }
  }

  const payload = buildReminderPayload({ streak: meta.streak, stage: 1, minutes: meta.minutes })

  // 1. Try real Web Push via /api/push/test so Android & iOS receive a true push notification
  try {
    const subscription = await getPushSubscription(true)
    if (subscription) {
      const res = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          streak: meta.streak,
          minutes: meta.minutes,
        }),
      })
      if (res.ok) return { ok: true, via: 'push' }
    }
  } catch {
    /* fall through to Service Worker local notification */
  }

  // 2. Fallback: show directly via registered Service Worker
  try {
    const reg = await navigator.serviceWorker.ready
    await reg.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/still-mark.svg',
      tag: payload.tag,
      data: { url: payload.url },
    })
    return { ok: true, via: 'local' }
  } catch {
    return { ok: false, via: 'none', error: 'Não foi possível enviar o aviso de teste.' }
  }
}
