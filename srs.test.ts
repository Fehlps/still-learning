import { describe, it, expect, beforeEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import rawAnki4000 from './public/anki-4000.json'
import { ankiDecks } from './ankiDecks'
import {
  computeNextSrs,
  formatSrsInterval,
  recordSrsForSession,
  readSrsStore,
  selectVocabSession,
  type CardItem,
  type SrsRecord,
} from './lessons'
import { highlightWord } from './Cards'

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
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

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
})

describe('FSRS schedule computation (computeNextSrs & formatSrsInterval)', () => {
  const now = 1_700_000_000_000
  const day = 86_400_000

  it('computes monotonic FSRS initial intervals across all four ratings (again < hard < good < easy)', () => {
    const again = computeNextSrs(undefined, 'again', now, 0.9)
    const hard = computeNextSrs(undefined, 'hard', now, 0.9)
    const good = computeNextSrs(undefined, 'good', now, 0.9)
    const easy = computeNextSrs(undefined, 'easy', now, 0.9)

    expect(again.reps).toBe(0)
    expect(again.interval).toBe(0.01)
    expect(again.lapses).toBe(1)
    expect(again.stability).toBeGreaterThan(0)
    expect(again.difficulty).toBeGreaterThan(0)
    expect(again.nextDue).toBe(now + 0.01 * day)

    expect(hard.reps).toBe(1)
    expect(hard.interval).toBe(1)
    expect(hard.lastRating).toBe('hard')

    expect(good.reps).toBe(1)
    expect(good.interval).toBe(3)
    expect(good.lastRating).toBe('good')

    expect(easy.reps).toBe(1)
    expect(easy.interval).toBe(7)
    expect(easy.lastRating).toBe('easy')

    expect(again.interval).toBeLessThan(hard.interval)
    expect(hard.interval).toBeLessThan(good.interval)
    expect(good.interval).toBeLessThan(easy.interval)

    // Backward-compatible legacy 'partial' rating maps to 'hard'
    const partial = computeNextSrs(undefined, 'partial', now, 0.9)
    expect(partial).toEqual(hard)
  })

  it('scales intervals with desired retention (85% longer than 90% longer than 92%) and migrates legacy SM-2 records', () => {
    const legacySm2: SrsRecord = {
      reps: 2,
      interval: 6,
      ease: 2.5,
      lastRating: 'easy',
      nextDue: now,
      lastReviewed: now - 6 * day,
    }

    const r85 = computeNextSrs(legacySm2, 'good', now, 0.85)
    const r90 = computeNextSrs(legacySm2, 'good', now, 0.9)
    const r92 = computeNextSrs(legacySm2, 'good', now, 0.92)

    expect(r85.interval).toBeGreaterThan(r90.interval)
    expect(r90.interval).toBeGreaterThan(r92.interval)
    expect(r90.reps).toBe(3)
    expect(r90.stability).toBeGreaterThan(legacySm2.interval)

    // Monotonic ordering on subsequent reviews
    const hard = computeNextSrs(legacySm2, 'hard', now, 0.9)
    const easy = computeNextSrs(legacySm2, 'easy', now, 0.9)
    expect(hard.interval).toBeLessThan(r90.interval)
    expect(r90.interval).toBeLessThan(easy.interval)

    // Lapse resets reps to 0, increments lapses, and shrinks stability without trapping difficulty out of [1, 10]
    const lapsed = computeNextSrs(legacySm2, 'again', now, 0.9)
    expect(lapsed.reps).toBe(0)
    expect(lapsed.interval).toBe(0.01)
    expect(lapsed.lapses).toBe(1)
    expect(lapsed.difficulty).toBeGreaterThanOrEqual(1)
    expect(lapsed.difficulty).toBeLessThanOrEqual(10)
  })

  it('formats intervals into natural PT-BR labels', () => {
    expect(formatSrsInterval(0.01)).toBe('Rever logo')
    expect(formatSrsInterval(1)).toBe('1 dia')
    expect(formatSrsInterval(3)).toBe('3 dias')
    expect(formatSrsInterval(7)).toBe('7 dias')
    expect(formatSrsInterval(14)).toBe('2 sem.')
    expect(formatSrsInterval(21)).toBe('3 sem.')
    expect(formatSrsInterval(30)).toBe('1 mês')
    expect(formatSrsInterval(60)).toBe('2 meses')
  })
})

