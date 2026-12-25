type Lang = 'en' | 'es'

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
let activeAudio: HTMLAudioElement | null = null
let activeUtter: SpeechSynthesisUtterance | null = null
let speakTimer: number | null = null
let requestId = 0
const audioCache = new Map<string, string>()

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  const list = window.speechSynthesis.getVoices()
  if (list.length) cachedVoices = list
  return cachedVoices
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices()
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices()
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

function speakBrowserFallback(clean: string, lang: Lang, rate: number, id: number) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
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
      utter.onend = () => { if (activeUtter === utter) activeUtter = null }
      utter.onerror = () => { if (activeUtter === utter) activeUtter = null }
      synth.speak(utter)
    }

    if (wasBusy) {
      speakTimer = window.setTimeout(fire, 60)
    } else {
      fire()
    }
  } catch { /* Speech synthesis unavailable */ }
}

export function stopSpeech() {
  requestId++
  if (speakTimer !== null) {
    clearTimeout(speakTimer)
    speakTimer = null
  }
  if (activeAudio) {
    try {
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
}

export function speakText(text: string, lang: Lang, rate = 0.96) {
  const clean = text.trim()
  if (!clean || typeof window === 'undefined') return

  stopSpeech()
  const id = requestId

  // Use real MP3 neural audio via /api/tts when served over http(s)
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    const cacheKey = `${lang}:${clean}`
    const playFromUrl = (src: string) => {
      if (id !== requestId) return
      const audio = new Audio(src)
      audio.playbackRate = rate
      activeAudio = audio
      audio.onended = () => { if (activeAudio === audio) activeAudio = null }
      audio.onerror = () => {
        if (activeAudio === audio) activeAudio = null
        if (id === requestId) speakBrowserFallback(clean, lang, rate, id)
      }
      audio.play().catch(() => {
        if (activeAudio === audio) activeAudio = null
        if (id === requestId) speakBrowserFallback(clean, lang, rate, id)
      })
    }

    const cached = audioCache.get(cacheKey)
    if (cached) {
      playFromUrl(cached)
      return
    }

    const endpoint = `/api/tts?lang=${lang}&q=${encodeURIComponent(clean)}`
    fetch(endpoint)
      .then(r => {
        if (!r.ok) throw new Error('TTS HTTP ' + r.status)
        return r.blob()
      })
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob)
        audioCache.set(cacheKey, blobUrl)
        playFromUrl(blobUrl)
      })
      .catch(() => {
        if (id === requestId) speakBrowserFallback(clean, lang, rate, id)
      })
    return
  }

  speakBrowserFallback(clean, lang, rate, id)
}
