import { describe, expect, it } from 'vitest'
import rawCatalog from './public/stories-100.json'
import {
  computeUnlockedStoryCount,
  getClosingMessage,
  getWrongChoiceFeedback,
  type Story,
} from './Stories'

type StoriesCatalog = {
  total: number
  stories: Story[]
}

function loadCatalog(): StoriesCatalog {
  return rawCatalog as StoriesCatalog
}

// Portuguese-specific characters or leaked PT words that must never appear in English TTS lines
const PORTUGUESE_DIACRITICS_RE = /[ãõçáéíóúâêôà]/i
const LEAKED_PT_PHRASE_RE = /\bmeans\s+(?!to\b|a\b|an\b|the\b|that\b|we\b|you\b|it\b|more\b|less\b|something\b|nothing\b|everything\b|having\b|being\b|doing\b|getting\b|making\b|taking\b|going\b|working\b|staying\b|starting\b|keeping\b|finding\b|giving\b|telling\b|asking\b|trying\b|using\b|paying\b|waiting\b|leaving\b|coming\b|moving\b|living\b|feeling\b|looking\b|showing\b|turning\b|setting\b|holding\b|bringing\b|running\b|writing\b|reading\b|speaking\b|listening\b|learning\b|building\b|choosing\b|sharing\b|planning\b|saving\b|spending\b|buying\b|selling\b|helping\b|calling\b|meeting\b|seeing\b|hearing\b|knowing\b|thinking\b|wanting\b|needing\b|liking\b|loving\b|hating\b|hoping\b|wishing\b|missing\b|forgetting\b|remembering\b|understanding\b|believing\b|agreeing\b|deciding\b|changing\b|growing\b|improving\b|fixing\b|solving\b|handling\b|managing\b|leading\b|following\b|joining\b|visiting\b|traveling\b|driving\b|walking\b|flying\b|eating\b|drinking\b|cooking\b|sleeping\b|waking\b|resting\b|relaxing\b|enjoying\b|celebrating\b|winning\b|losing\b|playing\b|watching\b|listening\b|talking\b|chatting\b|discussing\b|debating\b|negotiating\b|explaining\b|describing\b|comparing\b|checking\b|confirming\b|canceling\b|booking\b|ordering\b|picking\b|dropping\b|sending\b|receiving\b|opening\b|closing\b|breaking\b|stopping\b|continuing\b|finishing\b|ending\b|beginning\b|real\b|good\b|bad\b|fast\b|slow\b|easy\b|hard\b|new\b|old\b|big\b|small\b|long\b|short\b|high\b|low\b|early\b|late\b|free\b|busy\b|ready\b|sure\b|clear\b|fair\b|safe\b|true\b|false\b|right\b|wrong\b|better\b|worse\b|best\b|worst\b|less\b|more\b|enough\b|too\b|very\b|so\b|quite\b|just\b|only\b|even\b|still\b|already\b|never\b|always\b|often\b|sometimes\b|usually\b|rarely\b|soon\b|now\b|then\b|here\b|there\b|back\b|home\b|away\b|out\b|in\b|on\b|off\b|up\b|down\b|over\b|under\b|through\b|around\b|about\b|for\b|with\b|without\b|from\b|into\b|onto\b|upon\b|between\b|among\b|during\b|before\b|after\b|since\b|until\b|while\b|when\b|where\b|why\b|how\b|what\b|which\b|who\b|whom\b|whose\b|if\b|unless\b|although\b|though\b|because\b|whether\b|either\b|neither\b|both\b|all\b|some\b|any\b|no\b|none\b|every\b|each\b|many\b|much\b|few\b|little\b|several\b|most\b|other\b|another\b|such\b|own\b|same\b|different\b|first\b|second\b|third\b|last\b|next\b|previous\b|final\b|main\b|key\b|major\b|minor\b|extra\b|full\b|half\b|double\b|triple\b|zero\b|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b)/i
const HARDCODED_PERFECT_LIE_RE = /got every word right/i