describe('SRS single-recording per session (recordSrsForSession)', () => {
  it('records SRS only on the first rating of a word in a session and skips subsequent ratings', () => {
    const t0 = 1_700_000_000_000
    const first = recordSrsForSession('en', 'agree', 'hard', [], t0)
    expect(first.recorded).toBe(true)
    expect(first.recordedWords).toEqual(['agree'])

    const afterFirst = readSrsStore('en').agree
    expect(afterFirst.reps).toBe(1)
    expect(afterFirst.interval).toBe(1)
    expect(afterFirst.lastRating).toBe('hard')

    // Re-practiced in the same session and now remembered: must NOT double-record SRS
    const second = recordSrsForSession('en', 'agree', 'good', first.recordedWords, t0 + 60_000)
    expect(second.recorded).toBe(false)
    expect(second.recordedWords).toEqual(['agree'])

    const afterSecond = readSrsStore('en').agree
    expect(afterSecond).toEqual(afterFirst)
  })
})

describe('selectVocabSession due/new separation and soonest-due fallback', () => {
  it('combines due reviews plus explicit newPerDay limit when configured', () => {
    const now = Date.now()
    const day = 86_400_000
    const catalog: CardItem[] = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'].map(word => ({
      word,
      example: `Example ${word}.`,
      meaning: word,
      translation: word,
      usage: word,
    }))
    localStorage.setItem(
      'still:srs-v1:en',
      JSON.stringify({
        w1: { reps: 1, interval: 1, ease: 2.5, lastRating: 'good', nextDue: now - 2 * day },
        w2: { reps: 1, interval: 1, ease: 2.5, lastRating: 'good', nextDue: now - 1 * day },
      }),
    )

    const picked = selectVocabSession(catalog, 'en', 4, { newLimit: 3 })
    expect(picked.map(c => c.word)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5'])
  })

  it('picks soonest-due cards sorted by nextDue ascending when no due or fresh cards exist', () => {
    const now = Date.now()
    const day = 86_400_000
    const catalog: CardItem[] = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot'].map(word => ({
      word,
      example: `Example ${word}.`,
      meaning: word,
      translation: word,
      usage: word,
    }))

    const store: Record<string, SrsRecord> = {
      alpha: { reps: 2, interval: 10, ease: 2.5, lastRating: 'easy', nextDue: now + 10 * day },
      bravo: { reps: 1, interval: 2, ease: 2.5, lastRating: 'hard', nextDue: now + 2 * day },
      charlie: { reps: 3, interval: 15, ease: 2.6, lastRating: 'easy', nextDue: now + 15 * day },
      delta: { reps: 1, interval: 1, ease: 2.4, lastRating: 'hard', nextDue: now + 1 * day },
      echo: { reps: 2, interval: 5, ease: 2.5, lastRating: 'good', nextDue: now + 5 * day },
      foxtrot: { reps: 1, interval: 3, ease: 2.5, lastRating: 'good', nextDue: now + 3 * day },
    }
    localStorage.setItem('still:srs-v1:en', JSON.stringify(store))

    const picked = selectVocabSession(catalog, 'en', 3)
    expect(picked.map(c => c.word)).toEqual(['delta', 'bravo', 'foxtrot'])
  })
})

describe('highlightWord word-boundary matching', () => {
  const render = (example: string, word: string) =>
    renderToStaticMarkup(highlightWord(example, word))

  it('never highlights a short word as a substring inside an unrelated word', () => {
    expect(render('I managed to get good grades.', 'age')).toBe('I managed to get good grades.')
    expect(render('Did you catch the ball?', 'cat')).toBe('Did you catch the ball?')
  })

  it('highlights exact standalone words case-insensitively across punctuation', () => {
    expect(render('The students agree they have too much homework.', 'agree')).toBe(
      'The students <mark>agree</mark> they have too much homework.'
    )
    expect(render('Is your birthday in August?', 'august')).toBe(
      'Is your birthday in <mark>August</mark>?'
    )
  })

  it('matches common English inflections when exact base word is not present', () => {
    expect(render('The woman enjoys riding her bicycle.', 'enjoy')).toBe(
      'The woman <mark>enjoys</mark> riding her bicycle.'
    )
    expect(render('Helen dashed up the stairs quickly.', 'dash')).toBe(
      'Helen <mark>dashed</mark> up the stairs quickly.'
    )
    expect(render('The coach spurred her team forward.', 'spur')).toBe(
      'The coach <mark>spurred</mark> her team forward.'
    )
    expect(render('I heard about the dance. This excited me.', 'excite')).toBe(
      'I heard about the dance. This <mark>excited</mark> me.'
    )
  })
})

