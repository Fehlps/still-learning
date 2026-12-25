import { describe, it, expect, beforeEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  missionSizesForGoal,
  CEFR_VOCAB_START,
  readVocabStart,
  clearLangSessionCaches,
  selectVocabSession,
  buildPhraseSession,
  buildSpeakingSession,
  type CardItem,
} from './lessons'
import LearningPath from './LearningPath'
import { scoreLevelTest, levelLabels } from './LevelTest'
import { pronunciationReport } from './Speaking'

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

describe('Meta Diária sizing (missionSizesForGoal)', () => {
  it('maps 5, 15, and 20 minute goals to their exact Etapa counts and falls back to 15 min', () => {
    expect(missionSizesForGoal(5)).toEqual({ cards: 4, phrases: 2, speaking: 2 })
    expect(missionSizesForGoal(15)).toEqual({ cards: 6, phrases: 3, speaking: 2 })
    expect(missionSizesForGoal(20)).toEqual({ cards: 10, phrases: 4, speaking: 3 })
    expect(missionSizesForGoal(10)).toEqual({ cards: 6, phrases: 3, speaking: 2 })
    expect(missionSizesForGoal(0)).toEqual({ cards: 6, phrases: 3, speaking: 2 })
  })
})

describe('CEFR vocab offset consistency across all three Etapas', () => {
  const largeCatalog: CardItem[] = Array.from({ length: 2600 }, (_, i) => ({
    word: `word${i}`,
    example: `We practiced word${i} together today.`,
    meaning: `significado ${i}`,
    translation: `Nós praticamos palavra ${i} juntos hoje.`,
    usage: `Nota de uso ${i}.`,
  }))

  it('uses CEFR_VOCAB_START consistently in selectVocabSession, buildPhraseSession, and buildSpeakingSession', () => {
    expect(CEFR_VOCAB_START).toEqual({ A1: 0, A2: 600, B1: 1200, B2: 2400 })

    localStorage.setItem('still.v1', JSON.stringify({ en: { level: 'B1' } }))
    expect(readVocabStart('en')).toBe(1200)

    const cards = selectVocabSession(largeCatalog, 'en', 4)
    expect(cards).toHaveLength(4)
    expect(cards[0].word).toBe('word1200')

    const phrases = buildPhraseSession(largeCatalog, 'en', 0, 2)
    expect(phrases).toHaveLength(2)
    expect(phrases[0].answer).toEqual(['word1200'])

    const speaking = buildSpeakingSession(largeCatalog, 'en', 0, 3)
    expect(speaking).toHaveLength(3)
    expect(speaking[0].title).toContain('word1200')
  })

  it('clears all stale session caches for a language via clearLangSessionCaches', () => {
    const keys = [
      'still:practice-v1:en:mission:0',
      'still:practice-v1:en:mission:1',
      'still:practice-v1:en:mission:2',
      'still:practice-v1:en:mission:2:phrase',
      'still:practice-v1:en:solo:0',
      'still:practice-v1:en:solo:1',
      'still:practice-v1:en:solo:2',
      'still:practice-v1:en:solo:2:phrase',
      'still:phrase-lesson:en',
      'still:speak-lesson:en',
    ]
    for (const k of keys) localStorage.setItem(k, 'stale')
    localStorage.setItem('still:practice-v1:es:mission:0', 'keep')

    clearLangSessionCaches('en')

    for (const k of keys) {
      expect(localStorage.getItem(k), `Expected ${k} to be cleared`).toBeNull()
    }
    expect(localStorage.getItem('still:practice-v1:es:mission:0')).toBe('keep')
  })
})

