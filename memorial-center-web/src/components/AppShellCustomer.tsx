import { Compass, Home, Map, Shield } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

const CUSTOMER_NAV_ITEMS = [
  { to: '/', label: 'Home', shortLabel: 'Home', icon: Home, end: true },
  { to: '/locator', label: 'Deceased Locator', shortLabel: 'Locator', icon: Compass, end: false },
  { to: '/map', label: 'Lot Map', shortLabel: 'Lot Map', icon: Map, end: false },
] as const

export function AppShellCustomer() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-sm"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-0">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5 group min-w-0">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold tracking-wide"
                style={{
                  backgroundColor: 'var(--color-brand-primary)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--font-display)',
                }}
              >
                Z
              </span>
              <div className="leading-tight min-w-0">
                <span
                  className="block truncate text-base sm:text-lg font-medium tracking-tight"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-brand-primary)',
                  }}
                >
                  Memorial Home Zion
                </span>
                <span
                  className="block truncate text-[10px] sm:text-[11px] uppercase tracking-[0.14em]"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  Botanical Memorial Park
                </span>
              </div>
            </Link>

            <Link
              to="/staff"
              className="sm:hidden inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
                backgroundColor: 'var(--color-surface-card)',
              }}
            >
              <Shield className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-accent)' }} />
              <span>Staff</span>
            </Link>
          </div>

          <nav
            className="flex items-center justify-between sm:justify-end gap-1 sm:gap-2"
            aria-label="Customer Navigation"
          >
            {CUSTOMER_NAV_ITEMS.map(({ to, label, shortLabel, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium transition-colors"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? 'var(--color-surface-subtle)' : 'transparent',
                  color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
                })}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}

            <Link
              to="/staff"
              className="hidden sm:inline-flex ml-2 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
                backgroundColor: 'var(--color-surface-card)',
              }}
            >
              <Shield className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-accent)' }} />
              <span>Staff</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-20 sm:px-6 sm:pt-8">
        <Outlet />
      </main>
    </div>
  )
}
