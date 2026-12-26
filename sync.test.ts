import { describe, it, expect, vi } from 'vitest'
import {
  clearLocalProgress,
  deleteCloudProgress,
  formatAuthError,
  mergeCloudSnapshot,
  parseAuthCallbackError,
  validateCloudProfile,
  type CloudSnapshot,
} from './supabase'
import { readProfile, type Profile } from './profile'

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null
    },
    removeItem(key: string) {
      map.delete(key)
    },
    setItem(key: string, value: string) {
      map.set(key, String(value))
    },
  }
}

function makeProfile(overrides?: Partial<Profile>): Profile {
  const base = readProfile(null)
  return {
    ...base,
    ...overrides,
    en: { ...base.en, ...(overrides?.en ?? {}) },
    es: { ...base.es, ...(overrides?.es ?? {}) },
  }
}

describe('validateCloudProfile', () => {
  it('accepts a valid cloud profile and enforces v1.0 English + Escuro lock', () => {
    const raw = {
      lang: 'es',
      name: 'Marina',
      theme: 'Claro',
      en: {
        step: 2,
        started: true,
        minutes: 15,
        level: 'B1',
        log: [{ route: 'city', day: '2026-04-10', mode: -1, minutes: 15 }],
      },
      es: {
        step: 0,
        started: false,
        minutes: 5,
        log: [],
      },
      unexpectedField: 'should-be-dropped',
    }

    const validated = validateCloudProfile(raw)
    expect(validated).not.toBeNull()
    expect(validated!.lang).toBe('en')
    expect(validated!.theme).toBe('Escuro')
    expect(validated!.name).toBe('Marina')
    expect(validated!.en.step).toBe(2)
    expect(validated!.en.level).toBe('B1')
    expect(validated!.en.log).toHaveLength(1)
    expect((validated as Record<string, unknown>).unexpectedField).toBeUndefined()
  })

  it('rejects malformed or untrusted cloud JSON payloads safely', () => {
    expect(validateCloudProfile(null)).toBeNull()
    expect(validateCloudProfile('corrupt')).toBeNull()
    expect(validateCloudProfile([])).toBeNull()
    expect(validateCloudProfile({ name: 123, en: {}, es: {} })).toBeNull()
    expect(validateCloudProfile({ name: 'Ana', en: null, es: { step: 0, started: false, minutes: 5, log: [] } })).toBeNull()
    expect(
      validateCloudProfile({
        name: 'Ana',
        en: { step: 99, started: false, minutes: 5, log: [] },
        es: { step: 0, started: false, minutes: 5, log: [] },
      })
    ).toBeNull()
    expect(
      validateCloudProfile({
        name: 'Ana',
        en: { step: 0, started: false, minutes: 5, log: 'not-an-array' },
        es: { step: 0, started: false, minutes: 5, log: [] },
      })
    ).toBeNull()
  })
})

