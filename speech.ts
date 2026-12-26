import { useSyncExternalStore } from 'react'

type Lang = 'en' | 'es'

export type SpeechState = 'idle' | 'loading' | 'playing'
export type SpeechStatus = { state: SpeechState; key?: string }

export const AUDIO_CACHE_MAX = 40

// Minimal 44-byte silent WAV used to prime/unlock the shared <audio> element on iOS Safari.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'

const IDLE_STATUS: SpeechStatus = { state: 'idle' }

const preferredVoices: Record<Lang, RegExp[]> = {
  en: [
    /Microsoft (Aria|Jenny|Andrew|Brian|Emma|Ava|Guy).*Natural/i,
    /Natural.*English/i,
    /Samantha|Ava|Allison|Daniel|Karen/i,
    /Microsoft (Mark|Zira|David)/i,
    /Google US English/i,
  ],
  es: [
    /Microsoft (Elena|Dalia|Alvaro|Paloma|Salome).*Natural/i,
    /Natural.*Spanish|Natural.*Español/i,
    /Paulina|Monica|Jorge/i,
    /Google español/i,
  ],
}

let cachedVoices: SpeechSynthesisVoice[] = []
let sharedAudio: HTMLAudioElement | null = null
let audioUnlocked = false
let activeAudio: HTMLAudioElement | null = null
let activeController: AbortController | null = null
let activeUtter: SpeechSynthesisUtterance | null = null
let speakTimer: number | null = null
let requestId = 0
let status: SpeechStatus = IDLE_STATUS
const listeners = new Set<(next: SpeechStatus) => void>()
const audioCache = new Map<string, string>()

function setStatus(next: SpeechStatus) {
  if (status.state === next.state && status.key === next.key) return
  status = next
  for (const listener of listeners) {
    listener(status)
  }
}

export function getSpeechStatus(): SpeechStatus {
  return status
}

export function subscribeSpeech(listener: (next: SpeechStatus) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSpeechStatus(key?: string): SpeechState {
  const current = useSyncExternalStore(subscribeSpeech, getSpeechStatus, () => IDLE_STATUS)
  if (key === undefined) return current.state
  return current.key === key ? current.state : 'idle'
}

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof Audio !== 'function') return null
  if (!sharedAudio || !(sharedAudio instanceof Audio)) {
    sharedAudio = new Audio()
    sharedAudio.preload = 'auto'
    sharedAudio.setAttribute?.('playsinline', '')
    audioUnlocked = false
  }
  return sharedAudio
}

export function unlockAudio() {
  const audio = getSharedAudio()
  if (!audio || audioUnlocked) return
  audioUnlocked = true
  try {
    audio.src = SILENT_WAV_DATA_URI
    const playPromise = audio.play()
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (audio.src === SILENT_WAV_DATA_URI) {
            audio.pause()
            audio.currentTime = 0
          }
        })
        .catch(() => {
          audioUnlocked = false
        })
    }
  } catch {
    audioUnlocked = false
  }
}

function getCachedAudio(cacheKey: string): string | undefined {
  const existing = audioCache.get(cacheKey)
  if (!existing) return undefined
  // Promote to most-recently-used
  audioCache.delete(cacheKey)
  audioCache.set(cacheKey, existing)
  return existing
}

function setCachedAudio(cacheKey: string, blobUrl: string) {
  const existing = audioCache.get(cacheKey)
  if (existing) {
    audioCache.delete(cacheKey)
    if (existing !== blobUrl) URL.revokeObjectURL(existing)
  }
  while (audioCache.size >= AUDIO_CACHE_MAX) {
    const oldestKey = audioCache.keys().next().value
    if (oldestKey === undefined) break
    const oldestUrl = audioCache.get(oldestKey)
    audioCache.delete(oldestKey)
    if (oldestUrl) URL.revokeObjectURL(oldestUrl)
  }
  audioCache.set(cacheKey, blobUrl)
}

export function clearAudioCache() {
  for (const url of audioCache.values()) {
    URL.revokeObjectURL(url)
  }
  audioCache.clear()
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  const list = window.speechSynthesis.getVoices()
  if (list.length) cachedVoices = list
  return cachedVoices
}

if (typeof window !== 'undefined') {
  if ('speechSynthesis' in window) {
    loadVoices()
    window.speechSynthesis.onvoiceschanged = () => {
      loadVoices()
    }
  }
  if (typeof window.addEventListener === 'function') {
    const primeOnce = () => unlockAudio()
    window.addEventListener('pointerdown', primeOnce, { once: true, passive: true })
    window.addEventListener('touchstart', primeOnce, { once: true, passive: true })
    window.addEventListener('keydown', primeOnce, { once: true, passive: true })
  }
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  const voices = loadVoices()
  if (!voices.length) return null
  const prefix = lang === 'en' ? 'en' : 'es'
  const byLang = voices.filter(v => v.lang.toLowerCase().startsWith(prefix))
  const pool = byLang.length ? byLang : voices

  for (const pattern of preferredVoices[lang]) {
    const match = pool.find(v => pattern.test(v.name))
    if (match) return match
  }

  const local = pool.find(v => v.localService)
  if (local) return local
  return pool[0] ?? null
}

