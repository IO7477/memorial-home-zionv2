import {
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Trees,
} from 'lucide-react'
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import {
  hasStaffAccess,
  STAFF_ROUTE_PERMISSIONS,
  type StaffRole,
} from '../features/staff/staffPermissions'

interface StaffNavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  roles: StaffRole[]
}

const STAFF_NAV_ITEMS: StaffNavItem[] = [
  {
    to: '/staff',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    roles: STAFF_ROUTE_PERMISSIONS.dashboard,
  },
  {
    to: '/staff/map',
    label: 'Map Editor',
    icon: MapPin,
    roles: STAFF_ROUTE_PERMISSIONS.map,
  },
  {
    to: '/staff/inquiries',
    label: 'Inquiry Queue',
    icon: MessageSquare,
    roles: STAFF_ROUTE_PERMISSIONS.inquiries,
  },
  {
    to: '/staff/payments',
    label: 'Payments',
    icon: CreditCard,
    roles: STAFF_ROUTE_PERMISSIONS.payments,
  },
  {
    to: '/staff/lots',
    label: 'Lot Registry',
    icon: Trees,
    roles: STAFF_ROUTE_PERMISSIONS.lots,
  },
  {
    to: '/staff/deceased',
    label: 'Deceased Registry',
    icon: FileText,
    roles: STAFF_ROUTE_PERMISSIONS.deceased,
  },
]

export function AppShellStaff() {
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center text-sm"
        style={{
          backgroundColor: 'var(--color-surface-canvas)',
          color: 'var(--color-ink-secondary)',
        }}
      >
        Loading staff workspace...
      </div>
    )
  }

  if (!user || user.role === 'Customer') {
    return <Navigate to="/staff/login" replace />
  }

  const visibleNavItems = STAFF_NAV_ITEMS.filter((item) =>
    hasStaffAccess(user.role, item.roles),
  )

  async function handleLogout() {
    await logout()
    navigate('/staff/login')
  }

  return (
    <div
      className="flex min-h-screen"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <aside
        className="flex w-64 shrink-0 flex-col border-r"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div
          className="border-b px-5 py-4"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <span
            className="block text-base font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-brand-primary)',
            }}
          >
            Memorial Home Zion
          </span>
          <span
            className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.12em]"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Staff Operations Portal
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Staff Navigation">
          {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--color-surface-subtle)' : 'transparent',
                color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
              })}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div
          className="border-t p-4 space-y-3"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <div>
            <p className="text-xs font-medium truncate" style={{ color: 'var(--color-ink-primary)' }}>
              {user.name}
            </p>
            <span
              className="mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--color-brand-accent-soft)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {user.role}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Customer Site</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer"
              style={{
                color: 'var(--color-ink-secondary)',
                backgroundColor: 'var(--color-surface-canvas)',
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-5 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  )
}
