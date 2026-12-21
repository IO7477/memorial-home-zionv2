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

export interface StaffSidebarProps {
  role: StaffRole
  userName: string
  onLogout?: () => void
  /** Optional static active key for showcase/preview rendering outside nested routes. */
  activeTo?: string
  className?: string
}

export function StaffSidebar({
  role,
  userName,
  onLogout,
  activeTo,
  className = '',
}: StaffSidebarProps) {
  const visibleNavItems = STAFF_NAV_ITEMS.filter((item) =>
    hasStaffAccess(role, item.roles),
  )

  return (
    <aside
      className={`flex w-[264px] shrink-0 flex-col gap-7 px-5 pt-7 pb-6 ${className}`}
      style={{
        backgroundColor: 'var(--color-brand-primary)',
        color: 'var(--color-ink-inverse)',
      }}
    >
      <div className="space-y-1 px-1">
        <span
          className="block text-[17px] leading-6 font-medium"
          style={{
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink-inverse)',
          }}
        >
          Mt. Zion
        </span>
        <span
          className="block text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-brand-accent)' }}
        >
          Staff Portal
        </span>
      </div>

      <nav className="flex-1 space-y-1" aria-label="Staff Navigation">
        {visibleNavItems.map(({ to, label, icon: Icon, end }) => {
          if (activeTo !== undefined) {
            const isActive = activeTo === to
            return (
              <div
                key={to}
                className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-label-m transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--color-sidebar-active-bg)' : 'transparent',
                  color: isActive ? 'var(--color-ink-inverse)' : 'var(--color-sidebar-ink-muted)',
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </div>
            )
          }

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-label-m transition-colors hover:bg-[var(--color-sidebar-active-bg)]/60"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--color-sidebar-active-bg)' : 'transparent',
                color: isActive ? 'var(--color-ink-inverse)' : 'var(--color-sidebar-ink-muted)',
                fontWeight: isActive ? 600 : 500,
              })}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div
        className="space-y-3 border-t pt-4"
        style={{ borderColor: 'var(--color-sidebar-active-bg)' }}
      >
        <div className="px-1">
          <p
            className="text-label-s truncate"
            style={{ color: 'var(--color-ink-inverse)' }}
          >
            {userName}
          </p>
          <span
            className="mt-1 inline-flex rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--color-sidebar-active-bg)',
              color: 'var(--color-brand-accent)',
            }}
          >
            Role: {role}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-label-s hover:underline"
            style={{ color: 'var(--color-sidebar-ink-muted)' }}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Customer Site</span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 py-1 text-label-s transition-colors hover:bg-[var(--color-sidebar-active-bg)] cursor-pointer"
            style={{ color: 'var(--color-ink-inverse)' }}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

export function AppShellStaff() {
  const { user, isLoading, logout } = useAuth()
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
        Loading staff workspace...
      </div>
    )
  }

  if (!user || user.role === 'Customer') {
    return <Navigate to="/staff/login" replace />
  }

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
      <StaffSidebar
        role={user.role}
        userName={user.name}
        onLogout={() => void handleLogout()}
      />

      <main className="flex-1 p-4 sm:p-6 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  )
}