type RawAnki4000 = {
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

describe('public/anki-4000.json & ankiDecks.ts sanitization contract', () => {
  const loadAnki = (): RawAnki4000 => rawAnki4000 as unknown as RawAnki4000

  const findCard = (data: RawAnki4000, book: number, unit: number, word: string) => {
    const b = data.books.find(x => x.book === book)
    const u = b?.units.find(x => x.unit === unit)
    return u?.cards.find(c => c[0].toLowerCase() === word.toLowerCase())
  }

  it('contains zero HTML fragments, broken tags, or empty fields across the entire catalog', () => {
    const data = loadAnki()
    for (const b of data.books) {
      for (const u of b.units) {
        for (const card of u.cards) {
          const joined = card.join(' | ')
          expect(joined, `Book ${b.book} Unit ${u.unit} (${card[0]})`).not.toMatch(/<|>|\/div>|\.n\./i)
          for (const field of card) {
            expect(field.trim().length, `Empty field in ${card[0]}`).toBeGreaterThan(0)
          }
        }
      }
    }
  })

  it('fixes the merged occupy entry in Book 3 Unit 2', () => {
    const data = loadAnki()
    const occupy = findCard(data, 3, 2, 'occupy')
    expect(occupy).toBeDefined()
    expect(occupy![2]).toMatch(/occupied/i)
    expect(occupy![2]).not.toMatch(/Lincoln|penny/i)
    expect(occupy![3]).toBe('ocupar')
    expect(occupy![5]).not.toMatch(/\/div>|\.n\./i)
  })

  it('has accurate PT-BR meanings for all audited words and zero PT-PT leftovers', () => {
    const data = loadAnki()
    const expected: [number, number, string, string][] = [
      [1, 1, 'agree', 'concordar'],
      [1, 1, 'enjoy', 'aproveitar / gostar de'],
      [1, 3, 'ever', 'já / alguma vez'],
      [1, 4, 'content', 'satisfeito / contente'],
      [1, 6, 'dash', 'correr rapidamente'],
      [1, 8, 'single', 'único / só um'],
      [1, 8, 'tear', 'rasgar'],
      [1, 9, 'see', 'ver'],
      [1, 11, 'think', 'pensar'],
      [1, 13, 'found', 'fundar'],
      [1, 15, 'excite', 'empolgar / animar'],
      [2, 22, 'resume', 'retomar'],
      [2, 22, 'tissue', 'lenço de papel'],
      [2, 24, 'disabled', 'com deficiência'],
      [2, 25, 'form', 'formar'],
      [2, 27, 'bug', 'inseto'],
      [2, 27, 'hire', 'contratar'],
      [2, 28, 'branch', 'galho'],
      [2, 28, 'cast', 'lançar / arremessar'],
      [2, 28, 'sort', 'tipo / espécie'],
      [3, 1, 'found', 'fundar'],
      [4, 9, 'excel', 'se destacar'],
      [4, 13, 'tie', 'amarrar'],
      [4, 27, 'found', 'fundar'],
      [6, 23, 'subject', 'submeter'],
      [6, 24, 'spur', 'incentivar / impulsionar'],
      [6, 26, 'flatter', 'bajular / elogiar'],
      [6, 28, 'guts', 'entranhas / instinto'],
      [6, 29, 'foul', 'desagradável / fétido'],
      [6, 30, 'bulk', 'volume / corpo grande'],
    ]

    for (const [book, unit, word, meaning] of expected) {
      const card = findCard(data, book, unit, word)
      expect(card, `Missing ${word} in B${book}U${unit}`).toBeDefined()
      expect(card![3], `Wrong meaning for ${word} in B${book}U${unit}`).toBe(meaning)
    }

    const excite = findCard(data, 1, 15, 'excite')
    expect(excite![4]).toContain('Isso me empolgou')
    expect(excite![4]).not.toMatch(/excitou/i)

    const rawText = JSON.stringify(data)
    expect(rawText).not.toMatch(/demasiados trabalhos de casa|prémio|insectos|pára-quedas|pressionaram-no/i)
    expect(rawText).not.toMatch(/acontece com frequência, acontece com frequência|é rico, é rico|está cansado, então está cansado/i)
  })

  it('keeps ankiDecks.ts Units 1-3 aligned with sanitized anki-4000.json', () => {
    const data = loadAnki()
    const book1 = data.books.find(b => b.book === 1)!
    for (let uIdx = 0; uIdx < 3; uIdx++) {
      const deckCards = ankiDecks[uIdx].cards
      const jsonCards = book1.units[uIdx].cards
      expect(deckCards).toHaveLength(jsonCards.length)
      for (let i = 0; i < deckCards.length; i++) {
        expect(deckCards[i].word).toBe(jsonCards[i][0])
        expect(deckCards[i].meaning).toBe(jsonCards[i][3])
        expect(deckCards[i].translation).toBe(jsonCards[i][4])
      }
    }
  })
})