describe('mergeCloudSnapshot', () => {
  it('unions Diário entries without duplicates sorted newest-first and preserves highest course progress', () => {
    const localProfile = makeProfile({
      name: '',
      en: {
        step: 2,
        started: true,
        minutes: 5,
        level: 'A2',
        log: [
          { route: 'city', day: '2026-04-12', mode: -1, minutes: 15 },
          { route: 'story', title: 'História · Coffee Shop', day: '2026-04-10', mode: 99, minutes: 5 },
        ],
      },
    })
    const cloudProfile = makeProfile({
      name: 'Carlos',
      en: {
        step: 1,
        started: false,
        minutes: 15,
        level: 'A1',
        log: [
          { route: 'story', title: 'História · Coffee Shop', day: '2026-04-10', mode: 99, minutes: 5 },
          { route: 'city', day: '2026-04-11', mode: -1, minutes: 15 },
        ],
      },
    })

    const local: CloudSnapshot = {
      profile: localProfile,
      srs_en: {},
      srs_es: {},
      lessons: { phrase_en: 3, phrase_es: 0, speak_en: 1, speak_es: 0 },
      stories_done: [3, 1],
    }
    const cloud: CloudSnapshot = {
      profile: cloudProfile,
      srs_en: {},
      srs_es: {},
      lessons: { phrase_en: 1, phrase_es: 2, speak_en: 4, speak_es: 0 },
      stories_done: [1, 2, 5],
    }

    const merged = mergeCloudSnapshot(local, cloud)
    expect(merged.profile.name).toBe('Carlos')
    expect(merged.profile.en.step).toBe(2)
    expect(merged.profile.en.started).toBe(true)
    expect(merged.profile.en.level).toBe('A2')
    expect(merged.profile.en.minutes).toBe(15)
    expect(merged.profile.en.log.map(l => l.day)).toEqual(['2026-04-12', '2026-04-11', '2026-04-10'])
    expect(merged.stories_done).toEqual([1, 2, 3, 5])
    expect(merged.lessons).toEqual({ phrase_en: 3, phrase_es: 2, speak_en: 4, speak_es: 0 })
  })

  it('merges SRS per word preferring newer lastReviewed or higher reps/nextDue instead of blind cloud overwrite', () => {
    const local: CloudSnapshot = {
      profile: makeProfile(),
      srs_en: {
        agree: { reps: 3, interval: 10, ease: 2.6, lastRating: 'easy', nextDue: 2000, lastReviewed: 5000 },
        enjoy: { reps: 1, interval: 1, ease: 2.4, lastRating: 'partial', nextDue: 1500 },
        localOnly: { reps: 2, interval: 4, ease: 2.5, lastRating: 'easy', nextDue: 3000 },
      },
      srs_es: {},
      lessons: { phrase_en: 0, phrase_es: 0, speak_en: 0, speak_es: 0 },
      stories_done: [],
    }
    const cloud: CloudSnapshot = {
      profile: makeProfile(),
      srs_en: {
        // Older lastReviewed than local: local must win!
        agree: { reps: 4, interval: 20, ease: 2.7, lastRating: 'easy', nextDue: 9000, lastReviewed: 4000 },
        // Higher reps than local (no lastReviewed): cloud wins!
        enjoy: { reps: 3, interval: 9, ease: 2.6, lastRating: 'easy', nextDue: 4500 },
        cloudOnly: { reps: 1, interval: 3, ease: 2.6, lastRating: 'easy', nextDue: 2500 },
      },
      srs_es: {},
      lessons: { phrase_en: 0, phrase_es: 0, speak_en: 0, speak_es: 0 },
      stories_done: [],
    }

    const merged = mergeCloudSnapshot(local, cloud)
    expect((merged.srs_en.agree as { lastReviewed: number }).lastReviewed).toBe(5000)
    expect((merged.srs_en.enjoy as { reps: number }).reps).toBe(3)
    expect(merged.srs_en.localOnly).toBeDefined()
    expect(merged.srs_en.cloudOnly).toBeDefined()
  })

  it('prefers a recent local again lapse (reps: 0, newer lastReviewed) over a stale cloud record (reps: 3, older lastReviewed)', () => {
    const local: CloudSnapshot = {
      profile: makeProfile(),
      srs_en: {
        arrive: { reps: 0, interval: 0.01, ease: 2.3, lastRating: 'again', nextDue: 10_000, lastReviewed: 9_000 },
      },
      srs_es: {},
      lessons: { phrase_en: 0, phrase_es: 0, speak_en: 0, speak_es: 0 },
      stories_done: [],
    }
    const cloud: CloudSnapshot = {
      profile: makeProfile(),
      srs_en: {
        arrive: { reps: 3, interval: 14, ease: 2.6, lastRating: 'easy', nextDue: 99_000, lastReviewed: 4_000 },
      },
      srs_es: {},
      lessons: { phrase_en: 0, phrase_es: 0, speak_en: 0, speak_es: 0 },
      stories_done: [],
    }

    const merged = mergeCloudSnapshot(local, cloud)
    const arrive = merged.srs_en.arrive as { reps: number; lastRating: string; lastReviewed: number }
    expect(arrive.reps).toBe(0)
    expect(arrive.lastRating).toBe('again')
    expect(arrive.lastReviewed).toBe(9_000)
  })

  it('preserves local profile intact when cloud profile JSON is malformed', () => {
    const localProfile = makeProfile({ name: 'LocalUser', en: { step: 1, started: true, minutes: 20, log: [] } })
    const local: CloudSnapshot = {
      profile: localProfile,
      srs_en: {},
      srs_es: {},
      lessons: { phrase_en: 0, phrase_es: 0, speak_en: 0, speak_es: 0 },
      stories_done: [2],
    }
    const malformedCloud: CloudSnapshot = {
      profile: { broken: true, en: 'not-a-course' },
      srs_en: {},
      srs_es: {},
      lessons: {},
      stories_done: [4],
    }

    const merged = mergeCloudSnapshot(local, malformedCloud)
    expect(merged.profile.name).toBe('LocalUser')
    expect(merged.profile.en.step).toBe(1)
    expect(merged.profile.en.minutes).toBe(20)
    expect(merged.stories_done).toEqual([2, 4])
  })
})

