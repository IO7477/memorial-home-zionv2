import { Shield } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Button } from './ui/Button'
import { useAuth } from '../features/auth/authContext'
import { hasStaffAccess, type StaffRole } from '../features/staff/staffPermissions'

interface StaffRouteGuardProps {
  allowedRoles: StaffRole[]
  pageName?: string
  children: ReactNode
}

function getRoleAccessCopy(role: string, pageName: string): string {
  switch (role) {
    case 'Cashier':
      return `${pageName} is for Admins and Managers. Cashiers can record payments and view the park map. If you need this page, ask your Manager.`
    case 'Sales Agent':
      return `${pageName} is not included in the Sales Agent role. You can manage inquiries and update lot availability on the park map. If you need this page, ask your Manager.`
    case 'Customer':
      return `${pageName} is part of the Mt. Zion staff portal and is restricted to park personnel.`
    default:
      return `Your current role (${role}) does not have access to ${pageName}. If you need this page, ask your Administrator.`
  }
}

export function NoAccessView({
  role,
  pageName = 'this page',
  primaryTo = '/staff',
  primaryLabel = 'Back to dashboard',
  secondaryTo = '/staff/map',
  secondaryLabel = 'View park map',
}: {
  role: string
  pageName?: string
  primaryTo?: string
  primaryLabel?: string
  secondaryTo?: string
  secondaryLabel?: string
}) {
  return (
    <div className="flex min-h-[calc(100vh-80px)] w-full items-center justify-center p-4">
      <section
        role="alert"
        className="flex w-full max-w-[520px] flex-col items-center gap-3 rounded-[var(--radius-xl)] border p-10 text-center"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <span
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            color: 'var(--color-brand-primary)',
          }}
          aria-hidden="true"
        >
          <Shield className="h-6 w-6" />
        </span>

        <h1
          className="text-display-s"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          You don’t have access to {pageName}
        </h1>

        <p
          className="text-body-s leading-relaxed"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          {getRoleAccessCopy(role, pageName)}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link to={secondaryTo}>
            <Button kind="secondary">{secondaryLabel}</Button>
          </Link>
          <Link to={primaryTo}>
            <Button kind="primary">{primaryLabel}</Button>
          </Link>
        </div>
      </section>
    </div>
  )
}

export function StaffRouteGuard({
  allowedRoles,
  pageName = 'this page',
  children,
}: StaffRouteGuardProps) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div
        className="flex min-h-[240px] items-center justify-center text-body-s"
        style={{ color: 'var(--color-ink-secondary)' }}
      >
        Verifying staff permissions…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role === 'Customer') {
    return (
      <NoAccessView
        role={user.role}
        pageName={pageName}
        primaryTo="/account"
        primaryLabel="Back to my account"
        secondaryTo="/home?slide=map"
        secondaryLabel="View park map"
      />
    )
  }

  if (!hasStaffAccess(user.role, allowedRoles)) {
    return <NoAccessView role={user.role} pageName={pageName} />
  }

  return <>{children}</>
}
