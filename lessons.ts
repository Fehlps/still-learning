import { ankiDecks } from './ankiDecks'
import {
  DEFAULT_RETENTION,
  VALID_RETENTIONS,
  scheduleFsrs,
  type FsrsGrade,
  type SrsRetention,
} from './fsrs'

export { DEFAULT_RETENTION, VALID_RETENTIONS, type SrsRetention }

export type Lang = 'en' | 'es'
export type Rating = 'again' | 'hard' | 'good' | 'easy' | 'partial'
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2'

export type SrsSettings = {
  newPerDay?: number
  retention: SrsRetention
}

export const CEFR_VOCAB_START: Record<CefrLevel, number> = {
  A1: 0,
  A2: 600,
  B1: 1200,
  B2: 2400,
}

export function missionSizesForGoal(minutes: number): { cards: number; phrases: number; speaking: number } {
  if (minutes === 5) return { cards: 4, phrases: 2, speaking: 2 }
  if (minutes === 15) return { cards: 6, phrases: 3, speaking: 2 }
  if (minutes === 20) return { cards: 10, phrases: 4, speaking: 3 }
  return { cards: 6, phrases: 3, speaking: 2 }
}

export function clearLangSessionCaches(lang: Lang): void {
  const keys = [
    `still:practice-v1:${lang}:mission:0`,
    `still:practice-v1:${lang}:mission:1`,
    `still:practice-v1:${lang}:mission:2`,
    `still:practice-v1:${lang}:mission:2:phrase`,
    `still:practice-v1:${lang}:solo:0`,
    `still:practice-v1:${lang}:solo:1`,
    `still:practice-v1:${lang}:solo:2`,
    `still:practice-v1:${lang}:solo:2:phrase`,
    `still:phrase-lesson:${lang}`,
    `still:speak-lesson:${lang}`,
  ]
  try {
    for (const key of keys) {
      localStorage.removeItem(key)
    }
  } catch { /* ignore */ }
}

export type CardItem = {
  word: string
  example: string
  meaning: string
  translation: string
  usage: string
  imageUrl?: string
  spriteIndex?: number
}

export type PhraseExercise = {
  pt: string
  answer: string[]
  bank: string[]
  parts?: string[]
  ending?: string
  hint?: string
  note: string
}

export type SrsRecord = {
  reps: number
  interval: number
  ease: number
  lastRating: Rating
  nextDue: number
  lastReviewed?: number
  stability?: number
  difficulty?: number
  lapses?: number
}

type Anki4000Data = {
  imageBase: string
  books: {
    book: number
    units: {
      unit: number
      title: string
      cards: [string, string, string, string, string, string][]
    }[]
  }[]
}

