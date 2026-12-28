import {StrictMode,useCallback,useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {House,BookOpen,Compass,MessageCircle,Menu,ChevronDown,ChevronRight,Flame,ArrowRight,Clock3,Check,X,Footprints,CalendarDays,SlidersHorizontal,Cloud,LogOut,Sparkles,RefreshCw,Trash2,AlertTriangle,Download} from 'lucide-react'
import '@fontsource-variable/nunito-sans'
import '@fontsource-variable/manrope'
import './style.css'
import ErrorBoundary from './ErrorBoundary'
import {InstallBanner,InstallGuideModal,usePwaInstall} from './InstallPrompt'
import ReminderSection from './ReminderSection'
import {syncReminderProgress} from './reminders'
import {playSplash} from './splash'
import LearningPath from './LearningPath'
import Mission,{skills as modules,icons as exerciseIcons} from './Mission'
import Stories from './Stories'
import LevelTest,{levelLabels} from './LevelTest'
import {clearLangSessionCaches,DEFAULT_RETENTION,missionSizesForGoal,type SrsRetention} from './lessons'
import {
  formatGreeting,
  profileDisplayName,
  profileInitial,
  readProfile,
  type Course,
  type Lang,
  type Profile,
} from './profile'
import {
  applyCloudSnapshot,
  deleteCloudProgress,
  mergeCloudSnapshot,
  parseAuthCallbackError,
  pullCloudProgress,
  pushCloudProgress,
  readLocalSnapshot,
  sendMagicLink,
  signOutCloud,
  supabase,
  supabaseConfigured,
  type AuthSession,
} from './supabase'

const names={en:'Inglês',es:'Espanhol'}

const nav=['Hoje','Praticar','Histórias','Diário']
const icons=[House,Compass,MessageCircle,BookOpen]

const FOCUSABLE_SELECTOR='button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

function day(n=0){const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')}
function Flag({lang}:{lang:Lang}){return <span className={'flag '+lang} aria-hidden>{lang==='en'?'✦✦✦':''}</span>}

function loadSavedProfile():Profile{
 try{return readProfile(localStorage.getItem('still.v1'))}
 catch{return readProfile(null)}
}

function App(){
 const [db,set]=useState(loadSavedProfile)
 const [storageError,setStorageError]=useState(false)
 const [drawerOpen,setDrawerOpen]=useState(false)
 const [inStoryChat,setInStoryChat]=useState(false)
 const [testingLevel,setTestingLevel]=useState(false)
 const [session,setSession]=useState<AuthSession|null>(null)
 const [cloudReadyUserId,setCloudReadyUserId]=useState<string|null>(null)
 const [progressRevision,setProgressRevision]=useState(0)
 const [emailInput,setEmailInput]=useState('')
 const [sendingMagicLink,setSendingMagicLink]=useState(false)
 const [authNotice,setAuthNotice]=useState('')
 const [syncState,setSyncState]=useState<'idle'|'syncing'|'synced'|'error'>('idle')
 const [syncError,setSyncError]=useState('')
 const [deleteConfirm,setDeleteConfirm]=useState(false)
 const [deletingCloud,setDeletingCloud]=useState(false)
 const [deleteError,setDeleteError]=useState('')
 const [syncNoticeDismissed,setSyncNoticeDismissed]=useState(()=>{
  try{return sessionStorage.getItem('still:sync-notice-dismissed')==='1'}
  catch{return false}
 })
 const pwa=usePwaInstall()

 const main=useRef<HTMLElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const drawerRef=useRef<HTMLElement>(null)
 const menuTriggerRef=useRef<HTMLButtonElement>(null)
 const emailInputRef=useRef<HTMLInputElement>(null)
 const lastFocusedRef=useRef<HTMLElement|null>(null)
 const navRef=useRef<HTMLElement>(null)
 const navIndRef=useRef<HTMLSpanElement>(null)
 const navBlobRef=useRef<HTMLSpanElement>(null)
 const lastNavTabRef=useRef(-1)
 const dbRef=useRef(db)
 dbRef.current=db
 const hydratedUserIdRef=useRef<string|null>(null)
 const pullInFlightRef=useRef<string|null>(null)

 const lang:Lang='en'
 const {name}=db,c=db[lang]
 const userId=session?.user?.id??null
 const [page,go]=useState(0),[mode,play]=useState<number|null>(null),[modal,show]=useState(''),[date,tick]=useState(day())

 // Deep-link from push notification ("Começar missão" / "Salvar ofensiva")
 useEffect(()=>{
  try{
   const params=new URLSearchParams(window.location.search)
   if(params.get('start')==='mission'){
    play(-1)
    window.history.replaceState({},'',window.location.pathname)
   }
  }catch{/* ignore */}
 },[])

 useEffect(()=>{
  try{localStorage.setItem('still.v1',JSON.stringify({...db,lang:'en',theme:'Escuro',cityVersion:1}));setStorageError(false)}
  catch{setStorageError(true)}
 },[db])

 useEffect(()=>{
  const reducedMotion=()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const positionNavIndicator=()=>{
   const navEl=navRef.current,ind=navIndRef.current
   if(!navEl||!ind)return
   const active=navEl.querySelector<HTMLButtonElement>('button[aria-current="page"]')
   if(!active)return
   const x=active.offsetLeft,w=active.offsetWidth
   if(!w)return
   const changed=lastNavTabRef.current!==-1&&lastNavTabRef.current!==page
   lastNavTabRef.current=page
   ind.style.setProperty('--nav-x',x+'px')
   ind.style.setProperty('--nav-w',String(w))
   ind.classList.add('is-ready')
   const blob=navBlobRef.current
   if(blob&&changed&&!reducedMotion()){
    blob.classList.remove('liquid')
    void blob.offsetWidth
    blob.classList.add('liquid')
   }
  }
  const raf=requestAnimationFrame(positionNavIndicator)
  window.addEventListener('resize',positionNavIndicator)
  document.fonts?.ready?.then(positionNavIndicator)
  return ()=>{
   cancelAnimationFrame(raf)
   window.removeEventListener('resize',positionNavIndicator)
  }
 },[page,mode,inStoryChat,testingLevel])

 // Surface expired/invalid Magic Link callback errors from URL hash or query
 useEffect(()=>{
  const callbackErr=parseAuthCallbackError(window.location.search,window.location.hash)
  if(callbackErr){
   setAuthNotice(callbackErr)
   setDrawerOpen(true)
   try{window.history.replaceState({},document.title,window.location.pathname)}catch{/* ignore */}
  }
 },[])

 // Subscribe to SRS reviews and completed Histórias do Crux to schedule cloud push
 useEffect(()=>{
  const onProgressChanged=()=>setProgressRevision(n=>n+1)
  window.addEventListener('still:progress-changed',onProgressChanged)
  return ()=>window.removeEventListener('still:progress-changed',onProgressChanged)
 },[])

 const hydrateUser=useCallback(async(userId:string,force=false)=>{
  if(!force&&(hydratedUserIdRef.current===userId||pullInFlightRef.current===userId))return
  pullInFlightRef.current=userId
  setSyncState('syncing')
  setSyncError('')
  const res=await pullCloudProgress(userId)
  if(pullInFlightRef.current===userId)pullInFlightRef.current=null
  if(!res.ok){
   setSyncState('error')
   setSyncError(res.error||'Não foi possível carregar seu progresso da nuvem.')
   return
  }
  const merged=mergeCloudSnapshot(readLocalSnapshot(dbRef.current),res.data)
  applyCloudSnapshot(merged)
  set(merged.profile)
  hydratedUserIdRef.current=userId
  setCloudReadyUserId(userId)
  setSyncState('synced')
  setSyncError('')
 },[])

 // Single deduplicated Supabase auth listener (onAuthStateChange emits INITIAL_SESSION)
 useEffect(()=>{
  if(!supabase)return
  const {data:sub}=supabase.auth.onAuthStateChange((_ev,nextSession)=>{
   setSession(nextSession)
   if(nextSession?.user){
    void hydrateUser(nextSession.user.id)
   }else{
    hydratedUserIdRef.current=null
    pullInFlightRef.current=null
    setCloudReadyUserId(null)
    setSyncState('idle')
    setSyncError('')
   }
  })
  return ()=>sub.subscription.unsubscribe()
 },[hydrateUser])

 // Debounced push to Supabase — strictly gated on initial pull completing for this user
 useEffect(()=>{
  if(!userId||cloudReadyUserId!==userId)return
  setSyncState('syncing')
  setSyncError('')
  const t=setTimeout(()=>{
   pushCloudProgress(userId,readLocalSnapshot(dbRef.current)).then(res=>{
    if(res.ok){
     setSyncState('synced')
     setSyncError('')
    }else{
     setSyncState('error')
     setSyncError(res.error||'Não foi possível salvar seu progresso na nuvem.')
    }
   })
  },1200)
  return ()=>clearTimeout(t)
 },[db,userId,cloudReadyUserId,progressRevision])

 useEffect(()=>{const id=setInterval(()=>tick(day()),15000);return ()=>clearInterval(id)},[])
 useEffect(()=>{
  const el=dialog.current
  if(!el)return
  if(modal&&!el.open)el.showModal()
  else if(!modal&&el.open)el.close()
 },[modal])

 // Accessible Settings Menu modal: scroll lock, initial focus, Tab focus trap, Esc close, focus restore
 useEffect(()=>{
  if(!drawerOpen)return
  lastFocusedRef.current=document.activeElement instanceof HTMLElement?document.activeElement:null
  const prevOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'

  const container=drawerRef.current
  const focusables=container?Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)):[]
  ;(focusables[0]??container)?.focus()

  const onKey=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){
    e.preventDefault()
    setDrawerOpen(false)
    return
   }
   if(e.key!=='Tab'||!container)return
   const items=Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
   if(items.length===0)return
   const first=items[0],last=items[items.length-1]
   if(e.shiftKey){
    if(document.activeElement===first||!container.contains(document.activeElement)){
     e.preventDefault()
     last.focus()
    }
   }else{
    if(document.activeElement===last||!container.contains(document.activeElement)){
     e.preventDefault()
     first.focus()
    }
   }
  }
  window.addEventListener('keydown',onKey)
  return ()=>{
   window.removeEventListener('keydown',onKey)
   document.body.style.overflow=prevOverflow
   setDeleteConfirm(false)
   setDeleteError('')
   const target=lastFocusedRef.current&&lastFocusedRef.current.isConnected?lastFocusedRef.current:menuTriggerRef.current
   target?.focus()
  }
 },[drawerOpen])

 const title=mode===null?nav[page]:modules[mode===-1?c.step:mode]
 useEffect(()=>{
  document.title=title+' · Still Learning'
  window.scrollTo(0,0)
  if(!dialog.current?.open&&!drawerOpen)main.current?.focus({preventScroll:true})
 },[page,mode,title])

 function patch(p:Partial<Course>){set(prev=>({...prev,[lang]:{...prev[lang],...p}}))}
 const active=(d:string)=>c.log.some(l=>l.day===d)
 let streak=0,offset=active(date)?0:1
 while(active(day(-offset-streak)))streak++
 const done=c.log.some(l=>l.day===date&&l.mode===-1&&l.route==='city')
 const missionsCompleted=c.log.filter(l=>l.mode===-1).length

 function start(i:number){if(i===-1){go(0);patch({started:true})}play(i);show('');setDrawerOpen(false)}
 function finish(){if(mode===null)return
 patch({log:[{route:'city',day:day(),mode,minutes:c.minutes},...c.log],...(mode===-1?{started:false,step:0}:{})})
 play(null);show('finish')}

 async function handleMagicLink(e:React.FormEvent){
  e.preventDefault()
  if(sendingMagicLink||!emailInput.trim())return
  setSendingMagicLink(true)
  setAuthNotice('Enviando link de acesso…')
  try{
   const {error}=await sendMagicLink(emailInput)
   setAuthNotice(error?`Erro: ${error}`:'Link enviado! Confira seu e-mail para conectar sua conta.')
  }finally{
   setSendingMagicLink(false)
  }
 }

 async function handleRetrySync(){
  if(!session?.user)return
  if(cloudReadyUserId!==session.user.id){
   await hydrateUser(session.user.id,true)
   return
  }
  setSyncState('syncing')
  setSyncError('')
  const res=await pushCloudProgress(session.user.id,readLocalSnapshot(dbRef.current))
  if(res.ok){
   setSyncState('synced')
   setSyncError('')
  }else{
   setSyncState('error')
   setSyncError(res.error||'Não foi possível salvar seu progresso na nuvem.')
  }
 }

 async function handleSignOut(){
  const fresh=await signOutCloud()
  hydratedUserIdRef.current=null
  pullInFlightRef.current=null
  setCloudReadyUserId(null)
  setSession(null)
  setSyncState('idle')
  setSyncError('')
  setDeleteConfirm(false)
  setDeleteError('')
  set(fresh)
 }

 async function handleDeleteCloudData(){
  if(!session?.user||deletingCloud)return
  setDeletingCloud(true)
  setDeleteError('')
  const res=await deleteCloudProgress(session.user.id)
  if(!res.ok){
   setDeleteError(res.error||'Não foi possível excluir seus dados da nuvem.')
   setDeletingCloud(false)
   return
  }
  const fresh=await signOutCloud()
  hydratedUserIdRef.current=null
  pullInFlightRef.current=null
  setCloudReadyUserId(null)
  setSession(null)
  setSyncState('idle')
  setSyncError('')
  setDeleteConfirm(false)
  setDeletingCloud(false)
  setAuthNotice('Seus dados da nuvem e deste dispositivo foram excluídos.')
  set(fresh)
 }

 const missionLabel=c.started?'Continuar missão':done?'Repetir missão':'Começar missão'
 const hints=[`Revise ${missionSizesForGoal(c.minutes).cards} cartões`,'Monte e complete frases','Confira sua fala']
 const skills=<div className="skills">{modules.map((m,i)=>{const Icon=exerciseIcons[i];return <button key={m} onClick={()=>start(i)}><span className={'tile t'+i}><Icon size={28} strokeWidth={2.25}/></span><span><b>{m}</b><small>{hints[i]}</small></span><ChevronRight size={18}/></button>})}</div>
 const plans=<div className="choices">{[5,15,20].map(n=><button key={n} aria-pressed={n===c.minutes} onClick={()=>{patch({minutes:n});show('')}}>{n} min</button>)}</div>
 const languages=<div className="choices">
  <button key="en" type="button" aria-pressed={true} onClick={()=>show('')}><Flag lang="en"/>{names.en}</button>
  <button key="es" type="button" disabled aria-disabled="true" title="Disponível na v1.1"><Flag lang="es"/>Espanhol <span className="soon-tag">Em breve</span></button>
 </div>
 const week=<section className="week"><div><b>Sua semana</b><small>{streak===0?'Comece sua sequência hoje':streak+' dia'+(streak===1?'':'s')+' em sequência'}</small></div>{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map((v,i)=>{let d=day(i-(new Date().getDay()+6)%7);return <div key={v} role="group" aria-current={d===date?'date':undefined} aria-label={v+', '+Number(d.slice(-2))+(active(d)?', prática concluída':'')} className={d===date?'today':''}><small>{v}</small><span className={active(d)?'hit':''}>{active(d)?<Check size={17}/>:Number(d.slice(-2))}</span></div>})}</section>

 // Sync streak & completed day with Web Push backend when progress changes
 useEffect(()=>{
  const lastCompletedDay=c.log.find(l=>l.mode===-1||l.route==='city'||l.route==='story')?.day??null
  void syncReminderProgress({streak,minutes:c.minutes,lastCompletedDay})
 },[streak,c.minutes,c.log])

 return <div className="app" data-theme="Escuro" data-focus={mode!==null||inStoryChat||testingLevel?'true':undefined} data-drawer-open={drawerOpen||pwa.guideOpen?'true':undefined}>
 <div className="bg-scene" aria-hidden="true">
  <span className="bg-orb bg-orb-1"/>
  <span className="bg-orb bg-orb-2"/>
  <span className="bg-orb bg-orb-3"/>
  <svg className="bg-ribbon" viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid slice">
   <defs>
    <linearGradient id="still-beam" x1="0%" y1="0%" x2="100%" y2="100%">
     <stop offset="0%" stopColor="#ffffff" stopOpacity="0"/>
     <stop offset="32%" stopColor="#e2e8f0" stopOpacity="0.42"/>
     <stop offset="62%" stopColor="#8cd6ff" stopOpacity="0.35"/>
     <stop offset="100%" stopColor="#ffffff" stopOpacity="0"/>
    </linearGradient>
    <filter id="still-glow"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   </defs>
   <path d="M-80 260 C 200 130, 360 470, 640 310 C 790 220, 860 320, 980 200" stroke="url(#still-beam)" strokeWidth="20" fill="none" opacity="0.22" filter="url(#still-glow)"/>
   <path d="M-80 260 C 200 130, 360 470, 640 310 C 790 220, 860 320, 980 200" stroke="url(#still-beam)" strokeWidth="2.5" fill="none" opacity="0.7" filter="url(#still-glow)"/>
   <path d="M-60 880 C 240 740, 440 960, 740 790 C 860 720, 920 770, 980 690" stroke="url(#still-beam)" strokeWidth="14" fill="none" opacity="0.16" filter="url(#still-glow)"/>
   <path d="M-60 880 C 240 740, 440 960, 740 790 C 860 720, 920 770, 980 690" stroke="url(#still-beam)" strokeWidth="2" fill="none" opacity="0.55" filter="url(#still-glow)"/>
  </svg>
  <span className="bg-grain"/>
 </div>

 <aside>
  <div className="brand"><img src="/still-mark.svg" width="45" height="45" alt=""/>Still Learning</div>
  <nav ref={navRef} aria-label="Principal">
   <span ref={navIndRef} className="nav-indicator" aria-hidden="true"><span ref={navBlobRef} className="pillBlob"/></span>
   {nav.map((label,i)=>{const I=icons[i];return <button key={label} className={i===page?'active':undefined} aria-current={i===page?'page':undefined} onClick={()=>{go(i);play(null)}}><I size={21}/>{label}</button>})}
  </nav>
  <button className="profile" onClick={()=>setDrawerOpen(true)}><strong>{profileInitial(name)}</strong><div><b>{profileDisplayName(name)}</b><small>Configurações</small></div><ChevronRight size={17}/></button>
 </aside>

 <main ref={main} tabIndex={-1} aria-label={title}>
  {storageError&&<p role="alert" className="storage-warning">O navegador não salvou suas alterações. Você pode continuar até fechar ou recarregar esta página.</p>}
  {testingLevel?<LevelTest lang={lang} onExit={()=>setTestingLevel(false)} onFinish={lvl=>{
   patch({level:lvl})
   clearLangSessionCaches(lang)
   setTestingLevel(false)
  }}/>:mode!==null?<Mission lang={lang} minutes={c.minutes} mode={mode} step={mode===-1?c.step:mode} onStep={step=>patch({step})} onExit={()=>play(null)} onDone={finish}/>:<>
   {!inStoryChat&&<header>
    <span className="page-title"><img src="/still-mark.svg" width="36" height="36" alt="Still Learning"/><span>{nav[page]}</span></span>
    <div>
     <button aria-haspopup="dialog" title="Idioma de estudo" onClick={()=>show('Idioma')}><Flag lang={lang}/>{names[lang]}<ChevronDown size={16}/></button>
     <button title="Sequência de prática" aria-label={'Abrir diário. Sequência de '+streak+(streak===1?' dia':' dias')} onClick={()=>go(3)}><Flame fill="currentColor" size={22}/>{streak}</button>
     <button ref={menuTriggerRef} aria-label="Abrir menu de configurações" aria-expanded={drawerOpen} onClick={()=>setDrawerOpen(true)}><Menu size={20}/></button>
    </div>
   </header>}

   {page===0&&<>
    <div className="greet"><div><h1>{formatGreeting(name)}</h1><p>Vamos praticar {names[lang].toLowerCase()} hoje?</p></div><button className="plan" aria-haspopup="dialog" onClick={()=>show('Meta diária')}><Clock3 size={18}/> {c.minutes} min por dia <SlidersHorizontal size={16}/></button></div>
    {pwa.showHomeBanner&&<InstallBanner platform={pwa.platform} onInstall={()=>{void pwa.triggerInstall()}} onDismiss={pwa.dismiss}/>}
    {supabaseConfigured&&!session?.user&&!syncNoticeDismissed&&<section className="sync-notice" aria-label="Vincular e-mail para salvar progresso">
     <div className="install-card-head">
      <div className="install-card-copy">
       <span className="install-card-kicker"><Cloud size={14} aria-hidden="true"/> Sincronização em Nuvem</span>
       <b>Vincule seu e-mail para salvar seu progresso</b>
       <small>Sem e-mail vinculado, seu vocabulário, sequência e histórias ficam salvos só neste dispositivo.</small>
      </div>
      <button type="button" className="install-close" aria-label="Dispensar aviso de sincronização" onClick={()=>{
       try{sessionStorage.setItem('still:sync-notice-dismissed','1')}catch{/* ignore */}
       setSyncNoticeDismissed(true)
      }}><X size={16}/></button>
     </div>
     <button type="button" className="install-cta" onClick={()=>{
      setDrawerOpen(true)
      window.setTimeout(()=>emailInputRef.current?.focus(),60)
     }}><Cloud size={16} aria-hidden="true"/> Vincular e-mail</button>
    </section>}
    <section className="level-card" aria-label="Teste de Nivelamento">
     <div className="level-card-copy">
      <span className="level-card-kicker"><Sparkles size={14}/> {c.level?'Seu nível atual':'Teste de Nivelamento'}</span>
      <b>{c.level?levelLabels[c.level].short:'Descubra seu nível em 6 questões'}</b>
      <small>{c.level?levelLabels[c.level].desc:'Personalize automaticamente seu vocabulário e as histórias com o Crux.'}</small>
     </div>
     <button type="button" className={`level-card-btn${c.level?' level-retake':''}`} onClick={()=>setTestingLevel(true)}>
      {c.level?'Refazer teste':'Identificar nível'} <ArrowRight size={16}/>
     </button>
    </section>
    <LearningPath steps={modules} current={c.step} completed={done&&!c.started} label={missionLabel} onStart={()=>start(-1)}/>
    {week}
   </>}

   {page===1&&<>
    <h1>Praticar</h1>
    <p>Escolha uma habilidade para treinar separadamente.</p>
    {skills}
    <section className="panel">
     <h3>Missão completa</h3>
     <p>Três etapas · {names[lang]}</p>
     {modules.map((m,i)=><p key={m}>{i<c.step?'✓':i+1+' ·'} {m}</p>)}
     <button className="cta" onClick={()=>start(-1)}>{missionLabel} <ArrowRight size={18}/></button>
    </section>
   </>}

   {page===2&&<Stories
    missionsCompleted={missionsCompleted}
    levelBonus={c.level?levelLabels[c.level].storiesBonus:0}
    onFocusChange={setInStoryChat}
    onStoryComplete={(_id,storyTitle)=>{
     patch({log:[{route:'story',title:`História · ${storyTitle}`,day:day(),mode:99,minutes:5},...c.log]})
    }}
   />}

   {page===3&&<>
    <h1>Diário</h1>
    <p>Seu histórico de prática em {names[lang].toLowerCase()}.</p>
    {supabaseConfigured&&!session?.user&&<section className="sync-notice sync-notice-compact" aria-label="Aviso de salvamento local">
     <div className="sync-notice-inline">
      <Cloud size={18} aria-hidden="true"/>
      <span>Progresso salvo só neste dispositivo. Vincule seu e-mail para guardar na nuvem.</span>
     </div>
     <button type="button" className="install-cta" onClick={()=>{
      setDrawerOpen(true)
      window.setTimeout(()=>emailInputRef.current?.focus(),60)
     }}>Vincular e-mail</button>
    </section>}
    {week}
    <section className="panel">
     <h3>Atividades concluídas</h3>
     {c.log.length===0?<>
      <p>Conclua uma missão ou uma história para registrar sua primeira atividade.</p>
      <button className="cta" onClick={()=>start(-1)}>Ir para a missão <Footprints size={18}/></button>
     </>:c.log.map((l,i)=><div className="entry" key={i}><CalendarDays size={20}/><b>{l.title||modules[l.mode]||(l.route==='city'?'Missão diária':'Missão anterior')}</b><small>{l.day.split('-').reverse().join('/')}</small></div>)}
    </section>
   </>}
  </>}
 </main>

 {drawerOpen&&<div className="drawer-backdrop" onClick={()=>setDrawerOpen(false)}>
  <section ref={drawerRef} tabIndex={-1} className="drawer" role="dialog" aria-modal="true" aria-label="Configurações" onClick={e=>e.stopPropagation()}>
   <div className="drawer-top">
    <h2>Configurações</h2>
    <button type="button" className="drawer-close" aria-label="Fechar configurações" onClick={()=>setDrawerOpen(false)}><X size={20}/></button>
   </div>

   <div className="drawer-section">
    <h3><Cloud size={16}/> Sincronização em Nuvem (Supabase)</h3>
    {session?.user ? <div className="cloud-box">
     <div className="cloud-user">
      <b>{session.user.email}</b>
      {syncState==='error' ? (
       <div className="cloud-sync-error" role="alert">
        <small><AlertTriangle size={14} aria-hidden="true"/> Falha ao sincronizar{syncError?`: ${syncError}`:''}</small>
        <button type="button" className="ghost-btn cloud-retry-btn" onClick={handleRetrySync}><RefreshCw size={15}/> Tentar novamente</button>
       </div>
      ) : (
       <small>{syncState==='syncing'?'Sincronizando…':syncState==='synced'?'Progresso sincronizado na nuvem':'Aguardando sincronização…'}</small>
      )}
     </div>
     <button type="button" className="ghost-btn" onClick={handleSignOut}><LogOut size={16}/> Sair da conta</button>
     {!deleteConfirm ? (
      <button type="button" className="ghost-btn cloud-danger-btn" onClick={()=>{setDeleteConfirm(true);setDeleteError('')}}><Trash2 size={16}/> Excluir meus dados da nuvem</button>
     ) : (
      <div className="cloud-confirm-box" role="alert">
       <p>Isso apaga permanentemente seu progresso salvo na nuvem e limpa este dispositivo. Essa ação não pode ser desfeita.</p>
       {deleteError&&<small className="cloud-error-text">{deleteError}</small>}
       <div className="cloud-confirm-actions">
        <button type="button" className="ghost-btn cloud-danger-btn" disabled={deletingCloud} onClick={handleDeleteCloudData}>{deletingCloud?'Excluindo…':'Confirmar exclusão'}</button>
        <button type="button" className="ghost-btn" disabled={deletingCloud} onClick={()=>{setDeleteConfirm(false);setDeleteError('')}}>Cancelar</button>
       </div>
      </div>
     )}
    </div> : supabaseConfigured ? <form className="cloud-form" onSubmit={handleMagicLink}>
     <p>Entre com seu e-mail para sincronizar vocabulário, histórias e sequência entre dispositivos.</p>
     <input ref={emailInputRef} type="email" required placeholder="voce@email.com" value={emailInput} onChange={e=>setEmailInput(e.target.value)} disabled={sendingMagicLink}/>
     <button type="submit" className="cta" disabled={sendingMagicLink}>{sendingMagicLink?'Enviando…':'Enviar link de acesso'}</button>
     {authNotice&&<small role="status">{authNotice}</small>}
    </form> : <p className="cloud-muted">Salvamento local ativo neste navegador. Assim que as variáveis do Supabase forem vinculadas na Vercel, o login e a sincronização em nuvem aparecem aqui automaticamente.</p>}
   </div>

   <div className="drawer-section">
    <label>Seu nome<input maxLength={22} placeholder="Como quer ser chamado?" value={name} onChange={e=>set({...db,name:e.target.value})}/></label>
   </div>

   <div className="drawer-section">
    <h3>Idioma de estudo</h3>
    {languages}
   </div>

   <div className="drawer-section">
    <h3>Meta diária</h3>
    {plans}
   </div>

   <div className="drawer-section">
    <h3>Repetição Espaçada (FSRS)</h3>
    <p className="cloud-muted">Retenção alvo (padrão científico: 90%)</p>
    <div className="choices">
     {([
      [0.85,'85% Leve'],
      [0.9,'90% Padrão'],
      [0.92,'92% Intensivo'],
     ] as [SrsRetention,string][]).map(([val,lbl])=>(
      <button key={val} type="button" aria-pressed={(c.srs?.retention??DEFAULT_RETENTION)===val} onClick={()=>{
       patch({srs:{...(c.srs??{retention:DEFAULT_RETENTION}),retention:val}})
      }}>{lbl}</button>
     ))}
    </div>
    <p className="cloud-muted" style={{marginTop:12}}>Cartões novos por sessão</p>
    <div className="choices">
     {([
      [undefined,'Auto'],
      [5,'5'],
      [10,'10'],
      [15,'15'],
      [20,'20'],
     ] as [number|undefined,string][]).map(([val,lbl])=>(
      <button key={lbl} type="button" aria-pressed={c.srs?.newPerDay===val} onClick={()=>{
       const nextSrs={retention:c.srs?.retention??DEFAULT_RETENTION,...(val!==undefined?{newPerDay:val}:{})}
       patch({srs:nextSrs})
       try{
        localStorage.removeItem(`still:practice-v1:${lang}:mission:0`)
        localStorage.removeItem(`still:practice-v1:${lang}:solo:0`)
       }catch{/* ignore */}
      }}>{lbl}</button>
     ))}
    </div>
   </div>

   <ReminderSection
    streak={streak}
    minutes={c.minutes}
    lastCompletedDay={c.log.find(l=>l.mode===-1||l.route==='city'||l.route==='story')?.day??null}
    today={date}
    onOpenInstallGuide={()=>{setDrawerOpen(false);pwa.setGuideOpen(true)}}
   />

   {!pwa.installed&&<div className="drawer-section">
    <h3>Aplicativo no celular</h3>
    <button type="button" className="ghost-btn install-menu-btn" onClick={()=>{setDrawerOpen(false);void pwa.triggerInstall()}}>
     <Download size={16}/> {pwa.platform==='ios'?'Instalar no iPhone / iPad':'Instalar aplicativo (Android / iOS)'}
    </button>
   </div>}
  </section>
 </div>}

 {pwa.guideOpen&&<InstallGuideModal platform={pwa.platform} onClose={()=>pwa.setGuideOpen(false)}/>}

 <dialog
  aria-labelledby="dialog-title"
  ref={dialog}
  onClose={()=>show('')}
  onCancel={()=>show('')}
  onClick={e=>{
   const el=dialog.current
   if(!el||e.target!==el)return
   const rect=el.getBoundingClientRect()
   const outside=e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom
   if(outside)show('')
  }}
 >
  <button aria-label="Fechar" className="close" onClick={()=>show('')}><X/></button>
  {modal==='finish'?<div className="success"><Check size={56}/><h2 id="dialog-title">{c.log[0]?.mode===-1?'Missão concluída!':'Prática concluída!'}</h2><p>Você registrou uma nova atividade no diário de {names[lang].toLowerCase()}.</p><div className="success-actions"><button className="cta" onClick={()=>{show('');go(3)}}>Abrir diário <ArrowRight size={18}/></button><button className="ghost-btn" onClick={()=>{show('');go(0)}}>Voltar para Hoje</button></div></div>:<><h3 id="dialog-title">{modal}</h3><p>{modal==='Idioma'?'Na versão 1.0 o foco está em Inglês. Espanhol chega em breve.':'Escolha quanto tempo quer praticar por dia.'}</p>{modal==='Idioma'?languages:plans}</>}
 </dialog>
 </div>
}

playSplash()

createRoot(document.getElementById('root')!).render(
 <StrictMode>
  <ErrorBoundary>
   <App/>
  </ErrorBoundary>
 </StrictMode>
)

if('serviceWorker' in navigator){
 window.addEventListener('load',()=>{
  navigator.serviceWorker.register('/sw.js').catch(()=>{})
 })
}
