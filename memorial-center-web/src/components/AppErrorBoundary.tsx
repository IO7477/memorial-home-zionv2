import { Component, type ErrorInfo, type ReactNode } from 'react'
import { resetDemoData } from '../services/storage'

interface State {
  error: Error | null
  resetting: boolean
}

/**
 * Last line of defence: without it, any render error unmounts the whole app and leaves a
 * blank page. Shows what went wrong, and lets the person reload or reset the demo data
 * saved in this browser (the usual cure when stored data no longer fits the app).
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, resetting: false }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Memorial Home Zion crashed:', error, info.componentStack)
  }

  private handleReset = async () => {
    this.setState({ resetting: true })
    try {
      await resetDemoData()
    } finally {
      window.location.assign('/login')
    }
  }

  render() {
    const { error, resetting } = this.state
    if (!error) return this.props.children

    return (
      <main
        className="flex min-h-screen items-center justify-center p-6"
        style={{ backgroundColor: 'var(--color-surface-canvas)' }}
      >
        <section
          role="alert"
          className="w-full max-w-[560px] space-y-4 rounded-[var(--radius-xl)] border p-8"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h1 className="text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
            This page couldn’t load
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Something went wrong while showing this page. Try reloading. If it happens again, reset
            the demo data saved in this browser — this signs you out and restores the sample records.
          </p>
          <pre
            className="max-h-40 overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] p-3 text-mono-s"
            style={{ backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-status-error)' }}
          >
            {error.name}: {error.message}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-[var(--radius-md)] px-4 py-2 text-label-m font-semibold text-white"
              style={{ backgroundColor: 'var(--color-brand-primary)' }}
            >
              Reload page
            </button>
            <button
              type="button"
              disabled={resetting}
              onClick={() => void this.handleReset()}
              className="rounded-[var(--radius-md)] border px-4 py-2 text-label-m font-semibold disabled:opacity-60"
              style={{ borderColor: 'var(--color-border-subtle)', color: 'var(--color-ink-primary)' }}
            >
              {resetting ? 'Resetting…' : 'Reset demo data'}
            </button>
          </div>
        </section>
      </main>
    )
  }
}
