import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, Loader2, LockKeyhole, MessageCircle, RefreshCw, Volume2 } from 'lucide-react'
import './stories.css'
import { speakText, stopSpeech, useSpeechStatus } from './speech'

export type ChoiceOption = {
  label: string
  reply: string
  replyPt: string
  wrongHintPt?: string
  correct: boolean
}

export type StoryStep =
  | { type: 'msg'; from: 'mico'; text: string; pt: string; focus?: string }
  | { type: 'choice'; prompt: string; options: ChoiceOption[] }

export type Story = {
  id: number
  level: 'A1' | 'A2' | 'B1' | 'B2'
  title: string
  words: string[]
  steps: StoryStep[]
}

type ChatBubble = {
  id: string
  from: 'mico' | 'user'
  text: string
  pt: string
  time: string
  feedback?: 'ok' | 'fix'
}

const STORAGE_KEY = 'still:stories-done-v1'
let cachedStories: Story[] | null = null

export function readCompletedStories(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((n): n is number => Number.isInteger(n)) : []
  } catch {
    return []
  }
}

function saveCompletedStory(id: number): number[] {
  const prev = readCompletedStories()
  if (prev.includes(id)) return prev
  const next = [...prev, id]
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('still:progress-changed'))
  }
  return next
}

function normalizeLevelBonus(levelBonus: number): number {
  if (levelBonus <= 0) return 0
  // Map legacy 100-story bonuses (22 / 47 / 72) cleanly to 24-story tiers (6 / 12 / 18)
  if (levelBonus >= 70) return 18
  if (levelBonus >= 45) return 12
  if (levelBonus >= 20) return 6
  return levelBonus
}

export function computeUnlockedStoryCount({
  totalStories,
  levelBonus = 0,
  doneCount,
  missionsCompleted,
}: {
  totalStories: number
  levelBonus?: number
  doneCount: number
  missionsCompleted: number
}): number {
  if (totalStories <= 0) return 0
  const scaledBonus = normalizeLevelBonus(levelBonus)
  return Math.min(totalStories, 3 + scaledBonus + Math.max(0, doneCount) + Math.max(0, missionsCompleted))
}

export function getClosingMessage(mistakes: number): { text: string; pt: string } {
  if (mistakes <= 0) {
    return {
      text: 'Perfect run — you nailed every reply!',
      pt: 'Mandou muito bem — você acertou todas as respostas de primeira!',
    }
  }
  return {
    text: 'Great practice! You finished the conversation and learned along the way.',
    pt: 'Ótima prática! Você concluiu a conversa e aprendeu no caminho.',
  }
}

export function getWrongChoiceFeedback(opt: ChoiceOption): string {
  const hint = opt.wrongHintPt?.trim()
  if (hint) return hint
  const pt = opt.replyPt?.trim()
  if (pt) return `Essa resposta significa “${pt}” e não encaixa aqui. Tente outra opção.`
  return 'Quase! Tente outra resposta que combine melhor com o contexto.'
}

function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

type Props = {
  missionsCompleted: number
  levelBonus?: number
  onStoryComplete: (storyId: number, title: string) => void
  onFocusChange?: (inChat: boolean) => void
}

