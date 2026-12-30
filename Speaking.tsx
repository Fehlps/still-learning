import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react'
import {ArrowRight, Check, Headphones, Loader2, Mic, RotateCcw, Square, Volume2} from 'lucide-react'
import './speaking.css'
import {
  buildSpeakingSession,
  getCachedEnglishCatalog,
  loadEnglishCatalog,
  spanishCatalog,
  type Lang,
} from './lessons'
import {speakText, stopSpeech, useSpeechStatus} from './speech'

type Props = {lang:Lang, storageKey:string, onDone:()=>void, label:string, kicker?:ReactNode, sessionSize?:number}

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
type BrowserWindow = Window & {
  SpeechRecognition?:Engine
  webkitSpeechRecognition?:Engine
  webkitAudioContext?:typeof AudioContext
}
function getBrowser(): BrowserWindow | undefined {
  return typeof window === 'undefined' ? undefined : (window as BrowserWindow)
}
const waveBars = Array.from({length:16},(_,i)=>i)

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "i've": 'i have',
  "i'll": 'i will',
  "i'd": 'i would',
  "you're": 'you are',
  "you've": 'you have',
  "you'll": 'you will',
  "you'd": 'you would',
  "he's": 'he is',
  "he'll": 'he will',
  "he'd": 'he would',
  "she's": 'she is',
  "she'll": 'she will',
  "she'd": 'she would',
  "it's": 'it is',
  "it'll": 'it will',
  "we're": 'we are',
  "we've": 'we have',
  "we'll": 'we will',
  "we'd": 'we would',
  "they're": 'they are',
  "they've": 'they have',
  "they'll": 'they will',
  "they'd": 'they would',
  "that's": 'that is',
  "there's": 'there is',
  "here's": 'here is',
  "what's": 'what is',
  "who's": 'who is',
  "where's": 'where is',
  "let's": 'let us',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'can not',
  cannot: 'can not',
  "won't": 'will not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "shouldn't": 'should not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "hadn't": 'had not',
  "mustn't": 'must not',
}

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
]
const TENS: Record<number, string> = {
  20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty',
  60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety',
}

function numberToWords(token: string): string[] {
  const n = Number(token)
  if (!Number.isInteger(n) || n < 0 || n > 100) return [token]
  if (n < 20) return [ONES[n]]
  if (n === 100) return ['one', 'hundred']
  const ten = Math.floor(n / 10) * 10
  const rem = n % 10
  return rem ? [TENS[ten], ONES[rem]] : [TENS[ten]]
}

function words(text:string) {
  const normalized = text
    .normalize('NFC')
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
  const rawTokens = normalized.match(/\p{L}+(?:'\p{L}+)?|\d+/gu) ?? []
  const out: string[] = []
  for (const token of rawTokens) {
    if (token in CONTRACTIONS) {
      out.push(...CONTRACTIONS[token].split(' '))
    } else if (/^\d+$/.test(token)) {
      out.push(...numberToWords(token))
    } else {
      out.push(token.replace(/'/g, ''))
    }
  }
  return out
}

function phoneticKey(word:string) {
  return word.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/ph/g,'f').replace(/ck/g,'k').replace(/c(?=[eiy])/g,'s').replace(/c/g,'k')
    .replace(/qu/g,'k').replace(/gh/g,'').replace(/(.)\1+/g,'$1')
}

export function pronunciationReport(target:string, transcript:string) {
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
  let insertions = 0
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
      insertions++
      feedback.unshift('Som extra detectado: “'+b[--j]+'”.')
    }
  }
  const denom = a.length + insertions
  const score = denom ? Math.max(0, Math.min(100, Math.round((matched / denom) * 100))) : 0
  return {score, feedback}
}

function readOffset(lang:Lang) {
  try { return Math.max(0, Number(localStorage.getItem(`still:speak-lesson:${lang}`) || '0') || 0) } catch { return 0 }
}

export default function Speaking(props:Props) {
  const offset = readOffset(props.lang)
  const size = props.sessionSize ?? 4
  const [prompts, setPrompts] = useState(() =>
    buildSpeakingSession(props.lang === 'en' ? getCachedEnglishCatalog() : spanishCatalog, props.lang, offset, size)
  )
  const [interacted, setInteracted] = useState(false)

  useEffect(() => {
    if (props.lang !== 'en') return
    let active = true
    loadEnglishCatalog().then(catalog => {
      if (active && !interacted) {
        setPrompts(buildSpeakingSession(catalog, 'en', offset, size))
      }
    })
    return () => { active = false }
  }, [props.lang, offset, size, interacted])

  return <Practice key={props.lang+props.storageKey+':'+size} {...props} prompts={prompts} offset={offset} onInteract={()=>setInteracted(true)}/>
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

type Phase = 'idle'|'waiting'|'recording'|'recorded'|'analyzing'|'verified'|'nomic'
type AiPronunciationReport = {
  score: number
  passed: boolean
  heard: string
  words: { word: string; status: 'ok' | 'improve' | 'missing' }[]
  tipPt: string
}
const micError = 'Microfone indisponível. Confira a permissão do navegador ou pratique sem microfone.'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = String(reader.result || '')
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () => reject(new Error('read failed'))
    reader.readAsDataURL(blob)
  })
}

