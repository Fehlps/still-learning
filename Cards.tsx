import { useEffect, useState, type ReactNode } from 'react'
import { Loader2, Volume2 } from 'lucide-react'
import './cards.css'
import {
  getCachedEnglishCatalog,
  loadEnglishCatalog,
  recordSrs,
  selectVocabSession,
  spanishCatalog,
  type CardItem,
  type Lang,
  type Rating,
} from './lessons'
import { speakText, stopSpeech, useSpeechStatus } from './speech'

type Props = { lang: Lang; storageKey: string; onDone: () => void; label: string; kicker?: ReactNode }

const SESSION_SIZE = 6
const queueVersion = 5

type SavedSession = {
  version: number
  words: string[]
  queue: number[]
  shown: boolean
}

function readSaved(key: string): SavedSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      s?.version === queueVersion &&
      Array.isArray(s.words) &&
      s.words.length > 0 &&
      Array.isArray(s.queue) &&
      s.queue.every((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < s.words.length)
    ) {
      return { version: queueVersion, words: s.words, queue: s.queue, shown: s.queue.length > 0 && s.shown === true }
    }
  } catch { /* Storage unavailable */ }
  return null
}

function resolveSessionCards(catalog: CardItem[], lang: Lang, storageKey: string): { cards: CardItem[]; queue: number[]; shown: boolean } {
  const saved = readSaved(storageKey)
  if (saved) {
    const byWord = new Map(catalog.map(c => [c.word, c]))
    const restored = saved.words.map(w => byWord.get(w)).filter((c): c is CardItem => Boolean(c))
    if (restored.length === saved.words.length) {
      return { cards: restored, queue: saved.queue, shown: saved.shown }
    }
  }
  const fresh = selectVocabSession(catalog, lang, SESSION_SIZE)
  return { cards: fresh, queue: fresh.map((_, i) => i), shown: false }
}

function highlightWord(example: string, word: string) {
  const idx = example.toLowerCase().indexOf(word.toLowerCase())
  if (idx === -1) return example
  return (
    <>
      {example.slice(0, idx)}
      <mark>{example.slice(idx, idx + word.length)}</mark>
      {example.slice(idx + word.length)}
    </>
  )
}

export default function Cards(props: Props) {
  return <Practice key={props.storageKey + ':' + props.lang} {...props} />
}

function Practice({ lang, storageKey, onDone, label, kicker }: Props) {
  const [session, setSession] = useState(() =>
    resolveSessionCards(lang === 'en' ? getCachedEnglishCatalog() : spanishCatalog, lang, storageKey)
  )
  const [interacted, setInteracted] = useState(false)

  useEffect(() => {
    if (lang !== 'en') return
    let active = true
    loadEnglishCatalog().then(catalog => {
      if (active && !interacted) {
        setSession(resolveSessionCards(catalog, 'en', storageKey))
      }
    })
    return () => { active = false }
  }, [lang, storageKey, interacted])

  const { cards, queue, shown } = session
  const current = queue[0]
  const card = current !== undefined ? cards[current] : undefined
  const audioKey = card ? `card:${card.word}:${shown ? 'ex' : 'w'}` : undefined
  const audioState = useSpeechStatus(audioKey)

  useEffect(() => {
    if (!card) return
    speakText(shown ? card.example : card.word, lang, 0.96, audioKey)
    return stopSpeech
  }, [card?.word, card?.example, shown, lang, audioKey])

  useEffect(() => {
    const nextIdx = queue[1]
    if (nextIdx !== undefined && cards[nextIdx]?.imageUrl) {
      const pre = new Image()
      pre.src = cards[nextIdx].imageUrl!
    }
  }, [queue, cards])

  function update(nextQueue: number[], reveal = false) {
    setInteracted(true)
    const nextState = { cards, queue: nextQueue, shown: reveal }
    setSession(nextState)
    try {
      const payload: SavedSession = {
        version: queueVersion,
        words: cards.map(c => c.word),
        queue: nextQueue,
        shown: reveal,
      }
      localStorage.setItem(storageKey, JSON.stringify(payload))
    } catch { /* Continue in memory */ }
  }

  function rate(rating: Rating) {
    if (!card) return
    recordSrs(lang, card.word, rating)
    const [, ...rest] = queue
    if (rating === 'again') {
      const insertAt = Math.min(1, rest.length)
      const next = [...rest.slice(0, insertAt), current, ...rest.slice(insertAt)]
      update(next, false)
    } else if (rating === 'partial') {
      update([...rest, current], false)
    } else {
      update(rest, false)
    }
  }

  function finish() {
    try { localStorage.removeItem(storageKey) } catch { /* Continue in memory */ }
    onDone()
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

  return (
    <>
      <div className="slm-card">
        <div className="sl-cards-head">
          {kicker}
          <strong>{remembered} de {cards.length}</strong>
        </div>
        <div className="sl-cards-face" lang={lang}>
          {card.imageUrl ? (
            <img className="sl-cards-photo" src={card.imageUrl} alt="" />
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
                <span>Rever logo</span>
              </button>
              <button type="button" className="sl-rate-partial" onClick={() => rate('partial')}>
                <b>Parcial</b>
                <span>1 dia</span>
              </button>
              <button type="button" className="sl-rate-easy" onClick={() => rate('easy')}>
                <b>Lembro</b>
                <span>3 dias</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
