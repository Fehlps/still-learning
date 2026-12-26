import { useEffect, useState } from 'react'
import { Download, Share, PlusSquare, Smartphone, X, Check } from 'lucide-react'
import {
  detectInstallPlatform,
  dismissInstallBanner,
  isInstallDismissed,
  isStandaloneDisplay,
  type InstallPlatform,
} from './install'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => isStandaloneDisplay())
  const [dismissed, setDismissed] = useState(() => isInstallDismissed())
  const [guideOpen, setGuideOpen] = useState(false)

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
      setGuideOpen(false)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const platform: InstallPlatform = detectInstallPlatform(
    typeof navigator !== 'undefined' ? navigator.userAgent : '',
    installed,
    deferredPrompt !== null,
    typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
  )

  async function triggerInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      try {
        const choice = await deferredPrompt.userChoice
        if (choice.outcome === 'accepted') {
          setInstalled(true)
        }
      } finally {
        setDeferredPrompt(null)
      }
      return
    }
    setGuideOpen(true)
  }

  function dismiss() {
    dismissInstallBanner()
    setDismissed(true)
  }

  const showHomeBanner =
    !installed &&
    !dismissed &&
    (platform === 'native' || platform === 'ios' || platform === 'android-manual')

  return {
    platform,
    installed,
    showHomeBanner,
    guideOpen,
    setGuideOpen,
    triggerInstall,
    dismiss,
  }
}

export function InstallBanner({
  platform,
  onInstall,
  onDismiss,
}: {
  platform: InstallPlatform
  onInstall: () => void
  onDismiss: () => void
}) {
  const title =
    platform === 'ios'
      ? 'Instalar no iPhone'
      : platform === 'native'
        ? 'Instalar aplicativo'
        : 'Instalar no Android'
  const subtitle =
    platform === 'ios'
      ? 'Adicione o Still Learning à Tela de Início para abrir em tela cheia.'
      : 'Tenha o Still Learning como app direto na tela inicial do seu celular.'

  return (
    <section className="install-card" aria-label="Instalar aplicativo">
      <div className="install-card-head">
        <div className="install-card-copy">
          <span className="install-card-kicker">
            <Smartphone size={14} aria-hidden="true" /> App no celular
          </span>
          <b>{title}</b>
          <small>{subtitle}</small>
        </div>
        <button
          type="button"
          className="install-close"
          aria-label="Dispensar aviso de instalação"
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      </div>
      <button type="button" className="install-cta" onClick={onInstall}>
        <Download size={16} aria-hidden="true" />
        {platform === 'ios' ? 'Ver como instalar no iOS' : 'Instalar agora'}
      </button>
    </section>
  )
}

export function InstallGuideModal({
  platform,
  onClose,
}: {
  platform: InstallPlatform
  onClose: () => void
}) {
  const isIos = platform === 'ios'
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <section
        className="drawer install-guide"
        role="dialog"
        aria-modal="true"
        aria-label="Como instalar o Still Learning"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-top">
          <h2>{isIos ? 'Instalar no iPhone / iPad' : 'Instalar no celular'}</h2>
          <button type="button" className="drawer-close" aria-label="Fechar instruções" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {isIos ? (
          <ol className="install-steps">
            <li>
              <span className="install-step-icon"><Smartphone size={18} aria-hidden="true" /></span>
              <div>
                <b>1. Abra no Safari</b>
                <small>Se abriu pelo WhatsApp ou outro app, toque no ícone da bússola para abrir no Safari.</small>
              </div>
            </li>
            <li>
              <span className="install-step-icon"><Share size={18} aria-hidden="true" /></span>
              <div>
                <b>2. Toque em Compartilhar</b>
                <small>Na barra inferior do Safari, toque em <strong>•••</strong> e depois em <strong>Compartilhar</strong> (ou direto no ícone de quadrado com seta para cima).</small>
              </div>
            </li>
            <li>
              <span className="install-step-icon"><PlusSquare size={18} aria-hidden="true" /></span>
              <div>
                <b>3. Adicionar à Tela de Início</b>
                <small>Toque em <strong>Mais</strong> (ou role o menu), escolha “Adicionar à Tela de Início” e confirme em “Adicionar”.</small>
              </div>
            </li>
          </ol>
        ) : (
          <ol className="install-steps">
            <li>
              <span className="install-step-icon"><Smartphone size={18} aria-hidden="true" /></span>
              <div>
                <b>1. Abra o menu do navegador</b>
                <small>No Chrome (Android) ou Edge, toque nos três pontos (⋮) no canto superior direito.</small>
              </div>
            </li>
            <li>
              <span className="install-step-icon"><Download size={18} aria-hidden="true" /></span>
              <div>
                <b>2. Instalar aplicativo</b>
                <small>Toque em “Instalar aplicativo” ou “Adicionar à tela inicial” e confirme.</small>
              </div>
            </li>
          </ol>
        )}

        <button type="button" className="cta" onClick={onClose}>
          <Check size={16} aria-hidden="true" /> Entendi
        </button>
      </section>
    </div>
  )
}
