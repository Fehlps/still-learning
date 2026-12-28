import { useEffect, useState } from 'react'
import { Bell, BellOff, Smartphone, AlertTriangle, Send, Pause, RefreshCw } from 'lucide-react'
import {
  computeNextReminderMs,
  disableReminders,
  enableReminders,
  formatCountdown,
  getCurrentReminderState,
  readReminderSettings,
  triggerTestReminder,
  type ReminderSettings,
  type ReminderState,
} from './reminders'

export default function ReminderSection({
  streak,
  minutes,
  lastCompletedDay,
  today,
  onOpenInstallGuide,
}: {
  streak: number
  minutes: number
  lastCompletedDay: string | null
  today: string
  onOpenInstallGuide: () => void
}) {
  const [settings, setSettings] = useState<ReminderSettings>(() => readReminderSettings())
  const [state, setState] = useState<ReminderState>(() => getCurrentReminderState(readReminderSettings().enabled))
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (state !== 'active') return
    const id = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [state])

  async function handleEnable() {
    setBusy(true)
    setNotice('')
    try {
      const res = await enableReminders({ streak, minutes, lastCompletedDay })
      setSettings(res.settings)
      setState(res.state)
      if (res.ok) {
        setNow(Date.now())
        setNotice('Lembretes de 12 em 12 horas ativados.')
      } else if (res.error) {
        setNotice(res.error)
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleDisable() {
    setBusy(true)
    setNotice('')
    try {
      const next = await disableReminders()
      setSettings(next)
      setState(getCurrentReminderState(false))
      setNotice('Lembretes pausados.')
    } finally {
      setBusy(false)
    }
  }

  async function handleTest() {
    setBusy(true)
    setNotice('')
    try {
      const res = await triggerTestReminder({ streak, minutes })
      if (res.ok) {
        setNotice(
          res.via === 'push'
            ? 'Notificação push de teste enviada para este dispositivo.'
            : 'Aviso de teste exibido neste dispositivo.',
        )
      } else {
        setNotice(res.error || 'Não foi possível enviar o aviso de teste.')
      }
    } finally {
      setBusy(false)
    }
  }

  function handleRecheck() {
    setNotice('')
    const current = getCurrentReminderState(settings.enabled)
    setState(current)
  }

  const countdown = formatCountdown(
    computeNextReminderMs({
      lastCompletedDay,
      today,
      lastNotifiedAt: settings.lastNotifiedAt,
      nextReminderAt: settings.nextReminderAt,
      now,
    }),
  )

  return (
    <div className="drawer-section">
      <h3>
        <Bell size={16} aria-hidden="true" /> Lembretes de ofensiva
      </h3>
      <div className="reminder-box">
        <div className="reminder-head">
          <b>Ciclo de 12 em 12 horas</b>
          {state === 'active' && <span className="reminder-pill on">Ativo · 12h</span>}
          {state === 'off' && <span className="reminder-pill">Desativado</span>}
          {state === 'ios-install-required' && <span className="reminder-pill ios">Instale no iPhone</span>}
          {state === 'blocked' && <span className="reminder-pill blocked">Bloqueado</span>}
          {state === 'unsupported' && <span className="reminder-pill">Indisponível</span>}
        </div>

        {state === 'off' && (
          <>
            <p className="reminder-copy">
              Receba um aviso a cada <b>12 horas</b> enquanto sua Missão Diária estiver pendente.
            </p>
            <button type="button" className="cta reminder-primary" disabled={busy} onClick={handleEnable}>
              <Bell size={16} aria-hidden="true" /> {busy ? 'Ativando…' : 'Ativar lembretes (12h)'}
            </button>
          </>
        )}

        {state === 'active' && (
          <>
            <p className="reminder-copy">
              Próximo lembrete em <b>{countdown}</b> (pula automaticamente se você já praticou hoje).
            </p>
            <div className="reminder-actions">
              <button type="button" className="install-cta" disabled={busy} onClick={handleTest}>
                <Send size={15} aria-hidden="true" /> Testar aviso
              </button>
              <button type="button" className="ghost-btn" disabled={busy} onClick={handleDisable}>
                <Pause size={15} aria-hidden="true" /> Pausar
              </button>
            </div>
          </>
        )}

        {state === 'ios-install-required' && (
          <>
            <p className="reminder-copy">
              No iOS, notificações só funcionam com o <b>Still Learning</b> salvo na Tela de Início.
            </p>
            <button type="button" className="install-cta" onClick={onOpenInstallGuide}>
              <Smartphone size={15} aria-hidden="true" /> Ver como instalar
            </button>
          </>
        )}

        {state === 'blocked' && (
          <>
            <p className="reminder-copy">
              <AlertTriangle size={14} aria-hidden="true" /> As notificações foram bloqueadas no navegador. Libere nas configurações do aparelho para reativar.
            </p>
            <button type="button" className="ghost-btn" onClick={handleRecheck}>
              <RefreshCw size={15} aria-hidden="true" /> Verificar novamente
            </button>
          </>
        )}

        {state === 'unsupported' && (
          <p className="reminder-copy">
            <BellOff size={14} aria-hidden="true" /> Este navegador não suporta notificações push.
          </p>
        )}

        {notice && <small className="reminder-notice" role="status">{notice}</small>}
      </div>
    </div>
  )
}