export default function Stories({ missionsCompleted, levelBonus = 0, onStoryComplete, onFocusChange }: Props) {
  const [stories, setStories] = useState<Story[]>(cachedStories ?? [])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(cachedStories ? 'ready' : 'loading')
  const [doneIds, setDoneIds] = useState<number[]>(readCompletedStories)
  const [filter, setFilter] = useState<'ALL' | 'A1' | 'A2' | 'B1' | 'B2'>('ALL')
  const [active, setActive] = useState<Story | null>(null)

  useEffect(() => {
    onFocusChange?.(Boolean(active))
    return () => onFocusChange?.(false)
  }, [active, onFocusChange])

  const loadStories = useCallback(() => {
    if (cachedStories) {
      setStories(cachedStories)
      setLoadState('ready')
      return () => {}
    }
    let mounted = true
    setLoadState('loading')
    fetch('/stories-100.json')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data: { stories?: Story[] } | null) => {
        if (!mounted) return
        if (Array.isArray(data?.stories) && data.stories.length > 0) {
          cachedStories = data.stories
          setStories(data.stories)
          setLoadState('ready')
        } else {
          setLoadState('error')
        }
      })
      .catch(() => {
        if (mounted) setLoadState('error')
      })
    return () => { mounted = false }
  }, [])

  useEffect(() => loadStories(), [loadStories])

  const unlockedCount = computeUnlockedStoryCount({
    totalStories: stories.length,
    levelBonus,
    doneCount: doneIds.length,
    missionsCompleted,
  })

  if (active) {
    return (
      <StoryChat
        story={active}
        onBack={() => {
          stopSpeech()
          setActive(null)
        }}
        onDone={() => {
          const updated = saveCompletedStory(active.id)
          setDoneIds(updated)
          onStoryComplete(active.id, active.title)
          stopSpeech()
          setActive(null)
        }}
      />
    )
  }

  const visible = filter === 'ALL' ? stories : stories.filter(s => s.level === filter)

  return (
    <section className="st-root">
      <div className="st-header">
        <div>
          <h1>Histórias</h1>
          <p>Converse em inglês com o Crux e desbloqueie até {stories.length || 24} histórias progressivas.</p>
        </div>
        <span className="st-counter">{doneIds.length} de {stories.length}</span>
      </div>

      <div className="st-filters" role="group" aria-label="Filtrar por nível">
        {(['ALL', 'A1', 'A2', 'B1', 'B2'] as const).map(lvl => (
          <button
            key={lvl}
            type="button"
            aria-pressed={filter === lvl}
            onClick={() => setFilter(lvl)}
          >
            {lvl === 'ALL' ? `Todos (${stories.length})` : lvl}
          </button>
        ))}
      </div>

      {loadState === 'loading' ? (
        <div className="st-grid" aria-busy="true" aria-label="Carregando histórias">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="st-card st-skeleton" aria-hidden="true">
              <span className="st-skel-line st-skel-sm" />
              <span className="st-skel-line st-skel-lg" />
              <span className="st-skel-line st-skel-md" />
            </div>
          ))}
        </div>
      ) : loadState === 'error' ? (
        <div className="st-status-panel" role="alert">
          <b>Não foi possível carregar as Histórias do Crux.</b>
          <p>Confira sua conexão e tente novamente.</p>
          <button type="button" className="st-retry" onClick={loadStories}>
            <RefreshCw size={16} aria-hidden="true" /> Tentar novamente
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="st-status-panel">
          <b>Nenhuma história encontrada neste nível.</b>
          <p>Tente selecionar outro filtro para continuar praticando com o Crux.</p>
          <button type="button" className="st-retry" onClick={() => setFilter('ALL')}>
            Ver todas as histórias
          </button>
        </div>
      ) : (
        <div className="st-grid">
          {visible.map(story => {
            const isDone = doneIds.includes(story.id)
            const isUnlocked = story.id <= unlockedCount || isDone
            return (
              <button
                key={story.id}
                type="button"
                className={`st-card ${isDone ? 'st-done' : isUnlocked ? 'st-open' : 'st-locked'}`}
                disabled={!isUnlocked}
                onClick={() => setActive(story)}
              >
                <div className="st-card-top">
                  <span className="st-lvl">{story.level} · #{story.id}</span>
                  <span className="st-state">
                    {isDone ? <Check size={15} /> : isUnlocked ? <MessageCircle size={15} /> : <LockKeyhole size={15} />}
                  </span>
                </div>
                <b>{story.title}</b>
                <small>{story.words.join(' · ')}</small>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

function StoryChat({ story, onBack, onDone }: { story: Story; onBack: () => void; onDone: () => void }) {
  const [stepIdx, setStepIdx] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [bubbles, setBubbles] = useState<ChatBubble[]>(() => {
    const first = story.steps[0]
    if (first?.type === 'msg') {
      return [{ id: 's-0', from: 'mico', text: first.text, pt: first.pt, time: nowTime() }]
    }
    return []
  })
  const [revealedPt, setRevealedPt] = useState<Record<string, boolean>>({})
  const [wrongMsg, setWrongMsg] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const first = story.steps[0]
    if (first?.type === 'msg') speakText(first.text, 'en', 0.96, `story:${story.id}:s-0`)
    return stopSpeech
  }, [story])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [bubbles.length, stepIdx])

  const nextStep = story.steps[stepIdx + 1]
  const finished = stepIdx >= story.steps.length - 1 && !nextStep

  function pushNextMessage() {
    setWrongMsg('')
    const targetIdx = stepIdx + 1
    const s = story.steps[targetIdx]
    if (!s) return
    if (s.type === 'msg') {
      const bubbleId = `s-${targetIdx}`
      const isLast = targetIdx >= story.steps.length - 1
      const appended: ChatBubble[] = [
        { id: bubbleId, from: 'mico', text: s.text, pt: s.pt, time: nowTime() },
      ]
      if (isLast) {
        const closing = getClosingMessage(mistakes)
        appended.push({ id: `closing-${targetIdx}`, from: 'mico', text: closing.text, pt: closing.pt, time: nowTime() })
      }
      setBubbles(prev => [...prev, ...appended])
      speakText(s.text, 'en', 0.96, `story:${story.id}:${bubbleId}`)
      setStepIdx(targetIdx)
    } else {
      setStepIdx(targetIdx)
    }
  }

  function pickOption(opt: ChoiceOption) {
    if (!opt.correct) {
      setMistakes(prev => prev + 1)
      setWrongMsg(getWrongChoiceFeedback(opt))
      return
    }
    setWrongMsg('')
    const userBubble: ChatBubble = {
      id: `u-${stepIdx}-${Date.now()}`,
      from: 'user',
      text: opt.reply,
      pt: opt.replyPt,
      time: nowTime(),
      feedback: 'ok',
    }
    // Speak the learner's English reply cleanly without colliding with Crux's next bubble audio
    speakText(opt.reply, 'en', 0.96, `story:${story.id}:${userBubble.id}`)

    const afterIdx = stepIdx + 1
    const afterStep = story.steps[afterIdx]
    const nextBubbles: ChatBubble[] = [userBubble]

    if (afterStep?.type === 'msg') {
      nextBubbles.push({
        id: `s-${afterIdx}`,
        from: 'mico',
        text: afterStep.text,
        pt: afterStep.pt,
        time: nowTime(),
      })
      if (afterIdx >= story.steps.length - 1) {
        const closing = getClosingMessage(mistakes)
        nextBubbles.push({
          id: `closing-${afterIdx}`,
          from: 'mico',
          text: closing.text,
          pt: closing.pt,
          time: nowTime(),
        })
      }
    } else if (!afterStep) {
      const closing = getClosingMessage(mistakes)
      nextBubbles.push({
        id: `closing-${afterIdx}`,
        from: 'mico',
        text: closing.text,
        pt: closing.pt,
        time: nowTime(),
      })
    }

    setBubbles(prev => [...prev, ...nextBubbles])
    setStepIdx(afterStep ? afterIdx : story.steps.length - 1)
  }

  const currentStep = story.steps[stepIdx]
  const waitingChoice = currentStep?.type === 'choice'

  return (
    <section className="st-chat" aria-label={`História ${story.title}`}>
      <div className="st-chat-bar">
        <button type="button" className="st-back" onClick={onBack} aria-label="Voltar para Histórias">
          <ArrowLeft size={20} />
        </button>
        <img src="/crux.png" alt="" className="st-avatar" width="38" height="38" />
        <div className="st-contact">
          <b>Crux</b>
          <small>online · {story.level} · #{story.id} {story.title}</small>
        </div>
      </div>

      <div className="st-messages" role="log" aria-live="polite">
        <span className="st-day-pill">Toque em uma mensagem para ver a tradução</span>
        {bubbles.map(b => {
          const openPt = Boolean(revealedPt[b.id])
          const ptId = `st-pt-${b.id}`
          return (
            <div key={b.id} className={`st-bubble st-from-${b.from}`}>
              <button
                type="button"
                className="st-bubble-body"
                aria-expanded={openPt}
                aria-controls={openPt ? ptId : undefined}
                aria-label={`${b.text}. ${openPt ? 'Ocultar tradução' : 'Mostrar tradução em português'}`}
                onClick={() => setRevealedPt(prev => ({ ...prev, [b.id]: !prev[b.id] }))}
              >
                <span className="st-text" lang="en">{b.text}</span>
                {openPt && <span id={ptId} className="st-pt">{b.pt}</span>}
                <span className="st-meta">
                  <span>{b.time}</span>
                  {b.from === 'user' && <CheckCheck size={14} />}
                </span>
              </button>
              <StoryAudioButton
                audioKey={`story:${story.id}:${b.id}`}
                text={b.text}
              />
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      <div className="st-composer">
        {waitingChoice && currentStep.type === 'choice' ? (
          <div className="st-choice-box">
            <p className="st-choice-prompt">{currentStep.prompt}</p>
            {wrongMsg && <small className="st-wrong" role="alert">{wrongMsg}</small>}
            <div className="st-options">
              {currentStep.options.map(opt => (
                <button key={opt.label} type="button" className="st-opt" onClick={() => pickOption(opt)}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ) : finished ? (
          <button type="button" className="st-primary" onClick={onDone}>
            Concluir história e desbloquear próxima
          </button>
        ) : (
          <button type="button" className="st-primary" onClick={pushNextMessage}>
            Continuar conversa
          </button>
        )}
      </div>
    </section>
  )
}

function StoryAudioButton({ audioKey, text }: { audioKey: string; text: string }) {
  const audioState = useSpeechStatus(audioKey)
  return (
    <button
      type="button"
      className="st-say"
      aria-label="Ouvir mensagem"
      aria-busy={audioState === 'loading'}
      data-audio-state={audioState}
      onClick={() => speakText(text, 'en', 0.96, audioKey)}
    >
      {audioState === 'loading' ? (
        <Loader2 size={17} className="sl-audio-spin" aria-hidden="true" />
      ) : (
        <Volume2 size={17} aria-hidden="true" />
      )}
    </button>
  )
}
