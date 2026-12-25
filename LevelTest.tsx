import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Headphones, Loader2, Sparkles, Volume2 } from 'lucide-react'
import './levelTest.css'
import { speakText, stopSpeech, useSpeechStatus } from './speech'
import { CEFR_VOCAB_START, type CefrLevel, type Lang } from './lessons'

export type { CefrLevel }

type Question = {
  level: CefrLevel
  weight: number
  kind: 'vocab' | 'audio' | 'grammar'
  prompt: string
  sentence: string
  options: string[]
  answer: number
}

const questionsByLang: Record<Lang, Question[]> = {
  en: [
    {
      level: 'A1',
      weight: 1,
      kind: 'vocab',
      prompt: 'O que significa “breakfast” nesta frase?',
      sentence: 'I ate eggs for breakfast.',
      options: ['café da manhã', 'almoço', 'jantar', 'sobremesa'],
      answer: 0,
    },
    {
      level: 'A1',
      weight: 1,
      kind: 'grammar',
      prompt: 'Escolha a forma correta para completar a frase:',
      sentence: 'She ___ to visit her grandmother this weekend.',
      options: ['want', 'wants', 'wanting', 'wanted to'],
      answer: 1,
    },
    {
      level: 'A2',
      weight: 2,
      kind: 'audio',
      prompt: 'Ouça a frase e escolha a tradução mais fiel:',
      sentence: 'We decided to take the train instead of driving.',
      options: [
        'Decidimos pegar o trem em vez de dirigir.',
        'Perdemos o trem e tivemos que dirigir.',
        'Preferimos dirigir até a estação de trem.',
        'O trem atrasou por causa do trânsito.',
      ],
      answer: 0,
    },
    {
      level: 'B1',
      weight: 3,
      kind: 'vocab',
      prompt: 'Qual opção substitui melhor “although” mantendo o sentido?',
      sentence: 'Although the weather was terrible, we enjoyed the trip.',
      options: ['Even though', 'Because', 'Unless', 'Therefore'],
      answer: 0,
    },
    {
      level: 'B1',
      weight: 3,
      kind: 'grammar',
      prompt: 'Complete com a estrutura mais natural em inglês:',
      sentence: 'If I ___ more time yesterday, I would have finished the report.',
      options: ['have', 'had', 'had had', 'would have'],
      answer: 2,
    },
    {
      level: 'B2',
      weight: 4,
      kind: 'audio',
      prompt: 'Ouça a frase e identifique a ideia principal:',
      sentence: 'Despite initial skepticism, the proposal eventually gained widespread support.',
      options: [
        'A proposta foi rejeitada logo no início.',
        'Apesar da desconfiança inicial, a proposta acabou ganhando amplo apoio.',
        'Todos concordaram imediatamente com a proposta.',
        'A proposta precisou ser cancelada por falta de apoio.',
      ],
      answer: 1,
    },
  ],
  es: [
    {
      level: 'A1',
      weight: 1,
      kind: 'vocab',
      prompt: 'O que significa “ventana” nesta frase?',
      sentence: '¿Puedo abrir la ventana?',
      options: ['janela', 'porta', 'mesa', 'escada'],
      answer: 0,
    },
    {
      level: 'A1',
      weight: 1,
      kind: 'grammar',
      prompt: 'Complete a frase corretamente em espanhol:',
      sentence: 'Nosotros ___ en la cafetería cerca del parque.',
      options: ['estoy', 'estamos', 'están', 'es'],
      answer: 1,
    },
    {
      level: 'A2',
      weight: 2,
      kind: 'audio',
      prompt: 'Ouça a frase e escolha a tradução correta:',
      sentence: 'Perdí el autobús esta mañana porque salí tarde.',
      options: [
        'Peguei o ônibus cedo hoje de manhã.',
        'Perdi o ônibus hoje de manhã porque saí tarde.',
        'O ônibus quebrou no caminho do trabalho.',
        'Esperei o ônibus a manhã inteira.',
      ],
      answer: 1,
    },
    {
      level: 'B1',
      weight: 3,
      kind: 'grammar',
      prompt: 'Escolha a forma correta do subjuntivo:',
      sentence: 'Espero que ___ buen tiempo durante el viaje.',
      options: ['hace', 'haga', 'hará', 'hacía'],
      answer: 1,
    },
    {
      level: 'B1',
      weight: 3,
      kind: 'vocab',
      prompt: 'O que significa “sin embargo” neste contexto?',
      sentence: 'Estudié poco; sin embargo, aprobé el examen.',
      options: ['por isso', 'no entanto', 'além disso', 'enquanto'],
      answer: 1,
    },
    {
      level: 'B2',
      weight: 4,
      kind: 'audio',
      prompt: 'Ouça a frase e escolha a interpretação correta:',
      sentence: 'A pesar de los obstáculos iniciales, lograron llevar a cabo el proyecto.',
      options: [
        'Desistiram do projeto por causa dos obstáculos.',
        'Apesar dos obstáculos iniciais, conseguiram concluir o projeto.',
        'O projeto não teve nenhum obstáculo.',
        'Adiaram o projeto para o próximo ano.',
      ],
      answer: 1,
    },
  ],
}

