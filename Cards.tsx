import { useEffect, useState, type ReactNode } from 'react'
import { BookOpen, Loader2, Volume2 } from 'lucide-react'
import './cards.css'
import {
  computeNextSrs,
  formatSrsInterval,
  getCachedEnglishCatalog,
  isEnglishCatalogLoaded,
  loadEnglishCatalog,
  readSrsSettings,
  readSrsStore,
  recordSrsForSession,
  selectVocabSession,
  spanishCatalog,
  type CardItem,
  type Lang,
  type Rating,
} from './lessons'
import { speakText, stopSpeech, useSpeechStatus } from './speech'

type Props = { lang: Lang; storageKey: string; onDone: () => void; label: string; kicker?: ReactNode; sessionSize?: number }

const SESSION_SIZE = 6
const queueVersion = 6

type SavedSession = {
  version: number
  words: string[]
  queue: number[]
  shown: boolean
  recordedWords: string[]
}

type SessionState = {
  cards: CardItem[]
  queue: number[]
  shown: boolean
  recordedWords: string[]
}

function readSaved(key: string): SavedSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      (s?.version === queueVersion || s?.version === 5) &&
      Array.isArray(s.words) &&
      s.words.length > 0 &&
      Array.isArray(s.queue) &&
      s.queue.every((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < s.words.length)
    ) {
      const recordedWords = Array.isArray(s.recordedWords)
        ? s.recordedWords.filter((w: unknown): w is string => typeof w === 'string')
        : []
      return {
        version: queueVersion,
        words: s.words,
        queue: s.queue,
        shown: s.queue.length > 0 && s.shown === true,
        recordedWords,
      }
    }
  } catch { /* Storage unavailable */ }
  return null
}

