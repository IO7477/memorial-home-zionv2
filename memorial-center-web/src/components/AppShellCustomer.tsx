import { useEffect, useState } from 'react'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { SignedInCustomerHeader } from '../features/account/SignedInCustomerHeader'
import { useAuth } from '../features/auth/authContext'
import { BrandMark } from './BrandMark'
import { PhoneTopBar } from './PhoneTopBar'

type CustomerNavSlide = 'home' | 'map' | 'packages'

const NAV_ITEMS: ReadonlyArray<{
  key: CustomerNavSlide
  label: string
  to: string
}> = [
  { key: 'home', label: 'Home', to: '/home?slide=home' },
  { key: 'map', label: 'Interactive Map', to: '/home?slide=map&tab=browse' },
  { key: 'packages', label: 'Packages', to: '/home?slide=packages' },
]

const PHONE_MENU_ITEMS: ReadonlyArray<{
  label: string
  to: string
}> = [
  { label: 'Home', to: '/home?slide=home' },
  { label: 'Interactive Map', to: '/home?slide=map&tab=browse' },
  { label: 'Find a loved one', to: '/home?slide=map&tab=locator' },
  { label: 'Packages', to: '/home?slide=packages' },
  { label: 'Visit us', to: '/home?slide=visit' },
]


export interface CustomerTopNavProps {
  activeKey: CustomerNavSlide
  className?: string
}

export function CustomerTopNav({
  activeKey,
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
        <Link to="/home?slide=home" className="flex items-center gap-2.5 min-w-0">
          <BrandMark size={32} />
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
          to="/login"
          className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-md)] border px-3 py-1.5 text-label-s transition-colors hover:bg-[var(--color-surface-subtle)]/60"
          style={{
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
            backgroundColor: 'var(--color-surface-card)',
          }}
        >
          <span>Staff Portal</span>
        </Link>
      </div>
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

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      {isSignedInCustomer ? (
        // Signed-in customers keep their account header on the park pages too.
        <SignedInCustomerHeader accountLinksInMenu />
      ) : (
        <>
          <CustomerTopNav
            activeKey={activeNavKey}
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
                    to="/login"
                    onClick={() => setPhoneMenuOpen(false)}
                    className="flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 text-label-m font-semibold transition-colors hover:bg-[var(--color-surface-subtle)]"
                    style={{ color: 'var(--color-brand-primary)' }}
                  >
                    <span>Staff Portal</span>
                  </Link>
                </nav>
              </>
            )}
          </div>
        </>
      )}

      <main className="w-full flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