describe('clearLocalProgress', () => {
  it('clears still.v1 and all still:* keys without touching unrelated storage keys', () => {
    const storage = createMemoryStorage({
      'still.v1': '{"name":"Marina"}',
      'still:srs-v1:en': '{"agree":{"reps":2}}',
      'still:stories-done-v1': '[1,2]',
      'still:practice-v1:en:mission:0': '{}',
      'unrelated-app-key': 'keep-me',
    })

    const fresh = clearLocalProgress(storage)
    expect(fresh).toEqual(readProfile(null))
    expect(storage.getItem('still.v1')).toBeNull()
    expect(storage.getItem('still:srs-v1:en')).toBeNull()
    expect(storage.getItem('still:stories-done-v1')).toBeNull()
    expect(storage.getItem('still:practice-v1:en:mission:0')).toBeNull()
    expect(storage.getItem('unrelated-app-key')).toBe('keep-me')
  })
})

describe('deleteCloudProgress contract', () => {
  it('deletes the user row from still_learning_progress scoped to user_id', async () => {
    const eq = vi.fn().mockResolvedValue({ error: null })
    const del = vi.fn().mockReturnValue({ eq })
    const from = vi.fn().mockReturnValue({ delete: del })
    const mockClient = { from } as unknown as Parameters<typeof deleteCloudProgress>[1]

    const result = await deleteCloudProgress('user-123', mockClient)
    expect(result).toEqual({ ok: true })
    expect(from).toHaveBeenCalledWith('still_learning_progress')
    expect(del).toHaveBeenCalledTimes(1)
    expect(eq).toHaveBeenCalledWith('user_id', 'user-123')
  })

  it('surfaces error cleanly when Supabase delete fails or client is unconfigured', async () => {
    const unconfigured = await deleteCloudProgress('user-123', null)
    expect(unconfigured.ok).toBe(false)
    expect(unconfigured.error).toBeTruthy()

    const eq = vi.fn().mockResolvedValue({ error: { message: 'RLS denied' } })
    const del = vi.fn().mockReturnValue({ eq })
    const from = vi.fn().mockReturnValue({ delete: del })
    const mockClient = { from } as unknown as Parameters<typeof deleteCloudProgress>[1]

    const failed = await deleteCloudProgress('user-123', mockClient)
    expect(failed).toEqual({ ok: false, error: 'RLS denied' })
  })
})

describe('parseAuthCallbackError', () => {
  it('detects expired magic link errors from URL hash or query string', () => {
    expect(parseAuthCallbackError('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')).toMatch(/expirou/i)
    expect(parseAuthCallbackError('?error=access_denied&error_description=Something+went+wrong', '')).toContain('Something went wrong')
    expect(parseAuthCallbackError('', '')).toBeNull()
  })
})

describe('formatAuthError', () => {
  it('translates signup disabled instance error into Portuguese', () => {
    expect(formatAuthError('Signups not allowed for this instance')).toMatch(/desativados/i)
    expect(formatAuthError('Rate limit exceeded')).toBe('Rate limit exceeded')
  })
})
