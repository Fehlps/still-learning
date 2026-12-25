import {ArrowLeft,Layers,MessageSquareText,Mic} from 'lucide-react'
import './mission.css'
import Cards from './Cards'
import Phrases from './Phrases'
import Speaking from './Speaking'
import {missionSizesForGoal} from './lessons'

type Props = {
  lang:'en'|'es'
  minutes:number
  mode:number
  step:number
  onStep:(step:number)=>void
  onExit:()=>void
  onDone:()=>void
}

export const skills = ['Vocabulário','Frases','Fala']
export const icons = [Layers,MessageSquareText,Mic]
const exercises = [Cards,Phrases,Speaking]

export default function Mission({lang,minutes,mode,step,onStep,onExit,onDone}:Props){
  const guided = mode===-1
  const final = step===skills.length-1
  const Exercise = exercises[step]
  const Icon = icons[step]
  const sizes = missionSizesForGoal(minutes)
  const sessionSize = [sizes.cards, sizes.phrases, sizes.speaking][step]
  const key = ['still','practice-v1',lang,guided?'mission':'solo',step].join(':')
  function advance(){
    if(!guided || final) return onDone()
    onStep(step+1)
    onExit()
  }
  const kicker = <div className="slm-kicker"><Icon/>{guided && (step+1)+' de '+skills.length+' · '}{skills[step]}</div>

  return <section className="slm" aria-label={skills[step]}>
    <div className="slm-top">
      <button type="button" onClick={onExit}><ArrowLeft/>Voltar</button>
      <span>{guided?'Missão':'Treino'} · {lang==='en'?'Inglês':'Espanhol'} · Meta de {minutes} min</span>
    </div>
    {guided && <div className="slm-track" aria-hidden>{skills.map((name,i)=>
      <i key={name} className={i<=step?'slm-active':''}/>
    )}</div>}
    <article className="slm-shell">
      <Exercise key={key} lang={lang} storageKey={key} sessionSize={sessionSize} onDone={advance} kicker={kicker}
        label={!guided?'Concluir treino':final?'Concluir missão':'Continuar'}/>
    </article>
  </section>
}
