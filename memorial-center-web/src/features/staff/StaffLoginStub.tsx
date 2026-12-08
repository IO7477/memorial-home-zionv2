import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { UserRole } from '../../types/schemas'
import { useAuth } from '../auth/authContext'

const STAFF_DEMO_ROLES: Exclude<UserRole, 'Customer'>[] = [
  'Admin',
  'Manager',
  'Sales Agent',
  'Cashier',
]

export function StaffLoginStub() {
  const { user, isSwitching, loginAsDemoRole } = useAuth()
  const navigate = useNavigate()

  async function handleSelectRole(role: Exclude<UserRole, 'Customer'>) {
    await loginAsDemoRole(role)
    navigate('/staff')
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border p-6 sm:p-8 shadow-xs"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em]" style={{ color: 'var(--color-brand-primary)' }}>
          <ShieldCheck className="h-4 w-4" style={{ color: 'var(--color-brand-accent)' }} />
          <span>Staff Portal</span>
        </div>

        <h1
          className="mt-2 text-2xl font-medium"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Staff Sign In
        </h1>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
          Current active role: <strong style={{ color: 'var(--color-ink-primary)' }}>{user?.role ?? 'Signed Out'}</strong>.
          Select a demo staff role below to enter the Staff Portal.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {STAFF_DEMO_ROLES.map((role) => (
            <button
              key={role}
              type="button"
              disabled={isSwitching}
              onClick={() => void handleSelectRole(role)}
              className="rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Customer Portal</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
