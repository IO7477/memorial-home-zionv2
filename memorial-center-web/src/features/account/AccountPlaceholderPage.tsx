import { LogOut, MapPin } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { CustomerAccountHeader } from '../../components/AppShellCustomer'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth/authContext'
import { AccountTabs } from './AccountNav'

export function AccountPlaceholderPage() {
  const { user, isLoading, signOut } = useAuth()
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center text-body-m"
        style={{
          backgroundColor: 'var(--color-surface-canvas)',
          color: 'var(--color-ink-secondary)',
        }}
      >
        Loading your account…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'Customer') {
    return <Navigate to="/staff" replace />
  }

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <CustomerAccountHeader
        activeKey="account"
        userName={user.name}
        onAccountMenuClick={() => void handleSignOut()}
      />

      <div className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
              Lot Owner Account
            </p>
            <h1 className="mt-1 text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
              {user.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/?slide=map">
              <Button
                kind="secondary"
                leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
              >
                View Park Map
              </Button>
            </Link>
            <Button
              kind="ghost"
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              onClick={() => void handleSignOut()}
            >
              Sign out
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <AccountTabs active="overview" onSelect={() => undefined} />
        </div>

        <section
          className="rounded-[var(--radius-xl)] border p-8 space-y-2"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
            Customer account workspace is coming in Phase 3
          </h2>
          <p className="text-body-s max-w-2xl" style={{ color: 'var(--color-ink-secondary)' }}>
            Your sign-in is active. In Phase 3 this space will display your owned lots,
            installment payment schedule, Official Receipts, active holds, and profile
            settings.
          </p>
        </section>
      </div>
    </div>
  )
}
