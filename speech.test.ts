import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  AUDIO_CACHE_MAX,
  clearAudioCache,
  getSpeechStatus,
  sanitizeForSpeech,
  speakText,
  stopSpeech,
  subscribeSpeech,
  type SpeechStatus,
} from './speech'

class FakeAudio {
  static instances: FakeAudio[] = []
  src = ''
  preload = ''
  playbackRate = 1
  currentTime = 0
  paused = true
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  playCount = 0
  pauseCount = 0

  constructor(src = '') {
    this.src = src
    FakeAudio.instances.push(this)
  }

  setAttribute(_name: string, _value: string) {}
  load() {}

  play() {
    this.paused = false
    this.playCount++
    return Promise.resolve()
  }

  pause() {
    this.paused = true
    this.pauseCount++
  }

  triggerEnd() {
    this.paused = true
    this.onended?.()
  }
}

describe('speech client audio engine', () => {
  const originalWindow = globalThis.window
  const originalAudio = globalThis.Audio
  const originalFetch = globalThis.fetch
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL

  let urlCounter = 0
  let revokeMock: ReturnType<typeof vi.fn>
  let createMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    FakeAudio.instances = []
    urlCounter = 0
    revokeMock = vi.fn()
    createMock = vi.fn(() => `blob:audio-${++urlCounter}`)

    ;(globalThis as unknown as { window: unknown }).window = {
      location: { protocol: 'https:' },
      addEventListener: vi.fn(),
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    }
    ;(globalThis as unknown as { Audio: unknown }).Audio = FakeAudio
    URL.createObjectURL = createMock as unknown as typeof URL.createObjectURL
    URL.revokeObjectURL = revokeMock as unknown as typeof URL.revokeObjectURL

    stopSpeech()
    clearAudioCache()
  })

  afterEach(() => {
    stopSpeech()
    clearAudioCache()
    ;(globalThis as unknown as { window: unknown }).window = originalWindow
    ;(globalThis as unknown as { Audio: unknown }).Audio = originalAudio
    globalThis.fetch = originalFetch
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
  })

  it('transitions status idle -> loading -> playing -> idle and reuses a single Audio element for iOS Safari', async () => {
    let resolveFetch!: (value: Response) => void
    globalThis.fetch = vi.fn(
      () =>
        new Promise<Response>(resolve => {
          resolveFetch = resolve
        }),
    ) as unknown as typeof fetch

    const seen: SpeechStatus[] = []
    const unsub = subscribeSpeech(s => seen.push(s))

    expect(getSpeechStatus()).toEqual({ state: 'idle' })

    speakText('hello world', 'en', 0.96, 'card-1')
    expect(getSpeechStatus()).toEqual({ state: 'loading', key: 'card-1' })

    // Rapid repeat tap for the same key while loading should not trigger a duplicate fetch
    speakText('hello world', 'en', 0.96, 'card-1')
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)

    resolveFetch(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      }),
    )
    await vi.waitFor(() => {
      expect(getSpeechStatus()).toEqual({ state: 'playing', key: 'card-1' })
    })

    // Reuses a single Audio element (critical for iOS Safari unlock persistence)
    expect(FakeAudio.instances).toHaveLength(1)
    FakeAudio.instances[0].triggerEnd()
    expect(getSpeechStatus()).toEqual({ state: 'idle' })

    expect(seen).toEqual([
      { state: 'loading', key: 'card-1' },
      { state: 'playing', key: 'card-1' },
      { state: 'idle' },
    ])
    unsub()
  })

  it('evicts the least-recently-used audio URL and calls URL.revokeObjectURL when cache exceeds limit', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      }),
    ) as unknown as typeof fetch

    for (let i = 1; i <= AUDIO_CACHE_MAX; i++) {
      speakText(`word-${i}`, 'en')
      await vi.waitFor(
        () => {
          expect(createMock).toHaveBeenCalledTimes(i)
        },
        { interval: 1 },
      )
    }
    expect(revokeMock).not.toHaveBeenCalled()

    // Touch word-1 so it becomes most-recently-used; word-2 is now the oldest
    speakText('word-1', 'en')
    expect(createMock).toHaveBeenCalledTimes(AUDIO_CACHE_MAX)

    // Adding one more entry should evict word-2 (blob:audio-2), not word-1
    speakText(`word-${AUDIO_CACHE_MAX + 1}`, 'en')
    await vi.waitFor(
      () => {
        expect(revokeMock).toHaveBeenCalledWith('blob:audio-2')
      },
      { interval: 1 },
    )
    expect(revokeMock).toHaveBeenCalledTimes(1)
  })

  it('aborts in-flight /api/tts fetch and resets status to idle on stopSpeech()', () => {
    let capturedSignal: AbortSignal | undefined
    globalThis.fetch = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
      capturedSignal = init?.signal ?? undefined
      return new Promise<Response>(() => {})
    }) as unknown as typeof fetch

    speakText('cancel me', 'en', 0.96, 'btn-cancel')
    expect(getSpeechStatus()).toEqual({ state: 'loading', key: 'btn-cancel' })
    expect(capturedSignal?.aborted).toBe(false)

    stopSpeech()

    expect(capturedSignal?.aborted).toBe(true)
    expect(getSpeechStatus()).toEqual({ state: 'idle' })
  })

  it('replaces underscore blanks with a natural pause so TTS never reads "underscore"', () => {
    expect(sanitizeForSpeech('She ___ to visit her grandmother this weekend.')).toBe(
      'She ... to visit her grandmother this weekend.',
    )
    expect(sanitizeForSpeech('If I ___ more time yesterday, I would have finished the report.')).toBe(
      'If I ... more time yesterday, I would have finished the report.',
    )

    globalThis.fetch = vi.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch
    speakText('She ___ to visit her grandmother this weekend.', 'en', 0.94, 'level:1')
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/tts?lang=en&q=She%20...%20to%20visit%20her%20grandmother%20this%20weekend.',
      expect.any(Object),
    )
  })
})