function Phrase({lang,index,total,prompt,kicker,next,onInteract,label}:{
  lang:Lang,index:number,total:number,prompt:{title:string,target:string},kicker?:ReactNode,next:()=>void,onInteract:()=>void,label:string
}) {
  const browser = getBrowser()
  const Engine = browser?.SpeechRecognition || browser?.webkitSpeechRecognition
  const hasRecorder = typeof MediaRecorder === 'function' && Boolean(typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia)
  const target = prompt.target
  const audioKey = `speak:${index}`
  const audioState = useSpeechStatus(audioKey)
  const [phase,setPhase] = useState<Phase>('idle')
  const [error,setError] = useState('')
  const [seconds,setSeconds] = useState(0)
  const [url,setUrl] = useState('')
  const [transcript,setTranscript] = useState('')
  const [aiReport,setAiReport] = useState<AiPronunciationReport|null>(null)
  const [aiFallbackNote,setAiFallbackNote] = useState('')
  const [waveLive,setWaveLive] = useState(false)
  const recognition = useRef<Recognition|null>(null)
  const rec = useRef<MediaRecorder|null>(null)
  const streamRef = useRef<MediaStream|null>(null)
  const chunksRef = useRef<Blob[]>([])
  const recordedBlobRef = useRef<Blob|null>(null)
  const mimeTypeRef = useRef('')
  const transcriptRef = useRef('')
  const finalizedRef = useRef(false)
  const stopTimerRef = useRef<number|null>(null)
  const waveBox = useRef<HTMLDivElement|null>(null)
  const audioCtx = useRef<AudioContext|null>(null)
  const raf = useRef(0)
  const request = useRef(0)

  function clearStopTimer() {
    if(stopTimerRef.current !== null) {
      clearTimeout(stopTimerRef.current)
      stopTimerRef.current = null
    }
  }

  function stopWave() {
    if(raf.current) { cancelAnimationFrame(raf.current); raf.current = 0 }
    audioCtx.current?.close().catch(()=>{})
    audioCtx.current = null
  }

  function startWave(stream:MediaStream, id:number) {
    if(id!==request.current) return
    stopWave()
    const AudioCtx = window.AudioContext || browser?.webkitAudioContext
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
    clearStopTimer()
    stopWave()
    const active = recognition.current
    recognition.current = null
    try { active?.abort() } catch { /* ignore */ }
    const activeRec = rec.current
    rec.current = null
    try {
      if(activeRec && activeRec.state !== 'inactive') activeRec.stop()
    } catch { /* ignore */ }
    streamRef.current?.getTracks().forEach(track=>track.stop())
    streamRef.current = null
    chunksRef.current = []
    mimeTypeRef.current = ''
  }

  useLayoutEffect(()=>()=>{ release(); stopSpeech() },[])
  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url) },[url])

  function reset(message='') {
    release()
    setWaveLive(false)
    setUrl('')
    recordedBlobRef.current = null
    setAiReport(null)
    setAiFallbackNote('')
    transcriptRef.current = ''
    setTranscript('')
    setSeconds(0)
    setError(message)
    setPhase('idle')
  }

  function finalizeRecording(id:number) {
    if(id!==request.current || finalizedRef.current) return
    finalizedRef.current = true
    clearStopTimer()
    stopWave()
    setWaveLive(false)
    streamRef.current?.getTracks().forEach(track=>track.stop())
    streamRef.current = null
    rec.current = null
    const chunks = chunksRef.current
    chunksRef.current = []
    if(chunks.length) {
      const blob = new Blob(chunks,{type:mimeTypeRef.current || chunks[0].type || 'audio/webm'})
      recordedBlobRef.current = blob
      setUrl(URL.createObjectURL(blob))
      setPhase('recorded')
      return
    }
    if(transcriptRef.current) {
      setPhase('verified')
      return
    }
    reset('O áudio ficou vazio. Tente novamente.')
  }

  async function verifyWithAi() {
    const blob = recordedBlobRef.current
    if (!blob) {
      setPhase('verified')
      return
    }
    setError('')
    setAiReport(null)
    setAiFallbackNote('')
    setPhase('analyzing')
    try {
      const audioBase64 = await blobToBase64(blob)
      const res = await fetch('/api/pronunciation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || mimeTypeRef.current || 'audio/webm',
          target,
          lang,
        }),
      })
      if (res.ok) {
        const data = (await res.json()) as AiPronunciationReport
        setAiReport(data)
        setPhase('verified')
        return
      }
      const errData = await res.json().catch(() => ({}))
      if (errData?.code === 'NO_API_KEY') {
        setAiFallbackNote('A chave GEMINI_API_KEY ainda não foi vinculada no servidor. Exibindo avaliação local enquanto isso.')
      } else {
        setAiFallbackNote('Não foi possível consultar a IA agora. Exibindo revisão local.')
      }
    } catch {
      setAiFallbackNote('Sem conexão para validar com a IA agora. Exibindo revisão local.')
    }
    setPhase('verified')
  }

  function stop() {
    const id = request.current
    if(finalizedRef.current) return
    stopWave()
    setWaveLive(false)
    const activeRecognition = recognition.current
    recognition.current = null
    try { activeRecognition?.stop() } catch { /* ignore */ }
    const activeRec = rec.current
    if(!activeRec || activeRec.state==='inactive') {
      finalizeRecording(id)
      return
    }
    clearStopTimer()
    // Fallback watchdog for iOS Safari where MediaRecorder.stop() may fail to fire onstop
    stopTimerRef.current = window.setTimeout(()=>finalizeRecording(id), 1000)
    try {
      activeRec.stop()
    } catch {
      finalizeRecording(id)
    }
  }

  useEffect(()=>{
    if(phase!=='recording') return
    const id = request.current
    const start = Date.now()
    const timer = window.setInterval(()=>{
      if(id!==request.current || finalizedRef.current) return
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
    transcriptRef.current = ''
    setTranscript('')
    if(url) { URL.revokeObjectURL(url); setUrl('') }
    const id = ++request.current
    finalizedRef.current = false
    clearStopTimer()
    chunksRef.current = []
    mimeTypeRef.current = ''
    setPhase('waiting')
    let stream:MediaStream|undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true})
      if(request.current!==id) { stream.getTracks().forEach(track=>track.stop()); return }
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      rec.current = recorder
      mimeTypeRef.current = recorder.mimeType || ''
      recorder.ondataavailable = e=>{
        if(e.data.size) {
          chunksRef.current.push(e.data)
          if(!mimeTypeRef.current && e.data.type) mimeTypeRef.current = e.data.type
        }
      }
      recorder.onerror = ()=>{
        if(id===request.current && !finalizedRef.current) reset('Gravação interrompida. Tente novamente.')
      }
      recorder.onstop = ()=>{
        finalizeRecording(id)
      }
      for(const track of stream.getAudioTracks()) {
        track.onended = ()=>{
          if(id===request.current && !finalizedRef.current) stop()
        }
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
            if(heard) {
              transcriptRef.current = heard
              setTranscript(heard)
            }
          }
          session.onerror = ()=>{ /* Audio recording still succeeds independently. */ }
          session.onend = ()=>{ /* Keep recorded state. */ }
          session.start()
        } catch { /* Proceed with audio recording. */ }
      }
      try {
        recorder.start(250)
      } catch {
        recorder.start()
      }
      setWaveLive(false)
      setSeconds(0)
      setPhase('recording')
      startWave(stream,id)
    } catch {
      stream?.getTracks().forEach(track=>track.stop())
      streamRef.current = null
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
      {!hasRecorder && phase !== 'nomic' && (
        <p role="note" className="slm-speech-notice">
          Microfone indisponível neste navegador. Você pode praticar ouvindo o modelo abaixo.
        </p>
      )}

      {phase==='analyzing' && (
        <div className="slm-ai-loading" role="status" aria-live="polite">
          <Loader2 className="sl-audio-spin" aria-hidden="true"/>
          Analisando sua pronúncia com IA…
        </div>
      )}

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
          <button type="button" className={phase==='idle' && hasRecorder?'slm-cta slm-full':'slm-secondary-btn slm-full'} onClick={record}>
            {phase==='idle'?<><Mic/>Gravar resposta</>:<><RotateCcw/>Regravar resposta</>}
          </button>
          <button type="button" className={phase==='recorded'?'slm-cta slm-full':'slm-secondary-btn slm-full'}
            disabled={!hasRecording} onClick={()=>{void verifyWithAi()}}>
            <Check/>Verificar minha fala
          </button>
          {phase==='idle' && (
            <button
              type="button"
              className={!hasRecorder || error ? 'slm-cta slm-full' : 'slm-secondary-btn slm-full'}
              onClick={()=>{ onInteract(); setError(''); setPhase('nomic') }}
            >
              <Headphones/>Praticar sem microfone
            </button>
          )}
        </div>
        <small className="slm-privacy-note">O áudio gravado (até 60s) é usado apenas para a IA avaliar sua pronúncia e não fica salvo.</small>
      </>}

      {phase==='nomic' && <>
        <div className="slm-nomic-box" role="status">
          <strong>Prática sem microfone</strong>
          <p>Ouça a pronúncia modelo acima, repita a frase em voz alta no seu ritmo e confirme abaixo para avançar.</p>
        </div>
        <div className="slm-speak-controls">
          <button type="button" className="slm-cta slm-full" onClick={next}>
            <Check/>Ouvi e repeti em voz alta
          </button>
          {hasRecorder && (
            <button type="button" className="slm-secondary-btn slm-full" onClick={()=>reset()}>
              <Mic/>Voltar para gravação
            </button>
          )}
        </div>
      </>}

      {phase==='verified' && <>
        {url && <audio controls src={url} aria-label="Sua gravação"/>}
        <div className="slm-feedback" role="status">
          {aiReport ? <>
            <small>Avaliação por IA · {aiReport.score}% de precisão</small>
            {aiReport.heard && <b lang={lang}>“{aiReport.heard}”</b>}
            <strong>{aiReport.passed ? 'Pronúncia aprovada!' : 'Quase lá — vale ajustar alguns sons'}</strong>
            {aiReport.words.length > 0 && (
              <div className="slm-ai-words" aria-label="Avaliação palavra por palavra">
                {aiReport.words.map((w, i) => (
                  <span key={`${w.word}-${i}`} className={`slm-ai-word ${w.status}`} lang={lang}>{w.word}</span>
                ))}
              </div>
            )}
            <p className="slm-ai-tip">{aiReport.tipPt}</p>
          </> : report ? <>
            {aiFallbackNote && <small>{aiFallbackNote}</small>}
            <small>Avaliação local · {report.score}% de precisão</small>
            <b lang={lang}>{transcript}</b>
            <strong>{report.feedback.length ? 'Pontos para ajustar' : 'Excelente pronúncia!'}</strong>
            {report.feedback.length>0 && <ul>{report.feedback.map((item,i)=><li key={i}>{item}</li>)}</ul>}
          </> : <>
            {aiFallbackNote && <small>{aiFallbackNote}</small>}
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