export const levelLabels: Record<CefrLevel, { short: string; desc: string; vocabStart: number; storiesBonus: number }> = {
  A1: { short: 'A1 · Iniciante', desc: 'Começando pelas palavras essenciais e frases do dia a dia.', vocabStart: CEFR_VOCAB_START.A1, storiesBonus: 0 },
  A2: { short: 'A2 · Básico', desc: 'Avançando para situações cotidianas e histórias curtas.', vocabStart: CEFR_VOCAB_START.A2, storiesBonus: 22 },
  B1: { short: 'B1 · Intermediário', desc: 'Foco em fluência, conectivos e conversas naturais com o Crux.', vocabStart: CEFR_VOCAB_START.B1, storiesBonus: 47 },
  B2: { short: 'B2 · Avançado', desc: 'Vocabulário rico, nuances e histórias de nível avançado.', vocabStart: CEFR_VOCAB_START.B2, storiesBonus: 72 },
}

export function scoreLevelTest(
  answers: (number | null)[],
  lang: Lang = 'en'
): { level: CefrLevel; score: number; maxScore: number } {
  const questions = questionsByLang[lang]
  const maxScore = questions.reduce((sum, q) => sum + q.weight, 0)
  const score = questions.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.answer ? q.weight : 0),
    0
  )
  const ratio = maxScore ? score / maxScore : 0
  let level: CefrLevel = 'A1'
  if (ratio >= 0.80) level = 'B2'
  else if (ratio >= 0.55) level = 'B1'
  else if (ratio >= 0.25) level = 'A2'
  return { level, score, maxScore }
}

type Props = {
  lang: Lang
  onExit: () => void
  onFinish: (level: CefrLevel) => void
}

