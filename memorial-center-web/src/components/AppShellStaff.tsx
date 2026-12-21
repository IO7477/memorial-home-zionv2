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
import { NoAccessView } from './StaffRouteGuard'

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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'MZ'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getRoleBadgeStyle(role: StaffRole): React.CSSProperties {
  switch (role) {
    case 'Cashier':
      return {
        backgroundColor: 'var(--color-role-cashier-soft)',
        borderColor: 'var(--color-role-cashier-border)',
        color: 'var(--color-role-cashier)',
      }
    case 'Sales Agent':
      return {
        backgroundColor: 'var(--color-brand-accent-soft)',
        borderColor: 'var(--color-brand-accent)',
        color: 'var(--color-brand-accent-ink)',
      }
    case 'Manager':
      return {
        backgroundColor: 'var(--color-lot-sold-soft)',
        borderColor: 'var(--color-lot-sold-border)',
        color: 'var(--color-lot-sold)',
      }
    case 'Admin':
    default:
      return {
        backgroundColor: 'var(--color-surface-subtle)',
        borderColor: 'var(--color-border-subtle)',
        color: 'var(--color-brand-primary)',
      }
  }
}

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
      <div className="flex items-center gap-2.5 px-1.5">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
          style={{ backgroundColor: 'var(--color-sidebar-surface)' }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
              d="M19 5c-5.5.5-9.5 3.5-11.5 9.5C11.5 14 15.5 11.5 19 5Z"
              style={{ fill: 'var(--color-ink-inverse)' }}
            />
            <path
              d="M7.5 14.5C6.5 17 5 19 5 19"
              style={{ stroke: 'var(--color-brand-accent)' }}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="15.5" cy="8.5" r="2.2" style={{ fill: 'var(--color-brand-accent)' }} />
          </svg>
        </span>
        <div className="min-w-0">
          <span
            className="block text-[17px] leading-tight font-medium"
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
      </div>

      <nav className="flex-1 space-y-1" aria-label="Staff Navigation">
        {visibleNavItems.map(({ to, label, icon: Icon, end }) => {
          if (activeTo !== undefined) {
            const isActive = activeTo === to
            return (
              <div
                key={to}
                className="flex h-[42px] items-center gap-3 rounded-[var(--radius-lg)] px-3.5 text-label-m transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--color-sidebar-active-bg)' : 'transparent',
                  color: isActive ? 'var(--color-ink-inverse)' : 'var(--color-sidebar-ink-muted)',
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </div>
            )
          }

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="flex h-[42px] items-center gap-3 rounded-[var(--radius-lg)] px-3.5 text-label-m transition-colors hover:bg-[var(--color-sidebar-active-bg)]/60"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--color-sidebar-active-bg)' : 'transparent',
                color: isActive ? 'var(--color-ink-inverse)' : 'var(--color-sidebar-ink-muted)',
                fontWeight: isActive ? 600 : 500,
              })}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="space-y-3">
        <div
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] p-3"
          style={{ backgroundColor: 'var(--color-sidebar-surface)' }}
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-label-s font-semibold"
            style={{
              backgroundColor: 'var(--color-brand-accent)',
              color: 'var(--color-brand-primary)',
            }}
            aria-hidden="true"
          >
            {getInitials(userName)}
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <p
              className="truncate text-label-s font-semibold leading-tight"
              style={{ color: 'var(--color-ink-inverse)' }}
            >
              {userName}
            </p>
            <span
              className="inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-none"
              style={getRoleBadgeStyle(role)}
            >
              {role === 'Admin' ? 'Administrator' : `Role: ${role}`}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors hover:bg-[var(--color-sidebar-active-bg)] cursor-pointer"
            style={{ color: 'var(--color-sidebar-ink-muted)' }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <Link
          to="/"
          className="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] py-1.5 text-caption font-medium transition-colors hover:bg-[var(--color-sidebar-surface)]"
          style={{ color: 'var(--color-sidebar-ink-muted)' }}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Customer Site</span>
        </Link>
      </div>
    </aside>
  )
}

export function AppShellStaff() {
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
        Loading staff workspace...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role === 'Customer') {
    return (
      <div
        className="min-h-screen"
        style={{
          backgroundColor: 'var(--color-surface-canvas)',
          color: 'var(--color-ink-primary)',
        }}
      >
        <NoAccessView
          role={user.role}
          pageName="the Staff Portal"
          primaryTo="/account"
          primaryLabel="Back to my account"
          secondaryTo="/?slide=map"
          secondaryLabel="View park map"
        />
      </div>
    )
  }

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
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

      <main className="flex-1 p-5 sm:p-8 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  )
}