export const spanishCatalog: CardItem[] = [
  { word: 'mercado', example: 'El mercado abre a las ocho.', meaning: 'mercado', translation: 'O mercado abre às oito.', usage: '“Mercado” é masculino. Use “el mercado” para falar de um mercado específico.', spriteIndex: 0 },
  { word: 'cafetería', example: 'Nos vemos en la cafetería.', meaning: 'café (cafeteria)', translation: 'A gente se encontra na cafeteria.', usage: '“En la cafetería” indica o local do encontro. Para pedir a bebida, diga “un café”.', spriteIndex: 1 },
  { word: 'parque', example: '¿Dónde está el parque?', meaning: 'parque', translation: 'Onde fica o parque?', usage: 'Use “¿Dónde está…?” para perguntar a localização de um lugar.', spriteIndex: 2 },
  { word: 'amigo', example: 'Mi amigo vive cerca.', meaning: 'amigo', translation: 'Meu amigo mora aqui perto.', usage: 'Diga “mi amigo” para um amigo e “mi amiga” para uma amiga.', spriteIndex: 3 },
  { word: 'café', example: 'Tomo café con leche.', meaning: 'café (bebida)', translation: 'Eu tomo café com leite.', usage: '“Tomar café” significa beber café. “Con leche” indica que a bebida leva leite.', spriteIndex: 4 },
  { word: 'caballo', example: 'Un caballo vive en la granja.', meaning: 'cavalo', translation: 'Um cavalo vive na fazenda.', usage: '“Un caballo” indica um cavalo. Use “en la granja” para dizer que ele vive na fazenda.', spriteIndex: 5 },
  { word: 'ventana', example: '¿Puedo abrir la ventana?', meaning: 'janela', translation: 'Posso abrir a janela?', usage: 'Use “¿Puedo…?” para pedir permissão antes de abrir a janela.' },
  { word: 'puerta', example: 'Cierra la puerta, por favor.', meaning: 'porta', translation: 'Feche a porta, por favor.', usage: 'Use “cierra” ao pedir a alguém para fechar a porta.' },
  { word: 'mesa', example: 'La cena está sobre la mesa.', meaning: 'mesa', translation: 'O jantar está na mesa.', usage: '“Sobre la mesa” indica que o jantar está em cima da mesa.' },
  { word: 'llave', example: 'Perdí la llave de casa.', meaning: 'chave', translation: 'Perdi a chave de casa.', usage: 'Use “de casa” depois de “llave” para identificar a chave de casa.' },
  { word: 'pan', example: 'Quiero una rebanada de pan.', meaning: 'pão', translation: 'Quero uma fatia de pão.', usage: '“Una rebanada de pan” é uma fatia cortada de um pão maior.' },
  { word: 'agua', example: '¿Me trae un vaso de agua?', meaning: 'água', translation: 'Pode me trazer um copo de água?', usage: '“Vaso” significa copo em espanhol.' },
  { word: 'playa', example: 'Fuimos a la playa a pie.', meaning: 'praia', translation: 'Fomos a pé até a praia.', usage: '“A la playa” indica o destino e “a pie” indica como vocês foram.' },
  { word: 'montaña', example: 'Ayer subimos una montaña.', meaning: 'montanha', translation: 'Ontem subimos uma montanha.', usage: '“Subir una montaña” significa ir em direção ao topo.' },
  { word: 'lluvia', example: 'La lluvia empezó al mediodía.', meaning: 'chuva', translation: 'A chuva começou ao meio-dia.', usage: '“Lluvia” é o substantivo chuva.' },
  { word: 'bicicleta', example: 'Voy al trabajo en bicicleta.', meaning: 'bicicleta', translation: 'Vou de bicicleta para o trabalho.', usage: 'Use “en bicicleta” para indicar o meio de transporte.' },
  { word: 'biblioteca', example: 'Saqué un libro de la biblioteca.', meaning: 'biblioteca', translation: 'Peguei um livro emprestado na biblioteca.', usage: '“Sacar un libro” significa retirar um livro por empréstimo.' },
  { word: 'hospital', example: '¿Cómo llego al hospital?', meaning: 'hospital', translation: 'Como chego ao hospital?', usage: '“Al” combina a preposição “a” com o artigo “el”.' },
]

export const fallbackEnglishCatalog: CardItem[] = ankiDecks.flatMap(d =>
  d.cards.map(c => ({
    word: c.word,
    example: c.example,
    meaning: c.meaning,
    translation: c.translation,
    usage: c.usage,
    imageUrl: c.image,
  }))
)

const starterPhrases: Record<Lang, PhraseExercise[]> = {
  en: [
    { pt: 'O mercado está aberto.', answer: ['The', 'market', 'is', 'open'], bank: ['open', 'park', 'is', 'The', 'closed', 'market'], ending: '.', hint: 'Dica: comece pelo sujeito e verifique o adjetivo no final.', note: '“Open” significa aberto. “Closed” significa fechado.' },
    { pt: 'Meu amigo está no café.', answer: ['friend', 'café'], parts: ['My', 'is at the', ''], bank: ['market', 'café', 'park', 'friend'], ending: '.', hint: 'Dica: observe quem está na frase e o local onde ele está.', note: '“My friend” é meu amigo. “At the café” indica onde ele está.' },
    { pt: 'Nós caminhamos até o parque.', answer: ['We', 'walk', 'to', 'the', 'park'], bank: ['the', 'market', 'walk', 'park', 'We', 'from', 'to'], ending: '.', hint: 'Dica: preste atenção na preposição que indica destino.', note: '“To” indica o destino. “From” indica a origem.' },
    { pt: 'O parque fica perto do café?', answer: ['near'], parts: ['Is the park', 'the café'], bank: ['near', 'closed', 'open', 'walk'], ending: '?', hint: 'Dica: procure a palavra que significa “perto”.', note: '“Near” significa perto.' },
  ],
  es: [
    { pt: 'O mercado está aberto.', answer: ['El', 'mercado', 'está', 'abierto'], bank: ['abierto', 'parque', 'está', 'El', 'cerrado', 'mercado'], ending: '.', hint: 'Dica: comece pelo sujeito e verifique o adjetivo no final.', note: '“Abierto” significa aberto. “Cerrado” significa fechado.' },
    { pt: 'Meu amigo está no café.', answer: ['amigo', 'café'], parts: ['Mi', 'está en el', ''], bank: ['mercado', 'café', 'parque', 'amigo'], ending: '.', hint: 'Dica: observe quem está na frase e o local onde ele está.', note: '“Mi amigo” é meu amigo. “En el café” indica onde ele está.' },
    { pt: 'Nós caminhamos até o parque.', answer: ['Caminamos', 'al', 'parque'], bank: ['parque', 'del', 'mercado', 'Caminamos', 'al'], ending: '.', hint: 'Dica: preste atenção na contração que indica destino.', note: '“Al” combina “a” e “el” e indica o destino. “Del” indica a origem.' },
    { pt: 'Onde fica o parque?', answer: ['parque'], parts: ['¿Dónde está el', ''], bank: ['parque', 'mercado', 'amigo', 'café'], ending: '?', hint: 'Dica: procure o local mencionado na tradução.', note: '“Parque” significa parque.' },
  ],
}