describe('Frases generation (buildPhraseSession)', () => {
  it('preserves original ending punctuation (?, !, .) and matches inflected forms without leaking the answer in hint', () => {
    const catalog: CardItem[] = [
      {
        word: 'arrive',
        example: 'Did the train arrive on time?',
        meaning: 'chegar',
        translation: 'O trem chegou na hora?',
        usage: 'Use arrive para chegada.',
      },
      {
        word: 'duck',
        example: 'Two ducks swam across the quiet pond!',
        meaning: 'pato',
        translation: 'Dois patos nadaram pelo lago tranquilo!',
        usage: 'Plural de duck é ducks.',
      },
      {
        word: 'enjoy',
        example: 'She enjoys reading every night.',
        meaning: 'aproveitar',
        translation: 'Ela gosta de ler todas as noites.',
        usage: 'Terceira pessoa recebe -s.',
      },
      {
        word: 'market',
        example: 'The market opens early.',
        meaning: 'mercado',
        translation: 'O mercado abre cedo.',
        usage: 'Substantivo comum.',
      },
      {
        word: 'friend',
        example: 'My friend lives nearby.',
        meaning: 'amigo',
        translation: 'Meu amigo mora perto.',
        usage: 'Substantivo comum.',
      },
    ]

    const session = buildPhraseSession(catalog, 'en', 0, 3)
    expect(session).toHaveLength(3)

    // Question mark preserved
    expect(session[0].ending).toBe('?')
    expect(session[0].answer).toEqual(['arrive'])
    expect(session[0].hint).toBeDefined()
    expect(session[0].hint!.toLowerCase()).not.toContain('arrive')
    expect(session[0].note).toContain('arrive')

    // Exclamation mark preserved + inflected plural "ducks" matched
    expect(session[1].ending).toBe('!')
    expect(session[1].answer).toEqual(['ducks'])
    expect(session[1].hint!.toLowerCase()).not.toContain('duck')

    // Period preserved + inflected verb "enjoys" matched
    expect(session[2].ending).toBe('.')
    expect(session[2].answer).toEqual(['enjoys'])
    expect(session[2].hint!.toLowerCase()).not.toContain('enjoy')
  })

  it('matches -ed/-ing inflections on e-ending words like arrive -> arrived', () => {
    const catalog: CardItem[] = [
      {
        word: 'arrive',
        example: 'They arrived at the airport early.',
        meaning: 'chegar',
        translation: 'Eles chegaram ao aeroporto cedo.',
        usage: 'Passado regular de arrive.',
      },
      {
        word: 'park',
        example: 'The park is quiet.',
        meaning: 'parque',
        translation: 'O parque está tranquilo.',
        usage: 'Substantivo.',
      },
      {
        word: 'train',
        example: 'The train left fast.',
        meaning: 'trem',
        translation: 'O trem partiu rápido.',
        usage: 'Substantivo.',
      },
      {
        word: 'hotel',
        example: 'The hotel is near.',
        meaning: 'hotel',
        translation: 'O hotel é perto.',
        usage: 'Substantivo.',
      },
    ]

    const session = buildPhraseSession(catalog, 'en', 0, 1)
    expect(session).toHaveLength(1)
    expect(session[0].answer).toEqual(['arrived'])
    expect(session[0].parts).toEqual(['They', 'at the airport early'])
  })

  it('avoids capitalization giveaways in the word bank when the blank is at sentence start', () => {
    const catalog: CardItem[] = [
      {
        word: 'friends',
        example: 'Friends help each other every day.',
        meaning: 'amigos',
        translation: 'Amigos se ajudam todos os dias.',
        usage: 'Substantivo plural.',
      },
      {
        word: 'market',
        example: 'The market is open.',
        meaning: 'mercado',
        translation: 'O mercado está aberto.',
        usage: 'Substantivo.',
      },
      {
        word: 'coffee',
        example: 'Coffee tastes warm.',
        meaning: 'café',
        translation: 'Café tem sabor quente.',
        usage: 'Substantivo.',
      },
      {
        word: 'river',
        example: 'The river flows south.',
        meaning: 'rio',
        translation: 'O rio corre para o sul.',
        usage: 'Substantivo.',
      },
    ]

    const session = buildPhraseSession(catalog, 'en', 0, 1)
    expect(session).toHaveLength(1)
    expect(session[0].parts?.[0]).toBe('')
    expect(session[0].answer).toEqual(['Friends'])
    // Every word in the bank must start with an uppercase letter so there is no giveaway
    for (const chip of session[0].bank) {
      expect(chip[0]).toBe(chip[0].toUpperCase())
    }
  })
})

