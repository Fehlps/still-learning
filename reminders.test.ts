import { describe, it, expect } from 'vitest'
import {
  buildReminderPayload,
  computeNextReminderMs,
  detectReminderState,
  formatCountdown,
  REMINDER_INTERVAL_MS,
  urlBase64ToUint8Array,
} from './reminders'

describe('12h streak reminders', () => {
  it('detects all reminder states accurately across iOS, Android, blocked, and active', () => {
    expect(
      detectReminderState({
        supported: true,
        permission: 'default',
        isIos: true,
        isStandalone: false,
        enabled: false,
      }),
    ).toBe('ios-install-required')

    expect(
      detectReminderState({
        supported: true,
        permission: 'default',
        isIos: true,
        isStandalone: true,
        enabled: false,
      }),
    ).toBe('off')

    expect(
      detectReminderState({
        supported: true,
        permission: 'denied',
        isIos: false,
        isStandalone: true,
        enabled: true,
      }),
    ).toBe('blocked')

    expect(
      detectReminderState({
        supported: true,
        permission: 'granted',
        isIos: false,
        isStandalone: false,
        enabled: true,
      }),
    ).toBe('active')

    expect(
      detectReminderState({
        supported: false,
        permission: 'unsupported',
        isIos: false,
        isStandalone: false,
        enabled: false,
      }),
    ).toBe('unsupported')
  })

  it('builds stage 1 gentle and stage 2 urgent Portuguese payloads with proper streak grammar', () => {
    const s1 = buildReminderPayload({ streak: 4, stage: 1, minutes: 5 })
    expect(s1.title).toBe('Hora da sua Missão Diária')
    expect(s1.body).toBe('5 minutos de inglês hoje mantêm sua ofensiva de 4 dias viva.')
    expect(s1.url).toBe('/?start=mission')

    const s1Single = buildReminderPayload({ streak: 1, stage: 1, minutes: 15 })
    expect(s1Single.body).toBe('15 minutos de inglês hoje mantêm sua ofensiva de 1 dia viva.')

    const s2 = buildReminderPayload({ streak: 4, stage: 2, minutes: 5 })
    expect(s2.title).toBe('Sua ofensiva de 4 dias vence hoje')
    expect(s2.body).toBe('Falta 1 missão rápida para não zerar sua sequência.')

    const s2Zero = buildReminderPayload({ streak: 0, stage: 2, minutes: 5 })
    expect(s2Zero.title).toBe('Não deixe sua prática de hoje passar')
  })

  it('computes 12h countdown and silences reminders when today is already completed', () => {
    const now = new Date('2026-12-28T10:00:00Z').getTime()
    const pendingMs = computeNextReminderMs({
      lastCompletedDay: '2026-12-27',
      today: '2026-12-28',
      lastNotifiedAt: null,
      nextReminderAt: now + 3 * 60 * 60 * 1000,
      now,
    })
    expect(pendingMs).toBe(3 * 60 * 60 * 1000)
    expect(formatCountdown(pendingMs)).toBe('3h')

    const doneMs = computeNextReminderMs({
      lastCompletedDay: '2026-12-28',
      today: '2026-12-28',
      lastNotifiedAt: null,
      nextReminderAt: now + 60_000,
      now,
    })
    expect(doneMs).toBeGreaterThanOrEqual(REMINDER_INTERVAL_MS)
  })

  it('formats countdown cleanly and decodes URL-safe base64 VAPID keys', () => {
    expect(formatCountdown(11 * 60 * 60 * 1000 + 42 * 60 * 1000)).toBe('11h 42min')
    expect(formatCountdown(45 * 60 * 1000)).toBe('45min')
    const decoded = urlBase64ToUint8Array('SGVsbG8')
    expect(Array.from(decoded)).toEqual([72, 101, 108, 108, 111])
  })
})
