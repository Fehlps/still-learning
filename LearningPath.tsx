import {ArrowRight, Check, Layers, LockKeyhole, MessageSquareText, Mic, RotateCcw} from 'lucide-react'
import './path.css'

type Props = {
  steps: string[]
  current: number
  completed: boolean
  label: string
  onStart: () => void
}

const stepDescriptions = [
  'Revise palavras novas e devidas com áudio e contexto.',
  'Monte frases com as palavras do seu vocabulário.',
  'Ouça o modelo, grave e avalie sua pronúncia.',
]
const stepIcons = [Layers, MessageSquareText, Mic]

export default function LearningPath({steps,current,completed,label,onStart}:Props) {
  const count = completed ? steps.length : current
  const pct = Math.round((count / steps.length) * 100)

  return <section className="hero trail" aria-labelledby="trail-title">
    <div className="trail-head">
      <div>
        <h2 id="trail-title">{completed ? 'Missão concluída' : 'Missão do dia'}</h2>
        <p className="trail-sub">Três etapas curtas para praticar todos os dias.</p>
      </div>
      <span className="trail-badge">{count} de {steps.length}</span>
    </div>

    <div className="trail-progress" aria-hidden="true">
      <span style={{width: `${pct}%`}}/>
    </div>

    <ol className="trail-deck">
      {steps.map((name,i)=>{
        const active = i===current
        const repeatCard = completed && i===0
        const passed = !repeatCard && i<count
        const Icon = stepIcons[i] ?? Layers
        const StatusIcon = repeatCard ? RotateCcw : passed ? Check : active ? ArrowRight : LockKeyhole
        const statusText = repeatCard ? 'Pronta para repetir' : passed ? 'Concluída' : active ? `Etapa ${i+1}` : 'Bloqueada'
        return <li key={name} className={repeatCard || active ? 'active' : passed ? 'passed' : 'locked'}>
          <button type="button" className="trail-step" disabled={!active} onClick={onStart}
            aria-current={active?'step':undefined}
            aria-label={active?`${name}: ${label}`:`${name}${passed?' concluída':' bloqueada'}`}>
            <div className="trail-card-top">
              <span className="trail-icon"><Icon size={18}/></span>
              <span className="trail-status">
                {statusText}
              </span>
            </div>
            <div className="trail-card-body">
              <b>{name}</b>
              <small>{stepDescriptions[i]}</small>
            </div>
            <div className="trail-card-foot">
              <span>{active ? label : passed ? 'Feito hoje' : 'Complete a anterior'}</span>
              <StatusIcon size={16}/>
            </div>
          </button>
        </li>
      })}
    </ol>
  </section>
}