let cachedCatalog: CardItem[] | null = null
let catalogPromise: Promise<CardItem[]> | null = null

export function isEnglishCatalogLoaded(): boolean {
  return cachedCatalog !== null
}

export function getCachedEnglishCatalog(): CardItem[] {
  return cachedCatalog ?? fallbackEnglishCatalog
}

export function loadEnglishCatalog(): Promise<CardItem[]> {
  if (cachedCatalog) return Promise.resolve(cachedCatalog)
  if (!catalogPromise) {
    catalogPromise = fetch('/anki-4000.json')
      .then(r => (r.ok ? r.json() : null))
      .then((data: Anki4000Data | null) => {
        if (!data?.books?.length) return fallbackEnglishCatalog
        const flat: CardItem[] = []
        for (const b of data.books) {
          const base = data.imageBase.replace('{book}', String(b.book))
          for (const u of b.units) {
            for (const [word, img, example, meaning, translation, usage] of u.cards) {
              flat.push({ word, example, meaning, translation, usage, imageUrl: base + img })
            }
          }
        }
        if (flat.length) cachedCatalog = flat
        return cachedCatalog ?? fallbackEnglishCatalog
      })
      .catch(() => fallbackEnglishCatalog)
  }
  return catalogPromise
}

export function readSrsStore(lang: Lang): Record<string, SrsRecord> {
  try {
    return JSON.parse(localStorage.getItem(`still:srs-v1:${lang}`) ?? '{}')
  } catch {
    return {}
  }
}

function ratingToGrade(rating: Rating): FsrsGrade {
  if (rating === 'again') return 1
  if (rating === 'hard' || rating === 'partial') return 2
  if (rating === 'good') return 3
  return 4
}

export function readSrsSettings(lang: Lang): SrsSettings {
  try {
    const saved = JSON.parse(localStorage.getItem('still.v1') || 'null')
    const raw = saved?.[lang]?.srs
    const retention: SrsRetention =
      raw && VALID_RETENTIONS.includes(raw.retention) ? raw.retention : DEFAULT_RETENTION
    const newPerDay =
      raw && typeof raw.newPerDay === 'number' && Number.isInteger(raw.newPerDay) && raw.newPerDay >= 1 && raw.newPerDay <= 50
        ? raw.newPerDay
        : undefined
    return newPerDay !== undefined ? { retention, newPerDay } : { retention }
  } catch {
    return { retention: DEFAULT_RETENTION }
  }
}

export function computeNextSrs(
  prev: SrsRecord | undefined,
  rating: Rating,
  now = Date.now(),
  retention: SrsRetention = DEFAULT_RETENTION,
): SrsRecord {
  const out = scheduleFsrs(prev, ratingToGrade(rating), now, retention)
  return {
    ...out,
    lastRating: rating === 'partial' ? 'hard' : rating,
  }
}

export function formatSrsInterval(days: number): string {
  if (days < 1) return 'Rever logo'
  const rounded = Math.round(days)
  if (rounded === 1) return '1 dia'
  if (rounded < 14) return `${rounded} dias`
  if (rounded < 30) return `${Math.round(rounded / 7)} sem.`
  const months = Math.max(1, Math.round(rounded / 30))
  return months === 1 ? '1 mês' : `${months} meses`
}

