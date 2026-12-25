import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ErrorBoundary, { ErrorRecoveryCard } from './ErrorBoundary'

describe('ErrorBoundary', () => {
  it('derives error state when a child throws', () => {
    expect(ErrorBoundary.getDerivedStateFromError(new Error('Crash'))).toEqual({
      hasError: true,
    })
  })

  it('renders children normally when no error occurred', () => {
    const html = renderToStaticMarkup(
      <ErrorBoundary>
        <p>Conteúdo normal</p>
      </ErrorBoundary>
    )
    expect(html).toContain('Conteúdo normal')
  })

  it('renders a Dark Carbon Glass recovery card with reload button', () => {
    const html = renderToStaticMarkup(<ErrorRecoveryCard onReload={() => {}} />)
    expect(html).toContain('role="alert"')
    expect(html).toContain('Recarregar aplicativo')
    expect(html).toContain('error-boundary')
  })
})
