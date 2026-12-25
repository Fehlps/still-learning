import {StrictMode,useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {House,BookOpen,Compass,MessageCircle,Menu,ChevronDown,ChevronRight,Flame,ArrowRight,Clock3,Check,X,Footprints,CalendarDays,SlidersHorizontal,Cloud,LogOut,Sparkles} from 'lucide-react'
import '@fontsource-variable/nunito-sans'
import '@fontsource-variable/manrope'
import './style.css'
import ErrorBoundary from './ErrorBoundary'
import LearningPath from './LearningPath'
import Mission,{skills as modules,icons as exerciseIcons} from './Mission'
import Stories from './Stories'
import LevelTest,{levelLabels} from './LevelTest'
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

const hints=['Revise seis cartões','Monte e complete frases','Confira sua fala']
const nav=['Hoje','Praticar','Histórias','Diário']
const icons=[House,Compass,MessageCircle,BookOpen]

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
 const [emailInput,setEmailInput]=useState('')
 const [authNotice,setAuthNotice]=useState('')
 const [syncState,setSyncState]=useState<'idle'|'syncing'|'synced'>('idle')
 const main=useRef<HTMLElement>(null)
 const lang:Lang='en'
 const {name}=db,c=db[lang]
 const [page,go]=useState(0),[mode,play]=useState<number|null>(null),[modal,show]=useState(''),[date,tick]=useState(day())
 const dialog=useRef<HTMLDialogElement>(null)

 useEffect(()=>{
  try{localStorage.setItem('still.v1',JSON.stringify({...db,lang:'en',theme:'Escuro',cityVersion:1}));setStorageError(false)}
  catch{setStorageError(true)}
 },[db])

 // Supabase auth listener + initial pull
 useEffect(()=>{
  if(!supabase)return
  supabase.auth.getSession().then(({data})=>{
   setSession(data.session)
   if(data.session?.user){
    pullCloudProgress(data.session.user.id).then(snap=>{
     if(snap){
      applyCloudSnapshot(snap)
      if(snap.profile && typeof snap.profile==='object')set(prev=>({...prev,...(snap.profile as Partial<Profile>),lang:'en',theme:'Escuro'}))
      setSyncState('synced')
     }
    })
   }
  })
  const {data:sub}=supabase.auth.onAuthStateChange((_ev,nextSession)=>{
   setSession(nextSession)
   if(nextSession?.user){
    pullCloudProgress(nextSession.user.id).then(snap=>{
     if(snap){
      applyCloudSnapshot(snap)
      if(snap.profile && typeof snap.profile==='object')set(prev=>({...prev,...(snap.profile as Partial<Profile>),lang:'en',theme:'Escuro'}))
     }
     setSyncState('synced')
    })
   }
  })
  return ()=>sub.subscription.unsubscribe()
 },[])

 // Debounced push to Supabase whenever profile/progress updates
 useEffect(()=>{
  if(!session?.user)return
  setSyncState('syncing')
  const t=setTimeout(()=>{
   pushCloudProgress(session.user.id,readLocalSnapshot(db)).then(ok=>{
    setSyncState(ok?'synced':'idle')
   })
  },1200)
  return ()=>clearTimeout(t)
 },[db,session])

 useEffect(()=>{const id=setInterval(()=>tick(day()),15000);return ()=>clearInterval(id)},[])
 useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
 useEffect(()=>{
  if(!drawerOpen)return
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setDrawerOpen(false)}
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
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
  if(!emailInput.trim())return
  setAuthNotice('Enviando link de acesso…')
  const {error}=await sendMagicLink(emailInput)
  setAuthNotice(error?`Erro: ${error}`:'Link enviado! Confira seu e-mail para conectar sua conta.')
 }

 const missionLabel=c.started?'Continuar missão':done?'Repetir missão':'Começar missão'
 const skills=<div className="skills">{modules.map((m,i)=>{const Icon=exerciseIcons[i];return <button key={m} onClick={()=>start(i)}><span className={'tile t'+i}><Icon size={28} strokeWidth={2.25}/></span><span><b>{m}</b><small>{hints[i]}</small></span><ChevronRight size={18}/></button>})}</div>
 const plans=<div className="choices">{[5,15,20].map(n=><button key={n} aria-pressed={n===c.minutes} onClick={()=>{patch({minutes:n});show('')}}>{n} min</button>)}</div>
 const languages=<div className="choices">
  <button key="en" type="button" aria-pressed={true} onClick={()=>show('')}><Flag lang="en"/>{names.en}</button>
  <button key="es" type="button" disabled aria-disabled="true" title="Disponível na v1.1"><Flag lang="es"/>Espanhol <span className="soon-tag">Em breve</span></button>
 </div>
 const week=<section className="week"><div><b>Sua semana</b><small>{streak===0?'Comece sua sequência hoje':streak+' dia'+(streak===1?'':'s')+' em sequência'}</small></div>{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map((v,i)=>{let d=day(i-(new Date().getDay()+6)%7);return <div key={v} role="group" aria-current={d===date?'date':undefined} aria-label={v+', '+Number(d.slice(-2))+(active(d)?', prática concluída':'')} className={d===date?'today':''}><small>{v}</small><span className={active(d)?'hit':''}>{active(d)?<Check size={17}/>:Number(d.slice(-2))}</span></div>})}</section>

 return <div className="app" data-theme="Escuro" data-focus={mode!==null||inStoryChat||testingLevel?'true':undefined}>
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
  <nav aria-label="Principal">{nav.map((label,i)=>{const I=icons[i];return <button key={label} aria-current={i===page?'page':undefined} onClick={()=>{go(i);play(null)}}><I size={22}/>{label}</button>})}</nav>
  <button className="profile" onClick={()=>setDrawerOpen(true)}><strong>{profileInitial(name)}</strong><div><b>{profileDisplayName(name)}</b><small>Configurações</small></div><ChevronRight size={17}/></button>
 </aside>

 <main ref={main} tabIndex={-1} aria-label={title}>
  {storageError&&<p role="alert" className="storage-warning">O navegador não salvou suas alterações. Você pode continuar até fechar ou recarregar esta página.</p>}
  {testingLevel?<LevelTest lang={lang} onExit={()=>setTestingLevel(false)} onFinish={lvl=>{
   patch({level:lvl})
   try{localStorage.removeItem(`still:practice-v1:${lang}:mission:0`);localStorage.removeItem(`still:practice-v1:${lang}:solo:0`)}catch{/*ignore*/}
   setTestingLevel(false)
  }}/>:mode!==null?<Mission lang={lang} minutes={c.minutes} mode={mode} step={mode===-1?c.step:mode} onStep={step=>patch({step})} onExit={()=>play(null)} onDone={finish}/>:<>
   {!inStoryChat&&<header>
    <span className="page-title"><img src="/still-mark.svg" width="36" height="36" alt="Still Learning"/><span>{nav[page]}</span></span>
    <div>
     <button aria-haspopup="dialog" title="Idioma de estudo" onClick={()=>show('Idioma')}><Flag lang={lang}/>{names[lang]}<ChevronDown size={16}/></button>
     <button title="Sequência de prática" aria-label={'Abrir diário. Sequência de '+streak+(streak===1?' dia':' dias')} onClick={()=>go(3)}><Flame fill="currentColor" size={22}/>{streak}</button>
     <button aria-label="Abrir menu de configurações" aria-expanded={drawerOpen} onClick={()=>setDrawerOpen(true)}><Menu size={20}/></button>
    </div>
   </header>}

   {page===0&&<>
    <div className="greet"><div><h1>{formatGreeting(name)}</h1><p>Vamos praticar {names[lang].toLowerCase()} hoje?</p></div><button className="plan" aria-haspopup="dialog" onClick={()=>show('Meta diária')}><Clock3 size={18}/> {c.minutes} min por dia <SlidersHorizontal size={16}/></button></div>
    <section className="level-card" aria-label="Identificador de nível">
     <div className="level-card-copy">
      <span className="level-card-kicker"><Sparkles size={14}/> {c.level?'Seu nível atual':'Identificador de nível'}</span>
      <b>{c.level?levelLabels[c.level].short:'Descubra seu nível em 6 etapas'}</b>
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
  <section className="drawer" role="dialog" aria-modal="true" aria-label="Configurações" onClick={e=>e.stopPropagation()}>
   <div className="drawer-top">
    <h2>Configurações</h2>
    <button type="button" className="drawer-close" aria-label="Fechar configurações" onClick={()=>setDrawerOpen(false)}><X size={20}/></button>
   </div>

   <div className="drawer-section">
    <h3><Cloud size={16}/> Conta &amp; Nuvem (Supabase)</h3>
    {session?.user ? <div className="cloud-box">
     <div className="cloud-user">
      <b>{session.user.email}</b>
      <small>{syncState==='syncing'?'Sincronizando…':'Progresso sincronizado na nuvem'}</small>
     </div>
     <button type="button" className="ghost-btn" onClick={()=>signOutCloud()}><LogOut size={16}/> Sair da conta</button>
    </div> : supabaseConfigured ? <form className="cloud-form" onSubmit={handleMagicLink}>
     <p>Entre com seu e-mail para sincronizar vocabulário, histórias e sequência entre dispositivos.</p>
     <input type="email" required placeholder="voce@email.com" value={emailInput} onChange={e=>setEmailInput(e.target.value)}/>
     <button type="submit" className="cta">Enviar link de acesso</button>
     {authNotice&&<small>{authNotice}</small>}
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
  </section>
 </div>}

 <dialog aria-labelledby="dialog-title" ref={dialog} onCancel={()=>show('')}>
  <button aria-label="Fechar" className="close" onClick={()=>show('')}><X/></button>
  {modal==='finish'?<div className="success"><Check size={56}/><h2 id="dialog-title">{c.log[0]?.mode===-1?'Missão concluída!':'Prática concluída!'}</h2><p>Você registrou uma nova atividade no diário de {names[lang].toLowerCase()}.</p><div className="success-actions"><button className="cta" onClick={()=>{show('');go(3)}}>Abrir diário <ArrowRight size={18}/></button><button className="ghost-btn" onClick={()=>{show('');go(0)}}>Voltar para Hoje</button></div></div>:<><h3 id="dialog-title">{modal}</h3><p>{modal==='Idioma'?'Na versão 1.0 o foco está em Inglês. Espanhol chega em breve.':'Escolha quanto tempo quer praticar por dia.'}</p>{modal==='Idioma'?languages:plans}</>}
 </dialog>
 </div>
}

createRoot(document.getElementById('root')!).render(
 <StrictMode>
  <ErrorBoundary>
   <App/>
  </ErrorBoundary>
 </StrictMode>
)
