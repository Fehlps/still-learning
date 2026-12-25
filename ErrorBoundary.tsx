import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

export function ErrorRecoveryCard({ onReload }: { onReload: () => void }) {
  return (
    <div className="app error-boundary-shell" data-theme="Escuro">
      <div className="bg-scene" aria-hidden="true">
        <span className="bg-orb bg-orb-1" />
        <span className="bg-orb bg-orb-2" />
        <span className="bg-grain" />
      </div>
      <section className="error-boundary-card" role="alert">
        <img src="/still-mark.svg" width={48} height={48} alt="Still Learning" />
        <h1>Algo saiu do esperado</h1>
        <p>
          Ocorreu um erro inesperado na tela. Seu progresso salvo permanece protegido — recarregue o aplicativo para continuar.
        </p>
        <button type="button" className="cta" onClick={onReload}>
          <RotateCcw size={18} /> Recarregar aplicativo
        </button>
      </section>
    </div>
  )
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(_error: Error): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Still Learning] Uncaught render error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return <ErrorRecoveryCard onReload={() => window.location.reload()} />
    }
    return this.props.children
  }
}