function resolveSessionCards(catalog: CardItem[], lang: Lang, storageKey: string, sessionSize = SESSION_SIZE): SessionState {
  const saved = readSaved(storageKey)
  if (saved && !(saved.recordedWords.length === 0 && !saved.shown && saved.words.length !== sessionSize)) {
    const byWord = new Map(catalog.map(c => [c.word, c]))
    const restored = saved.words.map(w => byWord.get(w)).filter((c): c is CardItem => Boolean(c))
    if (restored.length === saved.words.length) {
      return {
        cards: restored,
        queue: saved.queue,
        shown: saved.shown,
        recordedWords: saved.recordedWords,
      }
    }
  }
  const fresh = selectVocabSession(catalog, lang, sessionSize)
  return { cards: fresh, queue: fresh.map((_, i) => i), shown: false, recordedWords: [] }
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

export function highlightWord(example: string, word: string): ReactNode {
  const target = word.trim()
  if (!target) return example

  const exactRegex = new RegExp(`(?<!\\p{L})(${escapeRegExp(target)})(?!\\p{L})`, 'iu')
  let match = exactRegex.exec(example)

  if (!match) {
    const inflectedRegex = new RegExp(`(?<!\\p{L})(${buildInflectionPattern(target)})(?!\\p{L})`, 'iu')
    match = inflectedRegex.exec(example)
  }

  if (!match || match.index === undefined) return example
  const start = match.index
  const end = start + match[0].length
  return (
    <>
      {example.slice(0, start)}
      <mark>{example.slice(start, end)}</mark>
      {example.slice(end)}
    </>
  )
}

export default function Cards(props: Props) {
  return <Practice key={props.storageKey + ':' + props.lang} {...props} />
}

function Practice({ lang, storageKey, onDone, label, kicker, sessionSize = SESSION_SIZE }: Props) {
  const [ready, setReady] = useState(() => lang !== 'en' || isEnglishCatalogLoaded())
  const [session, setSession] = useState<SessionState>(() =>
    lang !== 'en' || isEnglishCatalogLoaded()
      ? resolveSessionCards(lang === 'en' ? getCachedEnglishCatalog() : spanishCatalog, lang, storageKey, sessionSize)
      : { cards: [], queue: [], shown: false, recordedWords: [] }
  )
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (lang !== 'en') return
    if (isEnglishCatalogLoaded()) {
      setReady(true)
      return
    }
    let active = true
    loadEnglishCatalog().then(catalog => {
      if (!active) return
      setSession(resolveSessionCards(catalog, 'en', storageKey, sessionSize))
      setReady(true)
    })
    return () => { active = false }
  }, [lang, storageKey, sessionSize])

  const { cards, queue, shown, recordedWords } = session
  const current = queue[0]
  const card = ready && current !== undefined ? cards[current] : undefined
  const audioKey = card ? `card:${card.word}:${shown ? 'ex' : 'w'}` : undefined
  const audioState = useSpeechStatus(audioKey)

  useEffect(() => {
    if (!ready || !card) return
    speakText(shown ? card.example : card.word, lang, 0.96, audioKey)
    return stopSpeech
  }, [ready, card?.word, card?.example, shown, lang, audioKey])

  useEffect(() => {
    if (!ready) return
    const nextIdx = queue[1]
    if (nextIdx !== undefined && cards[nextIdx]?.imageUrl) {
      const pre = new Image()
      pre.src = cards[nextIdx].imageUrl!
    }
  }, [ready, queue, cards])

  function update(nextQueue: number[], reveal = false, nextRecorded = recordedWords) {
    const nextState: SessionState = { cards, queue: nextQueue, shown: reveal, recordedWords: nextRecorded }
    setSession(nextState)
    try {
      const payload: SavedSession = {
        version: queueVersion,
        words: cards.map(c => c.word),
        queue: nextQueue,
        shown: reveal,
        recordedWords: nextRecorded,
      }
      localStorage.setItem(storageKey, JSON.stringify(payload))
    } catch { /* Continue in memory */ }
  }

  function rate(rating: Rating) {
    if (!card) return
    const { retention } = readSrsSettings(lang)
    const { recordedWords: nextRecorded } = recordSrsForSession(lang, card.word, rating, recordedWords, Date.now(), retention)
    const [, ...rest] = queue
    if (rating === 'again') {
      const insertAt = Math.min(1, rest.length)
      const next = [...rest.slice(0, insertAt), current, ...rest.slice(insertAt)]
      update(next, false, nextRecorded)
    } else if (rating === 'hard' || rating === 'partial') {
      update([...rest, current], false, nextRecorded)
    } else {
      update(rest, false, nextRecorded)
    }
  }

  function finish() {
    try { localStorage.removeItem(storageKey) } catch { /* Continue in memory */ }
    onDone()
  }

  if (!ready) {
    return (
      <>
        <div className="slm-card sl-cards-skeleton" aria-busy="true" aria-live="polite">
          <div className="sl-cards-head">
            {kicker}
            <span className="sl-skel-pill" aria-hidden="true" />
          </div>
          <div className="sl-cards-media sl-skel-block" aria-hidden="true" />
          <div className="sl-skel-title" aria-hidden="true" />
          <div className="sl-skel-line" aria-hidden="true" />
        </div>
        <div className="slm-card slm-action-card sl-cards-skeleton" aria-hidden="true">
          <div className="sl-skel-line sl-skel-short" />
          <div className="sl-skel-btn" />
        </div>
      </>
    )
  }

  if (!card) {
    return (
      <>
        <div className="slm-card">
          {kicker}
          <div role="status"><h2>Sessão concluída</h2></div>
          <dl className="sl-cards-list">
            {cards.map(c => (
              <div key={c.word}>
                <dt lang={lang}>{c.word}</dt>
                <dd>{c.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="slm-card slm-action-card">
          <button type="button" className="slm-cta sl-cards-primary" onClick={finish}>
            {label}
          </button>
        </div>
      </>
    )
  }

  const remembered = Math.max(0, cards.length - queue.length)
  const srsStore = readSrsStore(lang)
  const { retention } = readSrsSettings(lang)
  const existingSrs = srsStore[card.word]
  const alreadyRecorded = recordedWords.includes(card.word)
  const againLabel = formatSrsInterval(computeNextSrs(existingSrs, 'again', Date.now(), retention).interval)
  const hardLabel = alreadyRecorded
    ? 'Rever na sessão'
    : formatSrsInterval(computeNextSrs(existingSrs, 'hard', Date.now(), retention).interval)
  const goodLabel = alreadyRecorded
    ? formatSrsInterval(existingSrs?.interval ?? 1)
    : formatSrsInterval(computeNextSrs(existingSrs, 'good', Date.now(), retention).interval)
  const easyLabel = alreadyRecorded
    ? formatSrsInterval(existingSrs?.interval ?? 1)
    : formatSrsInterval(computeNextSrs(existingSrs, 'easy', Date.now(), retention).interval)
  const isReviewCard = Boolean(existingSrs && existingSrs.reps > 0)
  const imageFailed = Boolean(card.imageUrl && failedImages[card.imageUrl])

  return (
    <>
      <div className="slm-card">
        <div className="sl-cards-head">
          {kicker}
          <div className="sl-cards-meta">
            <span className={`sl-cards-tag${isReviewCard ? ' is-review' : ''}`}>
              {isReviewCard ? 'Revisão' : 'Nova'}
            </span>
            <strong>{remembered} de {cards.length}</strong>
          </div>
        </div>
        <div className="sl-cards-face" lang={lang}>
          {card.imageUrl ? (
            <div className="sl-cards-media">
              {!imageFailed ? (
                <img
                  className="sl-cards-photo"
                  src={card.imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={() =>
                    setFailedImages(prev => (prev[card.imageUrl!] ? prev : { ...prev, [card.imageUrl!]: true }))
                  }
                />
              ) : (
                <div className="sl-cards-media-fallback" aria-hidden="true">
                  <BookOpen size={22} strokeWidth={1.75} />
                  <span>{card.word}</span>
                </div>
              )}
            </div>
          ) : card.spriteIndex !== undefined ? (
            <div
              className="sl-cards-picture"
              aria-hidden="true"
              style={{
                backgroundImage: 'url(/cards.png)',
                backgroundPosition:
                  (card.spriteIndex % 3) * 50 + '% ' + Math.floor(card.spriteIndex / 3) * 100 + '%',
              }}
            />
          ) : null}
          <div className="sl-cards-wordrow">
            <h2>{card.word}</h2>
            <button
              type="button"
              className="sl-cards-audio"
              aria-label="Ouvir pronúncia"
              aria-busy={audioState === 'loading'}
              data-audio-state={audioState}
              onClick={() => speakText(shown ? card.example : card.word, lang, 0.96, audioKey)}
            >
              {audioState === 'loading' ? <Loader2 className="sl-audio-spin" aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            </button>
          </div>
          <p>{highlightWord(card.example, card.word)}</p>
        </div>
      </div>

      <div className="slm-card slm-action-card">
        {shown ? (
          <div className="sl-cards-answer" aria-live="polite">
            <strong>{card.meaning}</strong>
            <p>{card.translation}</p>
            <p className="sl-cards-usage">
              <b>Contexto</b> {card.usage}
            </p>
          </div>
        ) : (
          <p className="sl-cards-prompt">Qual é o significado desta palavra em português?</p>
        )}

        <div className="sl-cards-stack">
          {!shown ? (
            <button
              type="button"
              className="slm-cta sl-cards-primary"
              onClick={() => update(queue, true)}
            >
              Mostrar tradução
            </button>
          ) : (
            <div className="sl-cards-ratings" role="group" aria-label="Quanto você lembrou?">
              <button type="button" className="sl-rate-again" onClick={() => rate('again')}>
                <b>Não lembro</b>
                <span>{againLabel}</span>
              </button>
              <button type="button" className="sl-rate-hard" onClick={() => rate('hard')}>
                <b>Difícil</b>
                <span>{hardLabel}</span>
              </button>
              <button type="button" className="sl-rate-good" onClick={() => rate('good')}>
                <b>Bom</b>
                <span>{goodLabel}</span>
              </button>
              <button type="button" className="sl-rate-easy" onClick={() => rate('easy')}>
                <b>Fácil</b>
                <span>{easyLabel}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
