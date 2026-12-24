import { ankiDecks } from './ankiDecks'

export type Lang = 'en' | 'es'
export type Rating = 'again' | 'partial' | 'easy'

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
  note: string
}

export type SrsRecord = {
  reps: number
  interval: number
  ease: number
  lastRating: Rating
  nextDue: number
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
    { pt: 'O mercado está aberto.', answer: ['The', 'market', 'is', 'open'], bank: ['open', 'park', 'is', 'The', 'closed', 'market'], note: '“Open” significa aberto. “Closed” significa fechado.' },
    { pt: 'Meu amigo está no café.', answer: ['friend', 'café'], parts: ['My', 'is at the', ''], bank: ['market', 'café', 'park', 'friend'], note: '“My friend” é meu amigo. “At the café” indica onde ele está.' },
    { pt: 'Nós caminhamos até o parque.', answer: ['We', 'walk', 'to', 'the', 'park'], bank: ['the', 'market', 'walk', 'park', 'We', 'from', 'to'], note: '“To” indica o destino. “From” indica a origem.' },
  ],
  es: [
    { pt: 'O mercado está aberto.', answer: ['El', 'mercado', 'está', 'abierto'], bank: ['abierto', 'parque', 'está', 'El', 'cerrado', 'mercado'], note: '“Abierto” significa aberto. “Cerrado” significa fechado.' },
    { pt: 'Meu amigo está no café.', answer: ['amigo', 'café'], parts: ['Mi', 'está en el', ''], bank: ['mercado', 'café', 'parque', 'amigo'], note: '“Mi amigo” é meu amigo. “En el café” indica onde ele está.' },
    { pt: 'Nós caminhamos até o parque.', answer: ['Caminamos', 'al', 'parque'], bank: ['parque', 'del', 'mercado', 'Caminamos', 'al'], note: '“Al” combina “a” e “el” e indica o destino. “Del” indica a origem.' },
  ],
}

let cachedCatalog: CardItem[] | null = null
let catalogPromise: Promise<CardItem[]> | null = null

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

export function recordSrs(lang: Lang, word: string, rating: Rating) {
  const srsKey = `still:srs-v1:${lang}`
  try {
    const store = readSrsStore(lang)
    const prev = store[word] ?? { reps: 0, interval: 0, ease: 2.5, lastRating: rating, nextDue: Date.now() }
    const day = 86_400_000
    let reps = prev.reps
    let interval = prev.interval
    let ease = prev.ease
    if (rating === 'again') {
      reps = 0
      interval = 0.01
      ease = Math.max(1.3, ease - 0.2)
    } else if (rating === 'partial') {
      reps = reps + 1
      interval = reps === 1 ? 1 : Math.max(1, Math.round(interval * 1.2))
      ease = Math.max(1.3, ease - 0.1)
    } else {
      reps = reps + 1
      interval = reps === 1 ? 3 : Math.max(3, Math.round(interval * ease))
      ease = Math.min(3.0, ease + 0.1)
    }
    store[word] = { reps, interval, ease, lastRating: rating, nextDue: Date.now() + interval * day }
    localStorage.setItem(srsKey, JSON.stringify(store))
  } catch { /* Continue in memory */ }
}

function readVocabStart(lang: Lang): number {
  try {
    const saved = JSON.parse(localStorage.getItem('still.v1') || 'null')
    const lvl = saved?.[lang]?.level
    if (lvl === 'A2') return 600
    if (lvl === 'B1') return 1200
    if (lvl === 'B2') return 2400
  } catch { /* ignore */ }
  return 0
}

export function selectVocabSession(catalog: CardItem[], lang: Lang, size = 6): CardItem[] {
  const store = readSrsStore(lang)
  const now = Date.now()
  const startAt = catalog.length > 100 ? Math.min(readVocabStart(lang), Math.max(0, catalog.length - size)) : 0
  const due: CardItem[] = []
  const fresh: CardItem[] = []
  for (let idx = 0; idx < catalog.length; idx++) {
    const c = catalog[(startAt + idx) % catalog.length]
    const rec = store[c.word]
    if (!rec) fresh.push(c)
    else if (rec.nextDue <= now) due.push(c)
  }
  due.sort((a, b) => (store[a.word]?.nextDue ?? 0) - (store[b.word]?.nextDue ?? 0))
  const picked = [...due, ...fresh].slice(0, size)
  return picked.length ? picked : catalog.slice(startAt, startAt + size)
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

export function buildPhraseSession(catalog: CardItem[], lang: Lang, lessonOffset = 0): PhraseExercise[] {
  const studiedCount = Object.keys(readSrsStore(lang)).length
  const baseIdx = Math.max(0, (studiedCount >= 6 ? studiedCount - 6 : 0) + lessonOffset * 3)
  const generated: PhraseExercise[] = []

  for (let i = 0; i < catalog.length && generated.length < 3; i++) {
    const idx = (baseIdx + i) % catalog.length
    const card = catalog[idx]
    const cleanSentence = card.example.replace(/[.!?]+$/, '').trim()
    const regex = new RegExp(`(?<!\\p{L})(${card.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?!\\p{L})`, 'iu')
    const match = cleanSentence.match(regex)
    if (!match || match.index === undefined) continue
    const targetWord = match[1]
    const before = cleanSentence.slice(0, match.index).trim()
    const after = cleanSentence.slice(match.index + targetWord.length).trim()
    const distractors: string[] = []
    for (let d = 1; d < 20 && distractors.length < 3; d++) {
      const candidate = catalog[(idx + d * 3) % catalog.length].word
      if (candidate.toLowerCase() !== targetWord.toLowerCase() && !distractors.includes(candidate)) {
        distractors.push(candidate)
      }
    }
    generated.push({
      pt: card.translation,
      answer: [targetWord],
      parts: [before, after],
      bank: deterministicShuffle([targetWord, ...distractors], idx),
      note: `“${targetWord}” significa ${card.meaning}. ${card.usage}`,
    })
  }

  return generated.length === 3 ? generated : starterPhrases[lang]
}

export function buildSpeakingSession(catalog: CardItem[], lang: Lang, lessonOffset = 0): { title: string; target: string }[] {
  const studiedCount = Object.keys(readSrsStore(lang)).length
  const baseIdx = Math.max(0, (studiedCount >= 6 ? studiedCount - 6 : 0) + lessonOffset * 2)
  const picks: { title: string; target: string }[] = []
  for (let i = 0; i < catalog.length && picks.length < 3; i++) {
    const card = catalog[(baseIdx + i * 2) % catalog.length]
    if (card.example.length >= 16 && card.example.length <= 72) {
      picks.push({
        title: `Pratique “${card.word}”`,
        target: card.example,
      })
    }
  }
  return picks.length >= 2
    ? picks
    : [
        { title: 'Combine um encontro', target: lang === 'en' ? 'Meet me at the café near the park.' : 'Nos vemos en el café cerca del parque.' },
        { title: 'Diga onde está seu amigo', target: lang === 'en' ? 'My friend is at the market.' : 'Mi amigo está en el mercado.' },
      ]
}
