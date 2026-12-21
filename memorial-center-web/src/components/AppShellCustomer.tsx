import { ArrowRight, Bell, ChevronDown, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'

type CustomerNavSlide = 'home' | 'map' | 'packages'

const NAV_ITEMS: ReadonlyArray<{
  key: CustomerNavSlide
  label: string
  to: string
}> = [
  { key: 'home', label: 'Home', to: '/?slide=home' },
  { key: 'map', label: 'Interactive Map', to: '/?slide=map&tab=browse' },
  { key: 'packages', label: 'Packages', to: '/?slide=packages' },
]

const PHONE_MENU_ITEMS: ReadonlyArray<{
  label: string
  to: string
}> = [
  { label: 'Home', to: '/?slide=home' },
  { label: 'Interactive Map', to: '/?slide=map&tab=browse' },
  { label: 'Find a loved one', to: '/?slide=map&tab=locator' },
  { label: 'Packages', to: '/?slide=packages' },
  { label: 'Visit us', to: '/?slide=visit' },
]

function BrandLogoMark() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border"
      style={{
        backgroundColor: 'var(--color-surface-subtle)',
        borderColor: 'var(--color-border-subtle)',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path
          d="M19 5c-5.5.5-9.5 3.5-11.5 9.5C11.5 14 15.5 11.5 19 5Z"
          style={{ fill: 'var(--color-brand-primary)' }}
        />
        <path
          d="M7.5 14.5C6.5 17 5 19 5 19"
          style={{ stroke: 'var(--color-brand-accent)' }}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="15.5" cy="8.5" r="2" style={{ fill: 'var(--color-brand-accent)' }} />
      </svg>
    </span>
  )
}

export interface CustomerTopNavProps {
  activeKey: CustomerNavSlide
  staffLinkTo?: string
  rightLabel?: string
  className?: string
}

export function CustomerTopNav({
  activeKey,
  staffLinkTo = '/login',
  rightLabel = 'Staff Portal',
  className = '',
}: CustomerTopNavProps) {
  return (
    <header
      className={`h-[72px] shrink-0 border-b backdrop-blur-sm ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-20">
        <Link to="/?slide=home" className="flex items-center gap-2.5 min-w-0">
          <BrandLogoMark />
          <span
            className="truncate text-[19px] font-semibold tracking-tight"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Memorial Home Zion
          </span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-8" aria-label="Customer Navigation">
          {NAV_ITEMS.map(({ key, label, to }) => {
            const isActive = activeKey === key
            return (
              <Link
                key={key}
                to={to}
                aria-current={isActive ? 'page' : undefined}
                className="relative py-2 text-label-m transition-colors whitespace-nowrap"
                style={{
                  fontWeight: isActive ? 600 : 500,
                  color: isActive
                    ? 'var(--color-brand-primary)'
                    : 'var(--color-ink-secondary)',
                }}
              >
                {label}
                {isActive && (
                  <span
                    className="absolute inset-x-1 -bottom-0.5 h-[2px] rounded-full"
                    style={{ backgroundColor: 'var(--color-brand-accent)' }}
                    aria-hidden="true"
                  />
                )}
              </Link>
            )
          })}
        </nav>

        <Link
          to={staffLinkTo}
          className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-md)] border px-3 py-1.5 text-label-s transition-colors hover:bg-[var(--color-surface-subtle)]/60"
          style={{
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
            backgroundColor: 'var(--color-surface-card)',
          }}
        >
          <span>{rightLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
        </Link>
      </div>
    </header>
  )
}

export interface CustomerAccountHeaderProps {
  activeKey: 'account' | 'map'
  userName: string
  notificationCount?: number
  onNotificationsClick?: () => void
  onAccountMenuClick?: () => void
  className?: string
}

export function CustomerAccountHeader({
  activeKey,
  userName,
  notificationCount = 0,
  onNotificationsClick,
  onAccountMenuClick,
  className = '',
}: CustomerAccountHeaderProps) {
  return (
    <header
      className={`h-[72px] shrink-0 border-b ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-20">
        <Link to="/?slide=home" className="flex items-center gap-2.5 min-w-0">
          <BrandLogoMark />
          <span
            className="truncate text-[19px] font-semibold tracking-tight"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Memorial Home Zion
          </span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-8" aria-label="Customer Account Navigation">
          <Link
            to="/?slide=home"
            className="py-2 text-label-m whitespace-nowrap"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Home
          </Link>
          <Link
            to="/?slide=map&tab=browse"
            aria-current={activeKey === 'map' ? 'page' : undefined}
            className="relative py-2 text-label-m whitespace-nowrap"
            style={{
              fontWeight: activeKey === 'map' ? 600 : 500,
              color:
                activeKey === 'map'
                  ? 'var(--color-brand-primary)'
                  : 'var(--color-ink-secondary)',
            }}
          >
            Interactive Map
          </Link>
          <Link
            to="/?slide=packages"
            className="py-2 text-label-m whitespace-nowrap"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Packages
          </Link>
          <Link
            to="/account"
            aria-current={activeKey === 'account' ? 'page' : undefined}
            className="relative py-2 text-label-m whitespace-nowrap"
            style={{
              fontWeight: activeKey === 'account' ? 600 : 500,
              color:
                activeKey === 'account'
                  ? 'var(--color-brand-primary)'
                  : 'var(--color-ink-secondary)',
            }}
          >
            My Account
            {activeKey === 'account' && (
              <span
                className="absolute inset-x-1 -bottom-0.5 h-[2px] rounded-full"
                style={{ backgroundColor: 'var(--color-brand-accent)' }}
                aria-hidden="true"
              />
            )}
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNotificationsClick}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            style={{
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
              backgroundColor: 'var(--color-surface-card)',
            }}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {notificationCount > 0 && (
              <span
                className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--color-brand-accent)',
                  color: 'var(--color-ink-inverse)',
                }}
              >
                {notificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onAccountMenuClick}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border px-3 text-label-s transition-colors hover:bg-[var(--color-surface-subtle)]/60 cursor-pointer"
            style={{
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
              backgroundColor: 'var(--color-surface-card)',
            }}
          >
            <span className="max-w-[120px] truncate">{userName}</span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}

export interface PhoneTopBarProps {
  title?: string
  menuOpen?: boolean
  onMenuClick?: () => void
  className?: string
}

export function PhoneTopBar({
  title = 'Memorial Home Zion',
  menuOpen = false,
  onMenuClick,
  className = '',
}: PhoneTopBarProps) {
  return (
    <header
      className={`flex h-[60px] shrink-0 items-center justify-between border-b px-4 ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <Link to="/?slide=home" className="flex items-center gap-2 min-w-0">
        <BrandLogoMark />
        <span
          className="truncate text-display-s"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          {title}
        </span>
      </Link>

      <button
        type="button"
        onClick={onMenuClick}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
        style={{
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
          backgroundColor: 'var(--color-surface-card)',
        }}
      >
        {menuOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </header>
  )
}

export function AppShellCustomer() {
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false)

  useEffect(() => {
    if (!phoneMenuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPhoneMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phoneMenuOpen])

  const rawSlide = searchParams.get('slide')
  const activeNavKey: CustomerNavSlide =
    rawSlide === 'map' ? 'map' : rawSlide === 'packages' ? 'packages' : 'home'

  const isSignedInCustomer = user?.role === 'Customer'
  const portalTo = isSignedInCustomer ? '/account' : '/login'
  const portalLabel = isSignedInCustomer ? 'My Account' : 'Staff Portal'

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <CustomerTopNav
        activeKey={activeNavKey}
        staffLinkTo={portalTo}
        rightLabel={portalLabel}
        className="hidden md:block sticky top-0 z-30"
      />

      <div className="md:hidden sticky top-0 z-40">
        <PhoneTopBar
          menuOpen={phoneMenuOpen}
          onMenuClick={() => setPhoneMenuOpen((open) => !open)}
        />

        {phoneMenuOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setPhoneMenuOpen(false)}
              className="fixed inset-0 top-[60px] z-40"
              style={{ backgroundColor: 'var(--color-surface-overlay)' }}
            />
            <nav
              aria-label="Mobile Navigation"
              className="absolute inset-x-0 top-[60px] z-50 border-b px-4 py-3 space-y-1"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              {PHONE_MENU_ITEMS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setPhoneMenuOpen(false)}
                  className="flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 text-label-m transition-colors hover:bg-[var(--color-surface-subtle)]"
                  style={{ color: 'var(--color-ink-primary)' }}
                >
                  <span>{item.label}</span>
                </Link>
              ))}
              <div
                className="my-1 h-px"
                style={{ backgroundColor: 'var(--color-border-subtle)' }}
                aria-hidden="true"
              />
              <Link
                to={portalTo}
                onClick={() => setPhoneMenuOpen(false)}
                className="flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 text-label-m font-semibold transition-colors hover:bg-[var(--color-surface-subtle)]"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>{portalLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </nav>
          </>
        )}
      </div>

      <main className="w-full flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