export function recordSrs(
  lang: Lang,
  word: string,
  rating: Rating,
  now = Date.now(),
  retention?: SrsRetention,
) {
  const srsKey = `still:srs-v1:${lang}`
  try {
    const store = readSrsStore(lang)
    const targetRetention = retention ?? readSrsSettings(lang).retention
    store[word] = computeNextSrs(store[word], rating, now, targetRetention)
    localStorage.setItem(srsKey, JSON.stringify(store))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('still:progress-changed'))
    }
  } catch { /* Continue in memory */ }
}

export function recordSrsForSession(
  lang: Lang,
  word: string,
  rating: Rating,
  recordedWords: string[],
  now = Date.now(),
  retention?: SrsRetention,
): { recorded: boolean; recordedWords: string[] } {
  if (recordedWords.includes(word)) {
    return { recorded: false, recordedWords }
  }
  recordSrs(lang, word, rating, now, retention)
  return { recorded: true, recordedWords: [...recordedWords, word] }
}

export function getSrsQueueCounts(
  catalog: CardItem[],
  lang: Lang,
  now = Date.now(),
): { due: number; studied: number } {
  const store = readSrsStore(lang)
  let due = 0
  let studied = 0
  for (const c of catalog) {
    const rec = store[c.word]
    if (!rec) continue
    studied++
    if (rec.nextDue <= now) due++
  }
  return { due, studied }
}

export function readVocabStart(lang: Lang): number {
  try {
    const saved = JSON.parse(localStorage.getItem('still.v1') || 'null')
    const lvl = saved?.[lang]?.level as CefrLevel | undefined
    if (lvl && lvl in CEFR_VOCAB_START) return CEFR_VOCAB_START[lvl]
  } catch { /* ignore */ }
  return 0
}

function resolveVocabStart(catalogLength: number, lang: Lang, size: number): number {
  return catalogLength > 100
    ? Math.min(readVocabStart(lang), Math.max(0, catalogLength - size))
    : 0
}

