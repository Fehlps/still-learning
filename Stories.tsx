import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, Loader2, LockKeyhole, MessageCircle, Volume2 } from 'lucide-react'
import './stories.css'
import { speakText, stopSpeech, useSpeechStatus } from './speech'

type ChoiceOption = {
  label: string
  reply: string
  replyPt: string
  correct: boolean
}

type StoryStep =
  | { type: 'msg'; from: 'mico'; text: string; pt: string; focus?: string }
  | { type: 'choice'; prompt: string; options: ChoiceOption[] }

type Story = {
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

const fallbackStories: Story[] = [
  {
    id: 1,
    level: 'A1',
    title: 'The Amalfi Coast',
    words: ['agree', 'boat', 'duck', 'travel'],
    steps: [
      { type: 'msg', from: 'mico', text: 'Hey! Ready for a quick chat today?', pt: 'Oi! Pronto para uma conversa rápida hoje?' },
      { type: 'msg', from: 'mico', text: 'The students agree they have too much homework.', pt: 'Os alunos concordam que têm muita lição de casa.', focus: 'agree' },
      {
        type: 'choice',
        prompt: 'O que “agree” significa nessa mensagem do Crux?',
        options: [
          { label: 'concordar', reply: 'Got it! “agree” means concordar.', replyPt: 'Entendi! “agree” significa concordar.', correct: true },
          { label: 'chegar', reply: 'Actually, “agree” means concordar.', replyPt: 'Na verdade, “agree” significa concordar.', correct: false },
          { label: 'barco', reply: 'Actually, “agree” means concordar.', replyPt: 'Na verdade, “agree” significa concordar.', correct: false },
        ],
      },
      { type: 'msg', from: 'mico', text: 'There is a small boat on the lake.', pt: 'Há um pequeno barco no lago.', focus: 'boat' },
      { type: 'msg', from: 'mico', text: 'Nice! You got every word right today.', pt: 'Mandou bem! Você acertou tudo hoje.' },
    ],
  },
]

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
  return next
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
  const [stories, setStories] = useState<Story[]>(cachedStories ?? fallbackStories)
  const [doneIds, setDoneIds] = useState<number[]>(readCompletedStories)
  const [filter, setFilter] = useState<'ALL' | 'A1' | 'A2' | 'B1' | 'B2'>('ALL')
  const [active, setActive] = useState<Story | null>(null)

  useEffect(() => {
    onFocusChange?.(Boolean(active))
    return () => onFocusChange?.(false)
  }, [active, onFocusChange])

  useEffect(() => {
    if (cachedStories) return
    let mounted = true
    fetch('/stories-100.json')
      .then(r => (r.ok ? r.json() : null))
      .then((data: { stories?: Story[] } | null) => {
        if (data?.stories?.length) {
          cachedStories = data.stories
          if (mounted) setStories(data.stories)
        }
      })
      .catch(() => { /* Keep fallback story */ })
    return () => { mounted = false }
  }, [])

  // Unlock progression: 3 starter stories + level placement bonus + 1 per completed story + 1 per completed daily mission
  const unlockedCount = Math.min(stories.length, 3 + levelBonus + doneIds.length + missionsCompleted)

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
          <p>Converse em inglês com o Crux e desbloqueie até 100 histórias progressivas.</p>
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
            {lvl === 'ALL' ? 'Todos (100)' : lvl}
          </button>
        ))}
      </div>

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
    </section>
  )
}

function StoryChat({ story, onBack, onDone }: { story: Story; onBack: () => void; onDone: () => void }) {
  const [stepIdx, setStepIdx] = useState(0)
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
      setBubbles(prev => [...prev, { id: bubbleId, from: 'mico', text: s.text, pt: s.pt, time: nowTime() }])
      speakText(s.text, 'en', 0.96, `story:${story.id}:${bubbleId}`)
      setStepIdx(targetIdx)
    } else {
      setStepIdx(targetIdx)
    }
  }

  function pickOption(opt: ChoiceOption) {
    if (!opt.correct) {
      setWrongMsg('Quase! Tente outra resposta para continuar a conversa.')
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
    speakText(opt.reply, 'en', 0.96, `story:${story.id}:${userBubble.id}`)
    const afterIdx = stepIdx + 1
    const afterStep = story.steps[afterIdx]
    if (afterStep?.type === 'msg') {
      setBubbles(prev => [
        ...prev,
        userBubble,
        { id: `s-${afterIdx}`, from: 'mico', text: afterStep.text, pt: afterStep.pt, time: nowTime() },
      ])
      setStepIdx(afterIdx)
    } else {
      setBubbles(prev => [...prev, userBubble])
      setStepIdx(afterIdx)
    }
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
        {bubbles.map(b => (
          <div key={b.id} className={`st-bubble st-from-${b.from}`}>
            <button
              type="button"
              className="st-bubble-body"
              onClick={() => setRevealedPt(prev => ({ ...prev, [b.id]: !prev[b.id] }))}
            >
              <span className="st-text" lang="en">{b.text}</span>
              {revealedPt[b.id] && <span className="st-pt">{b.pt}</span>}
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
        ))}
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
        <Loader2 size={15} className="sl-audio-spin" aria-hidden="true" />
      ) : (
        <Volume2 size={15} aria-hidden="true" />
      )}
    </button>
  )
}
