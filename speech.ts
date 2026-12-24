type Lang = 'en' | 'es'

const preferredVoices: Record<Lang, RegExp[]> = {
  en: [
    /Google US English/i,
    /Microsoft (Aria|Jenny|Andrew|Brian|Emma|Ava|Guy).*Natural/i,
    /Natural.*English/i,
    /Online.*English/i,
    /Samantha|Ava|Allison|Daniel|Karen/i,
    /Google UK English/i,
  ],
  es: [
    /Google español/i,
    /Microsoft (Elena|Dalia|Alvaro|Paloma|Salome).*Natural/i,
    /Natural.*Spanish|Natural.*Español/i,
    /Online.*Spanish|Online.*Español/i,
    /Paulina|Monica|Jorge/i,
  ],
}

let cachedVoices: SpeechSynthesisVoice[] = []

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

  // Prefer remote/cloud voices over legacy local robotic SAPI voices
  const cloud = pool.find(v => !v.localService)
  if (cloud) return cloud

  const region = lang === 'en' ? 'en-us' : 'es-es'
  return pool.find(v => v.lang.toLowerCase() === region) ?? pool[0] ?? null
}

export function stopSpeech() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch { /* ignore */ }
}

export function speakText(text: string, lang: Lang, rate = 0.96) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const clean = text.trim()
    if (!clean) return
    window.speechSynthesis.cancel()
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
    window.speechSynthesis.speak(utter)
  } catch { /* Speech synthesis unavailable */ }
}