function speakBrowserFallback(clean: string, lang: Lang, rate: number, id: number, key: string) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (id === requestId) setStatus(IDLE_STATUS)
      return
    }
    const synth = window.speechSynthesis
    const wasBusy = synth.speaking || synth.pending
    if (wasBusy) synth.cancel()

    const fire = () => {
      if (id !== requestId) return
      try { synth.resume() } catch { /* ignore */ }
      const utter = new SpeechSynthesisUtterance(clean)
      const voice = pickVoice(lang)
      if (voice) {
        utter.voice = voice
        utter.lang = voice.lang
      } else {
        utter.lang = lang === 'en' ? 'en-US' : 'es-ES'
      }
      utter.rate = rate
      utter.pitch = 1
      activeUtter = utter
      setStatus({ state: 'playing', key })
      utter.onend = () => {
        if (activeUtter === utter) activeUtter = null
        if (id === requestId) setStatus(IDLE_STATUS)
      }
      utter.onerror = () => {
        if (activeUtter === utter) activeUtter = null
        if (id === requestId) setStatus(IDLE_STATUS)
      }
      synth.speak(utter)
    }

    if (wasBusy) {
      speakTimer = window.setTimeout(fire, 60)
    } else {
      fire()
    }
  } catch {
    if (id === requestId) setStatus(IDLE_STATUS)
  }
}

export function stopSpeech() {
  requestId++
  if (activeController) {
    activeController.abort()
    activeController = null
  }
  if (speakTimer !== null) {
    clearTimeout(speakTimer)
    speakTimer = null
  }
  if (activeAudio) {
    try {
      activeAudio.onended = null
      activeAudio.onerror = null
      activeAudio.pause()
      activeAudio.currentTime = 0
    } catch { /* ignore */ }
    activeAudio = null
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch { /* ignore */ }
  activeUtter = null
  setStatus(IDLE_STATUS)
}

export function sanitizeForSpeech(text: string): string {
  return text
    .replace(/\s*_+\s*/g, ' ... ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function speakText(text: string, lang: Lang, rate = 0.96, key?: string) {
  const clean = sanitizeForSpeech(text)
  if (!clean || typeof window === 'undefined') return

  const effectiveKey = key ?? clean
  if (status.state === 'loading' && status.key === effectiveKey) return

  stopSpeech()
  const id = requestId

  // Use real MP3 neural audio via /api/tts when served over http(s)
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    const cacheKey = `${lang}:${clean}`
    const playFromUrl = (src: string) => {
      if (id !== requestId) return
      const audio = getSharedAudio()
      if (!audio) {
        speakBrowserFallback(clean, lang, rate, id, effectiveKey)
        return
      }
      audio.onended = null
      audio.onerror = null
      audio.src = src
      audio.playbackRate = rate
      audio.currentTime = 0
      activeAudio = audio
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null
        if (id === requestId) setStatus(IDLE_STATUS)
      }
      audio.onerror = () => {
        if (activeAudio === audio) activeAudio = null
        if (id === requestId) speakBrowserFallback(clean, lang, rate, id, effectiveKey)
      }
      setStatus({ state: 'playing', key: effectiveKey })
      const playPromise = audio.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (activeAudio === audio) activeAudio = null
          if (id === requestId) speakBrowserFallback(clean, lang, rate, id, effectiveKey)
        })
      }
    }

    const cached = getCachedAudio(cacheKey)
    if (cached) {
      playFromUrl(cached)
      return
    }

    unlockAudio()
    setStatus({ state: 'loading', key: effectiveKey })
    const controller = new AbortController()
    activeController = controller
    const endpoint = `/api/tts?lang=${lang}&q=${encodeURIComponent(clean)}`
    fetch(endpoint, { signal: controller.signal })
      .then(r => {
        const contentType = (r.headers?.get?.('content-type') || '').toLowerCase()
        if (!r.ok || (contentType && !contentType.startsWith('audio/'))) {
          throw new Error('TTS HTTP ' + r.status)
        }
        return r.blob()
      })
      .then(blob => {
        if (activeController === controller) activeController = null
        if (id !== requestId) return
        const blobUrl = URL.createObjectURL(blob)
        setCachedAudio(cacheKey, blobUrl)
        playFromUrl(blobUrl)
      })
      .catch(err => {
        if (activeController === controller) activeController = null
        if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') return
        if (id === requestId) speakBrowserFallback(clean, lang, rate, id, effectiveKey)
      })
    return
  }

  speakBrowserFallback(clean, lang, rate, id, effectiveKey)
}