describe('Teste de Nivelamento scoring (scoreLevelTest)', () => {
  // English question answer keys: [0 (A1,1), 1 (A1,1), 0 (A2,2), 0 (B1,3), 2 (B1,3), 1 (B2,4)] -> maxScore = 14
  const wrong = [3, 3, 3, 3, 3, 3]

  it('places 0% and A1-only learners in A1', () => {
    expect(scoreLevelTest(wrong, 'en')).toEqual({ level: 'A1', score: 0, maxScore: 14 })
    expect(scoreLevelTest([0, 1, 3, 3, 3, 3], 'en')).toEqual({ level: 'A1', score: 2, maxScore: 14 })
  })

  it('places 100% A1+A2 learners (4/14 = 28.6%) in A2 instead of trapping them in A1', () => {
    expect(scoreLevelTest([0, 1, 0, 3, 3, 3], 'en')).toEqual({ level: 'A2', score: 4, maxScore: 14 })
    // 7/14 = 50% still A2 (below 55% B1 threshold)
    expect(scoreLevelTest([0, 1, 0, 0, 3, 3], 'en')).toEqual({ level: 'A2', score: 7, maxScore: 14 })
  })

  it('places B1 learners accurately across the 55%-79% range', () => {
    // 8/14 = 57.1% -> B1
    expect(scoreLevelTest([3, 3, 0, 0, 2, 3], 'en')).toEqual({ level: 'B1', score: 8, maxScore: 14 })
    // 10/14 = 71.4% (all A1+A2+B1) -> B1
    expect(scoreLevelTest([0, 1, 0, 0, 2, 3], 'en')).toEqual({ level: 'B1', score: 10, maxScore: 14 })
    // 11/14 = 78.6% -> B1
    expect(scoreLevelTest([0, 1, 0, 0, 3, 1], 'en')).toEqual({ level: 'B1', score: 11, maxScore: 14 })
  })

  it('places B2 learners at >= 80% (12/14 and 14/14)', () => {
    expect(scoreLevelTest([3, 3, 0, 0, 2, 1], 'en')).toEqual({ level: 'B2', score: 12, maxScore: 14 })
    expect(scoreLevelTest([0, 1, 0, 0, 2, 1], 'en')).toEqual({ level: 'B2', score: 14, maxScore: 14 })
  })

  it('shares CEFR_VOCAB_START as the single source of truth in levelLabels', () => {
    expect(levelLabels.A1.vocabStart).toBe(CEFR_VOCAB_START.A1)
    expect(levelLabels.A2.vocabStart).toBe(CEFR_VOCAB_START.A2)
    expect(levelLabels.B1.vocabStart).toBe(CEFR_VOCAB_START.B1)
    expect(levelLabels.B2.vocabStart).toBe(CEFR_VOCAB_START.B2)
  })
})

describe('Completed Missão Diária card 0 styling (LearningPath)', () => {
  it('renders card 0 with active class and repeat status when completed is true', () => {
    const html = renderToStaticMarkup(
      createElement(LearningPath, {
        steps: ['Vocabulário', 'Frases', 'Fala'],
        current: 0,
        completed: true,
        label: 'Repetir missão',
        onStart: () => {},
      })
    )
    const items = html.match(/<li[^>]*>[\s\S]*?<\/li>/g) ?? []
    expect(items).toHaveLength(3)
    expect(items[0]).toContain('class="active"')
    expect(items[0]).toContain('Pronta para repetir')
    expect(items[0]).not.toContain('class="passed"')
    expect(items[0]).not.toContain('Concluída')
    expect(items[1]).toContain('class="passed"')
    expect(items[1]).toContain('Concluída')
    expect(items[2]).toContain('class="passed"')
    expect(items[2]).toContain('Concluída')
  })
})

describe('Fala pronunciation scoring (pronunciationReport)', () => {
  it('aligns common English contractions with expanded forms without penalty', () => {
    expect(pronunciationReport("I've been there.", 'I have been there')).toEqual({ score: 100, feedback: [] })
    expect(pronunciationReport("We don't know.", 'we do not know')).toEqual({ score: 100, feedback: [] })
    expect(pronunciationReport("It's raining and they're late.", 'it is raining and they are late')).toEqual({ score: 100, feedback: [] })
    expect(pronunciationReport("We're ready, I can't wait.", 'we are ready i cannot wait')).toEqual({ score: 100, feedback: [] })
  })

  it('aligns digits with English number words without penalty', () => {
    expect(pronunciationReport('The train leaves at 7.', 'the train leaves at seven')).toEqual({ score: 100, feedback: [] })
    expect(pronunciationReport('She bought twenty one apples.', 'she bought 21 apples')).toEqual({ score: 100, feedback: [] })
  })

  it('penalizes extra unrelated spoken words (insertions) instead of scoring 100%', () => {
    const clean = pronunciationReport('The market is open.', 'the market is open')
    expect(clean.score).toBe(100)

    const noisy = pronunciationReport(
      'The market is open.',
      'hello random extra words the market is open foo bar baz qux'
    )
    expect(noisy.score).toBeLessThan(50)
    expect(noisy.feedback.length).toBeGreaterThan(0)
  })
})
