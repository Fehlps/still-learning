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
type Draft = {index:number, words:string[], checked:boolean}
const start:Draft = {index:0, words:[], checked:false}

function readOffset(lang:Lang) {
  try { return Math.max(0, Number(localStorage.getItem(`still:phrase-lesson:${lang}`) || '0') || 0) } catch { return 0 }
}

function restore(storageKey:string, lang:Lang, tasks:PhraseExercise[]):Draft {
  try {
    const d = JSON.parse(localStorage.getItem(storageKey) || 'null')
    const task = tasks[d?.index]
    if (d?.lang===lang && Number.isInteger(d.index) && task && Array.isArray(d.words)
      && d.words.length<=task.answer.length && new Set(d.words).size===d.words.length
      && d.words.every((w:string)=>task.bank.includes(w))) {
      return {...d, checked:d.checked===true && d.words.length===task.answer.length}
    }
  } catch { /* Start fresh if the draft is unavailable. */ }
  return start
}

export default function Phrases(props:Props) {
  const offset = readOffset(props.lang)
  const size = props.sessionSize ?? 3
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
  const [{index,words,checked},setDraft] = useState(()=>restore(storageKey, lang, tasks))
  const [saveError,setSaveError] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const safeIdx = Math.min(index, tasks.length - 1)
  const {pt,answer,parts,bank,note,ending,hint} = tasks[safeIdx]
  const punct = ending ?? '.'
  const full = words.length===answer.length
  const mistake = answer.findIndex((word,i)=>words[i]!==word)
  const passed = checked && mistake===-1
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
    save({index:safeIdx,words:next,checked:false})
  }
  function advance() {
    if (!passed) {
      if (full) {
        save({index:safeIdx,words,checked:true})
        if (answer.every((w,i)=>words[i]===w)) {
          const sentence = (parts
            ? [parts[0], ...answer.map((w,i)=>[w, parts[i+1]].filter(Boolean).join(' '))].filter(Boolean).join(' ')
            : answer.join(' ')) + punct
          speakText(sentence, lang)
        }
      }
    } else if (safeIdx+1<tasks.length) {
      save({...start,index:safeIdx+1})
      requestAnimationFrame(()=>title.current?.focus())
    } else {
      try {
        localStorage.removeItem(storageKey)
        localStorage.setItem(`still:phrase-lesson:${lang}`, String(offset + 1))
      } catch { /* Storage unavailable */ }
      onDone()
    }
  }

  return <>
    <div className="slm-card slp">
      <div className="slp-head">
        {kicker}
        <strong>Frase {safeIdx+1} de {tasks.length}</strong>
      </div>
      <h2 tabIndex={-1} ref={title}>{pt}</h2>
      <p>{parts ? 'Complete a lacuna' : 'Monte a frase'} em {target}.</p>
      <div className="slp-line" aria-live="polite">
        {answer.map((_,i)=>{
          const isLast = i===answer.length-1
          const trailing = isLast ? parts?.[i+1] : undefined
          const token = words[i] ? <button type="button" key={words[i]} disabled={passed}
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
      {!passed && <div className="slp-bank" role="group" aria-label="Palavras disponíveis">
        {bank.map(w=><button type="button" key={w} lang={lang} disabled={full || words.includes(w)}
          data-used={words.includes(w)} onClick={()=>{speakText(w, lang); edit([...words,w])}}>{w}</button>)}
      </div>}
      <div role="status">
        {checked && <div className="slm-feedback">
          <strong>{passed ? 'Isso mesmo!' : 'Revise a '+(mistake+1)+'ª '+(parts ? 'lacuna' : 'palavra')+'.'}</strong>
          <div>{passed ? note : (hint ?? 'Releia a tradução em português e tente outra opção.')}</div>
          {!passed && <button type="button" onClick={()=>edit(words.slice(0,mistake))}>Refazer a partir daqui</button>}
        </div>}
      </div>
      <div className="slm-actions">
        {!passed && <button type="button" className="slp-undo" disabled={!words.length} onClick={()=>edit(words.slice(0,-1))}><Undo2 aria-hidden/>Desfazer</button>}
        <button type="button" className="slm-cta" disabled={!full || (checked && !passed)} onClick={advance}>
          {passed ? safeIdx+1===tasks.length ? label : 'Próxima frase' : 'Verificar'}<ArrowRight aria-hidden/>
        </button>
      </div>
      {saveError && <small role="alert">Não foi possível salvar a frase neste navegador.</small>}
    </div>
  </>
}
