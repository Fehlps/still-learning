import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react'
import {ArrowRight, Check, Loader2, Mic, RotateCcw, Square, Volume2} from 'lucide-react'
import './speaking.css'
import {
  buildSpeakingSession,
  getCachedEnglishCatalog,
  loadEnglishCatalog,
  spanishCatalog,
  type Lang,
} from './lessons'
import {speakText, stopSpeech, useSpeechStatus} from './speech'

type Props = {lang:Lang, storageKey:string, onDone:()=>void, label:string, kicker?:ReactNode}

type Recognition = {
  lang:string
  continuous?:boolean
  interimResults?:boolean
  onresult:(e:{results:ArrayLike<[{transcript:string}]>})=>void
  onerror:(e:{error:string})=>void
  onend:()=>void
  start:()=>void
  stop:()=>void
  abort:()=>void
}
type Engine = new () => Recognition
const browser = window as Window & {
  SpeechRecognition?:Engine
  webkitSpeechRecognition?:Engine
  webkitAudioContext?:typeof AudioContext
}
const waveBars = Array.from({length:16},(_,i)=>i)

function words(text:string) {
  return text.normalize('NFC').toLowerCase().match(/\p{L}+|\d+/gu) ?? []
}

function phoneticKey(word:string) {
  return word.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/ph/g,'f').replace(/ck/g,'k').replace(/c(?=[eiy])/g,'s').replace(/c/g,'k')
    .replace(/qu/g,'k').replace(/gh/g,'').replace(/(.)\1+/g,'$1')
}

function pronunciationReport(target:string, transcript:string) {
  const a = words(target), b = words(transcript)
  const exact = (i:number,j:number) => a[i].replace('café','cafe') === b[j].replace('café','cafe')
  const cost = Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j))
  for(let i=1;i<=a.length;i++) {
    for(let j=1;j<=b.length;j++) {
      cost[i][j] = exact(i-1,j-1) ? cost[i-1][j-1] : 1+Math.min(cost[i-1][j],cost[i][j-1],cost[i-1][j-1])
    }
  }
  const feedback:string[] = []
  let matched = 0
  let i=a.length, j=b.length
  while(i || j) {
    if(i && j && exact(i-1,j-1)) { matched++; i--; j-- }
    else if(i && j && cost[i][j]===cost[i-1][j-1]+1) {
      const expected = a[--i], heard = b[--j]
      if(phoneticKey(expected) === phoneticKey(heard)) {
        matched += 0.85
        feedback.unshift('Pronúncia próxima em “'+expected+'” (ouvido como “'+heard+'”).')
      } else {
        feedback.unshift('Ajuste a pronúncia de “'+expected+'” (soou como “'+heard+'”).')
      }
    } else if(i && cost[i][j]===cost[i-1][j]+1) {
      feedback.unshift('Palavra não identificada: “'+a[--i]+'”.')
    } else {
      feedback.unshift('Som extra detectado: “'+b[--j]+'”.')
    }
  }
  const score = a.length ? Math.round((matched / a.length) * 100) : 0
  return {score, feedback}
}

function readOffset(lang:Lang) {
  try { return Math.max(0, Number(localStorage.getItem(`still:speak-lesson:${lang}`) || '0') || 0) } catch { return 0 }
}

export default function Speaking(props:Props) {
  const offset = readOffset(props.lang)
  const [prompts, setPrompts] = useState(() =>
    buildSpeakingSession(props.lang === 'en' ? getCachedEnglishCatalog() : spanishCatalog, props.lang, offset)
  )
  const [interacted, setInteracted] = useState(false)

  useEffect(() => {
    if (props.lang !== 'en') return
    let active = true
    loadEnglishCatalog().then(catalog => {
      if (active && !interacted) {
        setPrompts(buildSpeakingSession(catalog, 'en', offset))
      }
    })
    return () => { active = false }
  }, [props.lang, offset, interacted])

  return <Practice key={props.lang+props.storageKey} {...props} prompts={prompts} offset={offset} onInteract={()=>setInteracted(true)}/>
}

function Practice({lang,storageKey,onDone,label,kicker,prompts,offset,onInteract}:Props & {prompts:{title:string,target:string}[], offset:number, onInteract:()=>void}) {
  const key = storageKey+':phrase'
  const [index,setIndex] = useState(()=>{
    try {
      const n = Number(localStorage.getItem(key) || '0')
      return Number.isInteger(n) && n >= 0 && n < prompts.length ? n : 0
    } catch { return 0 }
  })
  const safeIdx = Math.min(index, prompts.length - 1)
  function next() {
    onInteract()
    if(safeIdx + 1 < prompts.length) {
      try { localStorage.setItem(key, String(safeIdx + 1)) } catch { /* ignore */ }
      setIndex(safeIdx + 1)
    } else {
      try {
        localStorage.removeItem(key)
        localStorage.setItem(`still:speak-lesson:${lang}`, String(offset + 1))
      } catch { /* ignore */ }
      onDone()
    }
  }
  return <Phrase key={safeIdx} lang={lang} index={safeIdx} total={prompts.length}
    prompt={prompts[safeIdx]} kicker={kicker} next={next} onInteract={onInteract}
    label={safeIdx + 1 < prompts.length ? 'Próxima frase' : label}/>
}