describe('public/stories-100.json catalog contract', () => {
  it('contains exactly 24 stories with 6 per CEFR level (A1, A2, B1, B2) and unique sequential IDs', () => {
    const catalog = loadCatalog()
    expect(catalog.total).toBe(24)
    expect(catalog.stories).toHaveLength(24)

    const counts: Record<string, number> = { A1: 0, A2: 0, B1: 0, B2: 0 }
    const ids = new Set<number>()

    for (const story of catalog.stories) {
      expect(ids.has(story.id)).toBe(false)
      ids.add(story.id)
      counts[story.level] = (counts[story.level] ?? 0) + 1
      expect(story.title.trim().length).toBeGreaterThan(2)
      expect(story.words.length).toBeGreaterThanOrEqual(3)
    }

    expect(counts).toEqual({ A1: 6, A2: 6, B1: 6, B2: 6 })
    expect(catalog.stories.map(s => s.id)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1))
  })

  it('gives every story valid turns, 2 interactive prompts with 1 correct option each, and helpful wrong feedback', () => {
    const catalog = loadCatalog()

    for (const story of catalog.stories) {
      const msgSteps = story.steps.filter(s => s.type === 'msg')
      const choiceSteps = story.steps.filter(s => s.type === 'choice')

      expect(story.steps.length, `Story #${story.id} step count`).toBeGreaterThanOrEqual(4)
      expect(story.steps.length, `Story #${story.id} step count`).toBeLessThanOrEqual(8)
      expect(msgSteps.length, `Story #${story.id} msg count`).toBeGreaterThanOrEqual(3)
      expect(choiceSteps.length, `Story #${story.id} choice count`).toBe(2)

      for (const step of story.steps) {
        if (step.type === 'msg') {
          expect(step.text.trim().length, `Story #${story.id} empty msg text`).toBeGreaterThan(0)
          expect(step.pt.trim().length, `Story #${story.id} empty msg pt`).toBeGreaterThan(0)
        } else {
          expect(step.prompt.trim().length, `Story #${story.id} empty prompt`).toBeGreaterThan(0)
          expect(step.options.length, `Story #${story.id} options`).toBeGreaterThanOrEqual(2)
          const correctCount = step.options.filter(o => o.correct).length
          expect(correctCount, `Story #${story.id} must have exactly 1 correct option`).toBe(1)

          for (const opt of step.options) {
            expect(opt.label.trim().length).toBeGreaterThan(0)
            expect(opt.reply.trim().length).toBeGreaterThan(0)
            expect(opt.replyPt.trim().length).toBeGreaterThan(0)
            if (!opt.correct) {
              expect(
                (opt.wrongHintPt ?? '').trim().length,
                `Story #${story.id} wrong option "${opt.label}" must provide wrongHintPt`
              ).toBeGreaterThan(8)
            }
          }
        }
      }
    }
  })

  it('keeps all English TTS lines 100% pure English with no leaked Portuguese or hardcoded perfect-score lies', () => {
    const catalog = loadCatalog()

    for (const story of catalog.stories) {
      for (const step of story.steps) {
        if (step.type === 'msg') {
          expect(step.text, `Story #${story.id} PT diacritic in EN msg`).not.toMatch(PORTUGUESE_DIACRITICS_RE)
          expect(step.text, `Story #${story.id} hardcoded lie in EN msg`).not.toMatch(HARDCODED_PERFECT_LIE_RE)
        } else {
          for (const opt of step.options) {
            expect(opt.reply, `Story #${story.id} PT diacritic in EN reply`).not.toMatch(PORTUGUESE_DIACRITICS_RE)
            expect(opt.reply, `Story #${story.id} leaked PT after "means"`).not.toMatch(LEAKED_PT_PHRASE_RE)
          }
        }
      }
    }
  })
})

describe('Histórias do Crux progression and accuracy helpers', () => {
  it('computes progressive unlocked story counts cleanly across A1–B2 for a 24-story catalog', () => {
    // A1 starts with first 3 unlocked
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 0, doneCount: 0, missionsCompleted: 0 })).toBe(3)
    // A2 unlocks up to 9 (supports both scaled bonus 6 and legacy LevelTest bonus 22)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 6, doneCount: 0, missionsCompleted: 0 })).toBe(9)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 22, doneCount: 0, missionsCompleted: 0 })).toBe(9)
    // B1 unlocks up to 15 (supports both scaled bonus 12 and legacy LevelTest bonus 47)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 12, doneCount: 0, missionsCompleted: 0 })).toBe(15)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 47, doneCount: 0, missionsCompleted: 0 })).toBe(15)
    // B2 unlocks up to 21 (supports both scaled bonus 18 and legacy LevelTest bonus 72)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 18, doneCount: 0, missionsCompleted: 0 })).toBe(21)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 72, doneCount: 0, missionsCompleted: 0 })).toBe(21)
    // Completed stories + missions unlock remaining stories up to catalog total
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 0, doneCount: 2, missionsCompleted: 3 })).toBe(8)
    expect(computeUnlockedStoryCount({ totalStories: 24, levelBonus: 72, doneCount: 4, missionsCompleted: 5 })).toBe(24)
    expect(computeUnlockedStoryCount({ totalStories: 0, levelBonus: 0, doneCount: 0, missionsCompleted: 0 })).toBe(0)
  })

  it('returns an honest accuracy-aware closing message in pure English with PT-BR translation', () => {
    const perfect = getClosingMessage(0)
    expect(perfect.text).toMatch(/perfect|nailed/i)
    expect(perfect.text).not.toMatch(PORTUGUESE_DIACRITICS_RE)
    expect(perfect.pt.length).toBeGreaterThan(10)

    const withMistakes = getClosingMessage(2)
    expect(withMistakes.text).not.toMatch(/every word right|perfect|nailed/i)
    expect(withMistakes.text).toMatch(/great practice|finished/i)
    expect(withMistakes.text).not.toMatch(PORTUGUESE_DIACRITICS_RE)
    expect(withMistakes.pt.length).toBeGreaterThan(10)
  })

  it('returns specific wrong-choice feedback when available and a helpful fallback otherwise', () => {
    expect(
      getWrongChoiceFeedback({
        label: 'I sleep at eight.',
        reply: 'I sleep at eight.',
        replyPt: 'Eu durmo às oito.',
        wrongHintPt: 'Essa frase fala sobre dormir. Escolha a opção que pede café.',
        correct: false,
      })
    ).toBe('Essa frase fala sobre dormir. Escolha a opção que pede café.')

    expect(
      getWrongChoiceFeedback({
        label: 'Wrong option',
        reply: 'Wrong option',
        replyPt: 'Opção errada',
        correct: false,
      })
    ).toContain('Opção errada')
  })
})

