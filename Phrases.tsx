import {useEffect, useRef, useState, type ReactNode} from 'react'
import {ArrowRight, Undo2} from 'lucide-react'
import './phrases.css'
import {
  buildPhraseSession,
  getCachedEnglishCatalog,
  loadEnglishCatalog,
  spanishCatalog,
  type Lang,
  type PhraseExercise,
} from './lessons'
import {speakText, stopSpeech} from './speech'

type Props = {lang:Lang, storageKey:string, onDone:()=>void, label:string, kicker?:ReactNode, sessionSize?:number}
type Draft = {
  queue:number[]
  words:string[]
  checked:boolean
  mistakes:number
  missed:number[]
}

function initialDraft(count:number):Draft {
  return {
    queue: Array.from({length: count}, (_, i) => i),
    words: [],
    checked: false,
    mistakes: 0,
    missed: [],
  }
}

function readOffset(lang:Lang) {
  try { return Math.max(0, Number(localStorage.getItem(`still:phrase-lesson:${lang}`) || '0') || 0) } catch { return 0 }
}

function restore(storageKey:string, lang:Lang, tasks:PhraseExercise[]):Draft {
  try {
    const d = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (d?.lang===lang && Array.isArray(d.queue) && d.queue.length > 0
      && d.queue.every((n:number)=>Number.isInteger(n) && n >= 0 && n < tasks.length)) {
      const task = tasks[d.queue[0]]
      if (task && Array.isArray(d.words)
        && d.words.length<=task.answer.length && new Set(d.words).size===d.words.length
        && d.words.every((w:string)=>task.bank.includes(w))) {
        const missed = Array.isArray(d.missed)
          ? d.missed.filter((n:number)=>Number.isInteger(n) && n >= 0 && n < tasks.length)
          : []
        const mistakes = Number.isInteger(d.mistakes) && d.mistakes >= 0 ? d.mistakes : 0
        return {
          queue: d.queue,
          words: d.words,
          checked: d.checked===true && d.words.length===task.answer.length,
          mistakes,
          missed,
        }
      }
    }
  } catch { /* Start fresh if the draft is unavailable. */ }
  return initialDraft(tasks.length)
}

export default function Phrases(props:Props) {
  const offset = readOffset(props.lang)
  const size = props.sessionSize ?? 5
  const [tasks, setTasks] = useState<PhraseExercise[]>(() =>
    buildPhraseSession(props.lang === 'en' ? getCachedEnglishCatalog() : spanishCatalog, props.lang, offset, size)
  )
  const [interacted, setInteracted] = useState(false)

  useEffect(() => {
    if (props.lang !== 'en') return
    let active = true
    loadEnglishCatalog().then(catalog => {
      if (active && !interacted) {
        setTasks(buildPhraseSession(catalog, 'en', offset, size))
      }
    })
    return () => { active = false }
  }, [props.lang, offset, size, interacted])

  return <Practice key={props.lang+props.storageKey+':'+size} {...props} tasks={tasks} offset={offset} onInteract={()=>setInteracted(true)}/>
}

