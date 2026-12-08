import { useAuth } from '../features/auth/authContext'

interface RouteStubProps {
  title: string
  portal: 'Customer Portal' | 'Staff Portal'
  description: string
}

export function RouteStub({ title, portal, description }: RouteStubProps) {
  const { user, isLoading } = useAuth()

  return (
    <section
      className="rounded-xl border p-6 sm:p-8 shadow-xs"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className="text-xs font-medium uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          {portal}
        </span>
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
          style={{
            backgroundColor: 'var(--color-brand-accent-soft)',
            color: 'var(--color-ink-primary)',
          }}
        >
          Active Role: {isLoading ? 'Loading…' : (user?.role ?? 'Signed Out')}
        </span>
      </div>

      <h1
        className="mt-3 text-2xl sm:text-3xl font-medium"
        style={{
          fontFamily: 'var(--font-display)',
          color: 'var(--color-ink-primary)',
        }}
      >
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
        {description}
      </p>
    </section>
  )
}