type Phase = 'idle'|'waiting'|'recording'|'recorded'|'verified'
const micError = 'Microfone indisponível. Confira a permissão do navegador e tente novamente.'

function Phrase({lang,index,total,prompt,kicker,next,onInteract,label}:{
  lang:Lang,index:number,total:number,prompt:{title:string,target:string},kicker?:ReactNode,next:()=>void,onInteract:()=>void,label:string
}) {
  const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition
  const target = prompt.target
  const audioKey = `speak:${index}`
  const audioState = useSpeechStatus(audioKey)
  const [phase,setPhase] = useState<Phase>('idle')
  const [error,setError] = useState('')
  const [seconds,setSeconds] = useState(0)
  const [url,setUrl] = useState('')
  const [transcript,setTranscript] = useState('')
  const [waveLive,setWaveLive] = useState(false)
  const recognition = useRef<Recognition|null>(null)
  const rec = useRef<MediaRecorder|null>(null)
  const waveBox = useRef<HTMLDivElement|null>(null)
  const audioCtx = useRef<AudioContext|null>(null)
  const raf = useRef(0)
  const request = useRef(0)

  function stopWave() {
    if(raf.current) { cancelAnimationFrame(raf.current); raf.current = 0 }
    audioCtx.current?.close().catch(()=>{})
    audioCtx.current = null
  }

  function startWave(stream:MediaStream, id:number) {
    if(id!==request.current) return
    stopWave()
    const AudioCtx = window.AudioContext || browser.webkitAudioContext
    if(!AudioCtx) return
    try {
      const ctx = new AudioCtx()
      audioCtx.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 64
      analyser.smoothingTimeConstant = 0.72
      source.connect(analyser)
      const data = new Uint8Array(analyser.frequencyBinCount)
      setWaveLive(true)
      const draw = ()=>{
        if(id!==request.current) return
        analyser.getByteFrequencyData(data)
        const bars = waveBox.current?.children
        if(bars) {
          for(let i=0;i<bars.length;i++) {
            const dist = Math.abs(i - (bars.length-1)/2)
            const bin = Math.min(data.length-1, 1 + Math.round(dist * 1.4))
            const level = Math.max(0.14, Math.min(1, (data[bin] / 200) * 1.15))
            ;(bars[i] as HTMLElement).style.transform = `scaleY(${level.toFixed(3)})`
          }
        }
        raf.current = requestAnimationFrame(draw)
      }
      raf.current = requestAnimationFrame(draw)
    } catch {
      stopWave()
    }
  }

  function release() {
    request.current++
    stopWave()
    const active = recognition.current
    recognition.current = null
    try { active?.abort() } catch { /* ignore */ }
    rec.current?.stream.getTracks().forEach(track=>track.stop())
    rec.current = null
  }

  useLayoutEffect(()=>()=>{ release(); stopSpeech() },[])
  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url) },[url])

  function reset(message='') {
    release()
    setWaveLive(false)
    setUrl('')
    setTranscript('')
    setSeconds(0)
    setError(message)
    setPhase('idle')
  }

  function stop() {
    try {
      recognition.current?.stop()
      if(rec.current?.state==='recording') rec.current.stop()
    } catch { reset('Não foi possível finalizar a gravação. Tente novamente.') }
  }

  useEffect(()=>{
    if(phase!=='recording') return
    const id = request.current
    const start = Date.now()
    const timer = window.setInterval(()=>{
      if(id!==request.current) return
      const elapsed = Math.floor((Date.now()-start)/1000)
      setSeconds(elapsed)
      if(elapsed>=60) stop()
    },250)
    return ()=>clearInterval(timer)
  },[phase])

  async function record() {
    onInteract()
    if(typeof MediaRecorder!=='function' || !navigator.mediaDevices?.getUserMedia) {
      setError('Gravação indisponível neste navegador.')
      return
    }
    stopSpeech()
    setError('')
    setTranscript('')
    if(url) { URL.revokeObjectURL(url); setUrl('') }
    const id = ++request.current
    setPhase('waiting')
    let stream:MediaStream|undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true})
      if(request.current!==id) { stream.getTracks().forEach(track=>track.stop()); return }
      const recorder = new MediaRecorder(stream)
      rec.current = recorder
      const chunks:Blob[] = []
      recorder.ondataavailable = e=>{ if(e.data.size) chunks.push(e.data) }
      recorder.onerror = ()=>{
        if(id===request.current) reset('Gravação interrompida. Tente novamente.')
      }
      recorder.onstop = ()=>{
        if(id!==request.current) return
        stopWave()
        stream?.getTracks().forEach(track=>track.stop())
        rec.current = null
        if(!chunks.length) return reset('O áudio ficou vazio. Tente novamente.')
        setUrl(URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType || chunks[0].type})))
        setPhase('recorded')
      }
      if(Engine) {
        try {
          const session = new Engine()
          recognition.current = session
          session.lang = lang==='en'?'en-US':'es-ES'
          session.continuous = true
          session.interimResults = false
          session.onresult = e=>{
            const heard = Array.from(e.results,r=>r[0].transcript).join(' ').trim()
            if(heard) setTranscript(heard)
          }
          session.onerror = ()=>{ /* Audio recording still succeeds independently. */ }
          session.onend = ()=>{ /* Keep recorded state. */ }
          session.start()
        } catch { /* Proceed with audio recording. */ }
      }
      recorder.start()
      setWaveLive(false)
      setSeconds(0)
      setPhase('recording')
      startWave(stream,id)
    } catch {
      stream?.getTracks().forEach(track=>track.stop())
      if(request.current===id) reset(micError)
    }
  }

  const report = transcript ? pronunciationReport(target, transcript) : null
  const hasRecording = phase==='recorded' || phase==='verified'

  return <>
    <div className="slm-card slm-speaking">
      <div className="slm-speak-top">
        {kicker}
        <strong>Frase {index+1} de {total}</strong>
      </div>
      <div className="slm-head">
        <h2>{prompt.title}</h2>
        <p>Leia em voz alta em {lang==='en'?'inglês':'espanhol'}.</p>
      </div>
      <div className="slm-prompt-group">
        <blockquote lang={lang} aria-live="polite">{target}</blockquote>
        <button
          type="button"
          className="slm-model-audio"
          aria-busy={audioState === 'loading'}
          data-audio-state={audioState}
          onClick={()=>speakText(target, lang, 0.93, audioKey)}
        >
          {audioState === 'loading' ? <Loader2 className="sl-audio-spin" aria-hidden="true"/> : <Volume2 aria-hidden="true"/>}
          {audioState === 'loading' ? 'Carregando áudio…' : audioState === 'playing' ? 'Reproduzindo…' : 'Ouvir pronúncia modelo'}
        </button>
      </div>
    </div>

    <div className="slm-card slm-action-card slm-speaking">
      {error && <p role="alert">{error}</p>}

      {(phase==='recording' || phase==='waiting') && <>
        {phase==='recording' && (
          <div ref={waveBox} className={`slm-wave${waveLive?'':' slm-wave-idle'}`} aria-hidden="true">
            {waveBars.map(i=><span key={i} style={{'--i':i} as CSSProperties}/>)}
          </div>
        )}
        <div className="slm-speak-controls">
          {phase==='waiting'
            ? <button type="button" className="slm-secondary-btn slm-full" onClick={()=>reset()}>Cancelar</button>
            : <button type="button" className="slm-cta slm-full" onClick={stop}><Square/>Parar gravação · {seconds}s</button>}
        </div>
      </>}

      {(phase==='idle' || phase==='recorded') && <>
        {url && <audio controls src={url} aria-label="Sua gravação"/>}
        <div className="slm-speak-controls">
          <button type="button" className={phase==='idle'?'slm-cta slm-full':'slm-secondary-btn slm-full'} onClick={record}>
            {phase==='idle'?<><Mic/>Gravar resposta</>:<><RotateCcw/>Regravar resposta</>}
          </button>
          <button type="button" className={phase==='recorded'?'slm-cta slm-full':'slm-secondary-btn slm-full'}
            disabled={!hasRecording} onClick={()=>setPhase('verified')}>
            <Check/>Verificar minha fala
          </button>
        </div>
        <small className="slm-privacy-note">A gravação de até 60 segundos fica neste dispositivo e é apagada ao sair da frase.</small>
      </>}

      {phase==='verified' && <>
        {url && <audio controls src={url} aria-label="Sua gravação"/>}
        <div className="slm-feedback" role="status">
          {report ? <>
            <small>Avaliação de pronúncia · {report.score}% de precisão</small>
            <b lang={lang}>{transcript}</b>
            <strong>{report.feedback.length ? 'Pontos para ajustar' : 'Excelente pronúncia!'}</strong>
            {report.feedback.length>0 && <ul>{report.feedback.map((item,i)=><li key={i}>{item}</li>)}</ul>}
          </> : <>
            <strong>Gravação pronta para revisão</strong>
            <div>Ouça sua gravação acima e compare ritmo e entonação com o áudio modelo.</div>
          </>}
        </div>
        <div className="slm-speak-controls">
          <button type="button" className="slm-cta slm-full" onClick={next}>
            {label}{index+1<total?<ArrowRight/>:<Check/>}
          </button>
          <button type="button" className="slm-secondary-btn slm-full" onClick={()=>reset()}>
            <RotateCcw/>Gravar novamente
          </button>
        </div>
      </>}
    </div>
  </>
}