export function selectVocabSession(
  catalog: CardItem[],
  lang: Lang,
  size = 6,
  options?: { newLimit?: number; maxReviews?: number },
): CardItem[] {
  const store = readSrsStore(lang)
  const now = Date.now()
  const settings = readSrsSettings(lang)
  const effectiveNewLimit = options?.newLimit ?? settings.newPerDay
  const startAt = resolveVocabStart(catalog.length, lang, effectiveNewLimit ?? size)
  const due: CardItem[] = []
  const fresh: CardItem[] = []
  for (let idx = 0; idx < catalog.length; idx++) {
    const c = catalog[(startAt + idx) % catalog.length]
    const rec = store[c.word]
    if (!rec) fresh.push(c)
    else if (rec.nextDue <= now) due.push(c)
  }
  due.sort((a, b) => (store[a.word]?.nextDue ?? 0) - (store[b.word]?.nextDue ?? 0))

  let picked: CardItem[]
  if (effectiveNewLimit !== undefined) {
    const maxReviews = options?.maxReviews ?? Math.max(20, effectiveNewLimit * 2)
    picked = [...due.slice(0, maxReviews), ...fresh.slice(0, effectiveNewLimit)]
  } else {
    picked = [...due, ...fresh].slice(0, size)
  }

  if (picked.length) return picked
  return [...catalog]
    .sort((a, b) => (store[a.word]?.nextDue ?? Infinity) - (store[b.word]?.nextDue ?? Infinity))
    .slice(0, effectiveNewLimit ?? size)
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildInflectionPattern(word: string): string {
  const trimmed = word.trim()
  const escaped = escapeRegExp(trimmed)
  const variants = [`${escaped}(?:s|es|ed|d|ing|er|est|ly|n)`]

  if (trimmed.length >= 3 && /e$/i.test(trimmed)) {
    variants.push(`${escapeRegExp(trimmed.slice(0, -1))}(?:ed|ing|er|est|es|s)`)
  }
  if (trimmed.length >= 3 && /y$/i.test(trimmed)) {
    variants.push(`${escapeRegExp(trimmed.slice(0, -1))}(?:ies|ied|ier|iest|ily)`)
  }
  if (trimmed.length >= 3 && /[bcdfghjklmnpqrstvwxz]$/i.test(trimmed)) {
    const last = escapeRegExp(trimmed.slice(-1))
    variants.push(`${escaped}${last}(?:ed|ing|er|est)`)
  }

  return variants.join('|')
}

export function matchTargetWord(sentence: string, word: string): { word: string; index: number } | null {
  const target = word.trim()
  if (!target) return null
  const exactRegex = new RegExp(`(?<!\\p{L})(${escapeRegExp(target)})(?!\\p{L})`, 'iu')
  let match = exactRegex.exec(sentence)
  if (!match) {
    const inflectedRegex = new RegExp(`(?<!\\p{L})(${buildInflectionPattern(target)})(?!\\p{L})`, 'iu')
    match = inflectedRegex.exec(sentence)
  }
  if (!match || match.index === undefined) return null
  return { word: match[1], index: match.index }
}

function capitalizeFirst(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

function buildSafePhraseHint(card: CardItem, targetWord: string): string {
  const meaning = card.meaning.trim()
  const lowerMeaning = meaning.toLowerCase()
  const lowerTarget = targetWord.toLowerCase()
  const lowerWord = card.word.trim().toLowerCase()
  if (meaning && !lowerMeaning.includes(lowerTarget) && !lowerMeaning.includes(lowerWord)) {
    return `Dica: procure a palavra que significa “${meaning}”.`
  }
  return 'Dica: releia a tradução em português e observe o contexto da frase.'
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr]
  let s = seed + 1
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0
    const j = s % (i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function buildPhraseSession(catalog: CardItem[], lang: Lang, lessonOffset = 0, size = 3): PhraseExercise[] {
  const studiedCount = Object.keys(readSrsStore(lang)).length
  const startAt = resolveVocabStart(catalog.length, lang, size)
  const baseIdx = startAt + Math.max(0, (studiedCount >= 6 ? studiedCount - 6 : 0) + lessonOffset * size)
  const generated: PhraseExercise[] = []

  for (let i = 0; i < catalog.length && generated.length < size; i++) {
    const idx = (baseIdx + i) % catalog.length
    const card = catalog[idx]
    const trimmedExample = card.example.trim()
    const punctMatch = trimmedExample.match(/([.!?]+)$/)
    const ending = punctMatch ? punctMatch[1] : '.'
    const cleanSentence = trimmedExample.replace(/[.!?]+$/, '').trim()
    const matched = matchTargetWord(cleanSentence, card.word)
    if (!matched) continue
    const targetWord = matched.word
    const before = cleanSentence.slice(0, matched.index).trim()
    const after = cleanSentence.slice(matched.index + targetWord.length).trim()
    const capitalizeBank = before === '' && /^\p{Lu}/u.test(targetWord)
    const distractors: string[] = []
    for (let d = 1; d < catalog.length && distractors.length < 3; d++) {
      const rawCandidate = catalog[(idx + d * 3) % catalog.length].word
      const candidate = capitalizeBank ? capitalizeFirst(rawCandidate) : rawCandidate
      if (
        candidate.toLowerCase() !== targetWord.toLowerCase() &&
        !distractors.some(x => x.toLowerCase() === candidate.toLowerCase())
      ) {
        distractors.push(candidate)
      }
    }
    generated.push({
      pt: card.translation,
      answer: [targetWord],
      parts: [before, after],
      ending,
      bank: deterministicShuffle([targetWord, ...distractors], idx),
      hint: buildSafePhraseHint(card, targetWord),
      note: `“${targetWord}” significa ${card.meaning}. ${card.usage}`,
    })
  }

  return generated.length === size ? generated : starterPhrases[lang].slice(0, size)
}

export function buildSpeakingSession(catalog: CardItem[], lang: Lang, lessonOffset = 0, size = 2): { title: string; target: string }[] {
  const studiedCount = Object.keys(readSrsStore(lang)).length
  const startAt = resolveVocabStart(catalog.length, lang, size)
  const baseIdx = startAt + Math.max(0, (studiedCount >= 6 ? studiedCount - 6 : 0) + lessonOffset * size)
  const picks: { title: string; target: string }[] = []
  for (let i = 0; i < catalog.length && picks.length < size; i++) {
    const card = catalog[(baseIdx + i * 2) % catalog.length]
    if (card.example.length >= 16 && card.example.length <= 72) {
      picks.push({
        title: `Pratique “${card.word}”`,
        target: card.example,
      })
    }
  }
  const fallback = [
    { title: 'Combine um encontro', target: lang === 'en' ? 'Meet me at the café near the park.' : 'Nos vemos en el café cerca del parque.' },
    { title: 'Diga onde está seu amigo', target: lang === 'en' ? 'My friend is at the market.' : 'Mi amigo está en el mercado.' },
    { title: 'Conte seu plano de hoje', target: lang === 'en' ? 'We walk to the park every morning.' : 'Caminamos al parque todas las mañanas.' },
  ]
  return picks.length >= size ? picks : fallback.slice(0, size)
}