export default function LevelTest({ lang, onExit, onFinish }: Props) {
  const questions = questionsByLang[lang]
  const [step, setStep] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [result, setResult] = useState<{ level: CefrLevel; score: number; maxScore: number } | null>(null)

  const q = questions[step]
  const audioKey = `level:${step}`
  const audioState = useSpeechStatus(audioKey)

  useEffect(() => stopSpeech, [])

  useEffect(() => {
    if (result || q.kind !== 'audio') return
    speakText(q.sentence, lang, 0.94, audioKey)
    return stopSpeech
  }, [step, result, q.kind, q.sentence, lang, audioKey])

  function handleNext() {
    if (picked === null) return
    stopSpeech()
    const nextAnswers = [...answers, picked]
    if (step + 1 < questions.length) {
      setAnswers(nextAnswers)
      setPicked(null)
      setStep(step + 1)
    } else {
      setAnswers(nextAnswers)
      setResult(scoreLevelTest(nextAnswers, lang))
    }
  }

  if (result) {
    const info = levelLabels[result.level]
    return (
      <section className="slm lt-root" aria-label="Resultado do identificador de nível">
        <div className="slm-top">
          <button type="button" onClick={onExit}><ArrowLeft />Voltar</button>
          <span>Identificador de nível · Concluído</span>
        </div>
        <div className="slm-shell">
          <div className="slm-card lt-result">
            <span className="lt-pill"><Sparkles size={15} /> Seu nível estimado</span>
            <h2>{info.short}</h2>
            <p>{info.desc}</p>
            <div className="lt-summary">
              <div><small>Pontuação</small><b>{result.score} de {result.maxScore} pts</b></div>
              <div><small>Trilha ajustada</small><b>Vocabulário + Histórias com o Crux</b></div>
            </div>
          </div>
          <div className="slm-card slm-action-card">
            <button type="button" className="slm-cta lt-full" onClick={() => onFinish(result.level)}>
              Aplicar nível {result.level} e começar <Check size={18} />
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="slm lt-root" aria-label="Identificador de nível">
      <div className="slm-top">
        <button type="button" onClick={() => { stopSpeech(); onExit() }}><ArrowLeft />Voltar</button>
        <span>Etapa {step + 1} de {questions.length} · Nível {q.level}</span>
      </div>
      <div className="slm-track" aria-hidden="true">
        {questions.map((_, i) => <i key={i} className={i <= step ? 'slm-active' : ''} />)}
      </div>

      <div className="slm-shell">
        <div className="slm-card lt-prompt-card">
          <div className="lt-head">
            <span className="slm-kicker">Identificador de nível · {q.level}</span>
            <strong>{step + 1} / {questions.length}</strong>
          </div>
          <h2>{q.prompt}</h2>
          {q.kind === 'audio' ? (
            <div className="lt-audio-prompt">
              <span className="lt-audio-badge"><Headphones size={15} aria-hidden="true" /> Compreensão auditiva</span>
              <button
                type="button"
                className="lt-audio-btn lt-audio-hero"
                aria-busy={audioState === 'loading'}
                data-audio-state={audioState}
                onClick={() => speakText(q.sentence, lang, 0.94, audioKey)}
              >
                {audioState === 'loading' ? <Loader2 size={20} className="sl-audio-spin" aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
                {audioState === 'loading' ? 'Carregando áudio…' : audioState === 'playing' ? 'Reproduzindo áudio…' : 'Ouvir frase novamente'}
              </button>
              <small>Ouça com atenção e escolha a melhor resposta abaixo.</small>
            </div>
          ) : (
            <>
              <blockquote lang={lang}>{q.sentence}</blockquote>
              <button
                type="button"
                className="lt-audio-btn"
                aria-busy={audioState === 'loading'}
                data-audio-state={audioState}
                onClick={() => speakText(q.sentence, lang, 0.94, audioKey)}
              >
                {audioState === 'loading' ? <Loader2 size={18} className="sl-audio-spin" aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                {audioState === 'loading' ? 'Carregando áudio…' : audioState === 'playing' ? 'Reproduzindo…' : 'Ouvir frase'}
              </button>
            </>
          )}
        </div>

        <div className="slm-card slm-action-card">
          <div className="lt-options" role="radiogroup" aria-label="Opções de resposta">
            {q.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={picked === idx}
                className={`lt-opt${picked === idx ? ' lt-picked' : ''}`}
                onClick={() => setPicked(idx)}
              >
                <span className="lt-radio" aria-hidden="true" />
                <span>{opt}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="slm-cta lt-full"
            disabled={picked === null}
            onClick={handleNext}
          >
            {step + 1 < questions.length ? 'Próxima etapa' : 'Ver meu nível'} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
