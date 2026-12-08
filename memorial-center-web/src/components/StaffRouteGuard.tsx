import { ArrowLeft, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import { hasStaffAccess, type StaffRole } from '../features/staff/staffPermissions'

interface StaffRouteGuardProps {
  allowedRoles: StaffRole[]
  children: ReactNode
}

export function StaffRouteGuard({ allowedRoles, children }: StaffRouteGuardProps) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div
        className="flex min-h-[240px] items-center justify-center text-sm"
        style={{ color: 'var(--color-ink-secondary)' }}
      >
        Verifying staff permissions…
      </div>
    )
  }

  if (!user || user.role === 'Customer') {
    return <Navigate to="/staff/login" replace />
  }

  if (!hasStaffAccess(user.role, allowedRoles)) {
    return (
      <section
        role="alert"
        className="mx-auto max-w-lg rounded-2xl border p-6 sm:p-8 shadow-xs"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: '#FBECEB',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span
              className="block text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-status-maintenance)' }}
            >
              Access Restricted
            </span>
            <h1
              className="text-xl font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              Permission Required
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
          Your current role (
          <strong style={{ color: 'var(--color-ink-primary)' }}>{user.role}</strong>) does not have
          permission to access this section.
        </p>

        <div className="mt-5">
          <Link
            to="/staff"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--color-brand-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </section>
    )
  }

  return <>{children}</>
}