function Practice({lang, storageKey, onDone, label, kicker, tasks, offset, onInteract}:Props & {tasks:PhraseExercise[], offset:number, onInteract:()=>void}) {
  const [draft,setDraft] = useState<Draft>(()=>restore(storageKey, lang, tasks))
  const [saveError,setSaveError] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const {queue, words, checked, mistakes, missed} = draft
  const current = queue[0] ?? 0
  const rest = queue.slice(1)
  const safeIdx = Math.min(current, tasks.length - 1)
  const {pt,answer,parts,bank,note,ending} = tasks[safeIdx]
  const punct = ending ?? '.'
  const full = words.length===answer.length
  const mistake = answer.findIndex((word,i)=>words[i]!==word)
  const passed = checked && mistake===-1
  const isRetry = missed.includes(safeIdx)
  const doneCount = Math.max(0, tasks.length - queue.length)
  const target = lang==='en' ? 'inglês' : 'espanhol'

  useEffect(() => stopSpeech, [])

  function save(d:Draft) {
    onInteract()
    setDraft(d)
    try {
      localStorage.setItem(storageKey, JSON.stringify({...d,lang}))
      setSaveError(false)
    } catch {setSaveError(true)}
  }

  function edit(next:string[]) {
    save({...draft, words: next, checked: false})
  }

  function speakCorrectSentence() {
    const sentence = (parts
      ? [parts[0], ...answer.map((w,i)=>[w, parts[i+1]].filter(Boolean).join(' '))].filter(Boolean).join(' ')
      : answer.join(' ')) + punct
    speakText(sentence, lang)
  }

  function advance() {
    if (!checked) {
      if (!full) return
      const isRight = answer.every((w,i)=>words[i]===w)
      const nextMissed = isRight || missed.includes(safeIdx) ? missed : [...missed, safeIdx]
      save({
        ...draft,
        checked: true,
        mistakes: isRight ? mistakes : mistakes + 1,
        missed: nextMissed,
      })
      speakCorrectSentence()
      return
    }

    if (passed) {
      if (rest.length > 0) {
        save({...draft, queue: rest, words: [], checked: false})
        requestAnimationFrame(()=>title.current?.focus())
      } else {
        try {
          localStorage.removeItem(storageKey)
          localStorage.setItem(`still:phrase-lesson:${lang}`, String(offset + 1))
        } catch { /* Storage unavailable */ }
        onDone()
      }
      return
    }

    // Wrong answer: keep flowing and repeat this phrase at the end of the session (no lives!)
    save({
      ...draft,
      queue: [...rest, safeIdx],
      words: [],
      checked: false,
    })
    requestAnimationFrame(()=>title.current?.focus())
  }

  const ctaLabel = !checked
    ? 'Verificar'
    : passed
      ? (rest.length === 0 ? label : 'Próxima frase')
      : (rest.length === 0 ? 'Tentar novamente' : 'Continuar')

  return <>
    <div className="slm-card slp">
      <div className="slp-head">
        {kicker}
        <div className="slp-meta">
          {mistakes > 0 && <span className="slp-mistakes" aria-live="polite">Erros: {mistakes}</span>}
          <strong>Frase {Math.min(doneCount + 1, tasks.length)} de {tasks.length}</strong>
        </div>
      </div>
      {isRetry && <span className="slp-retry-badge">Revisão de erro</span>}
      <h2 tabIndex={-1} ref={title}>{pt}</h2>
      <p>{parts ? 'Complete a lacuna' : 'Monte a frase'} em {target}.</p>
      <div className="slp-line" aria-live="polite">
        {answer.map((_,i)=>{
          const isLast = i===answer.length-1
          const trailing = isLast ? parts?.[i+1] : undefined
          const token = words[i] ? <button type="button" key={words[i]} disabled={checked}
            aria-label={'Remover '+words[i]} aria-invalid={checked && i===mistake}
            onClick={()=>edit(words.filter((_,j)=>j!==i))}><span lang={lang}>{words[i]}</span></button>
            : <span className="slp-gap" role="img" aria-label={'Espaço '+(i+1)}/>
          return <span key={i} className="slp-unit">
            {parts?.[i] && <span lang={lang}>{parts[i]}</span>}
            {isLast && !trailing ? <span style={{display:'inline-flex',alignItems:'baseline',gap:2}}>{token}{punct}</span> : token}
            {trailing && <span lang={lang}>{trailing}{punct}</span>}
          </span>
        })}
      </div>
    </div>

    <div className="slm-card slm-action-card slp">
      {!checked && <div className="slp-bank" role="group" aria-label="Palavras disponíveis">
        {bank.map(w=><button type="button" key={w} lang={lang} disabled={full || words.includes(w)}
          data-used={words.includes(w)} onClick={()=>{speakText(w, lang); edit([...words,w])}}>{w}</button>)}
      </div>}
      <div role="status">
        {checked && <div className="slm-feedback">
          <strong>{passed ? 'Isso mesmo!' : 'Não foi dessa vez'}</strong>
          {!passed && (
            <div className="slp-answer-reveal">
              Resposta correta: <b lang={lang}>{answer.join(' ')}</b>
            </div>
          )}
          <div>{note}</div>
          {!passed && <small>Vamos repetir essa frase no final para fixar.</small>}
        </div>}
      </div>
      <div className="slm-actions">
        {!checked && <button type="button" className="slp-undo" disabled={!words.length} onClick={()=>edit(words.slice(0,-1))}><Undo2 aria-hidden/>Desfazer</button>}
        <button type="button" className="slm-cta" disabled={!checked && !full} onClick={advance}>
          {ctaLabel}<ArrowRight aria-hidden/>
        </button>
      </div>
      {saveError && <small role="alert">Não foi possível salvar a frase neste navegador.</small>}
    </div>
  </>
}
