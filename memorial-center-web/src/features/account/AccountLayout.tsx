import { useQuery } from '@tanstack/react-query'
import { Bell, LogOut, User as UserIcon, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CustomerAccountHeader, PhoneTopBar } from '../../components/AppShellCustomer'
import { accountService } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { AccountTabs, PhoneAccountTabBar, type AccountTabKey } from './AccountNav'
import { formatDateLong } from './accountFormat'

const TAB_ROUTES: Record<AccountTabKey, string> = {
  overview: '/account',
  lots: '/account/lots',
  payments: '/account/payments',
  holds: '/account/holds',
  profile: '/account/profile',
}

function getActiveTab(pathname: string): AccountTabKey {
  if (pathname.startsWith('/account/lots')) return 'lots'
  if (pathname.startsWith('/account/payments')) return 'payments'
  if (pathname.startsWith('/account/holds')) return 'holds'
  if (pathname.startsWith('/account/profile')) return 'profile'
  return 'overview'
}

export function AccountLayout() {
  const { user, isLoading, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const headerRef = useRef<HTMLDivElement | null>(null)

  const overviewQuery = useQuery({
    queryKey: ['account', 'overview', user?.id],
    queryFn: () => accountService.getOverview(),
    enabled: user?.role === 'Customer',
  })

  useEffect(() => {
    if (!notifOpen && !accountMenuOpen && !phoneMenuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setAccountMenuOpen(false)
        setPhoneMenuOpen(false)
      }
    }
    function onClick(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
        setAccountMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onClick)
    }
  }, [notifOpen, accountMenuOpen, phoneMenuOpen])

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

  const activeTab = getActiveTab(location.pathname)
  const activeHold = overviewQuery.data?.activeHold ?? null
  const overdueCount = overviewQuery.data?.primaryPlanTotals?.overdueInstallments.length ?? 0
  const notificationCount = (activeHold ? 1 : 0) + (overdueCount > 0 ? 1 : 0)

  async function handleSignOut() {
    setAccountMenuOpen(false)
    setPhoneMenuOpen(false)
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
      {/* Desktop Header + Popovers */}
      <div ref={headerRef} className="hidden md:block sticky top-0 z-30 relative">
        <CustomerAccountHeader
          activeKey="account"
          userName={user.name}
          notificationCount={notificationCount}
          onNotificationsClick={() => {
            setNotifOpen((prev) => !prev)
            setAccountMenuOpen(false)
          }}
          onAccountMenuClick={() => {
            setAccountMenuOpen((prev) => !prev)
            setNotifOpen(false)
          }}
        />

        {notifOpen && (
          <div
            role="dialog"
            aria-label="Account notifications"
            className="absolute right-20 top-[68px] z-50 w-[320px] rounded-[var(--radius-xl)] border p-4 space-y-2.5"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-label-m font-semibold">Notifications</span>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="Close notifications"
                className="rounded p-1 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {notificationCount === 0 ? (
              <p className="py-3 text-body-s text-center" style={{ color: 'var(--color-ink-secondary)' }}>
                No new notices right now.
              </p>
            ) : (
              <ul className="space-y-2 text-body-s">
                {activeHold && (
                  <li>
                    <Link
                      to="/account/holds"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2 rounded-[var(--radius-md)] border p-2.5 hover:bg-[var(--color-surface-hover)]"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    >
                      <Bell className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--color-lot-sold)' }} />
                      <span>
                        Hold <strong>{activeHold.lotCode}</strong> is {activeHold.status}.
                        {activeHold.expiresAt ? ` Expires ${formatDateLong(activeHold.expiresAt)}.` : ''}
                      </span>
                    </Link>
                  </li>
                )}
                {overdueCount > 0 && (
                  <li>
                    <Link
                      to="/account/payments"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2 rounded-[var(--radius-md)] border p-2.5 hover:bg-[var(--color-surface-hover)]"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    >
                      <Bell className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--color-status-error)' }} />
                      <span>
                        You have <strong>{overdueCount}</strong> overdue installment
                        {overdueCount === 1 ? '' : 's'}.
                      </span>
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}

        {accountMenuOpen && (
          <div
            role="menu"
            className="absolute right-8 lg:right-20 top-[68px] z-50 w-48 rounded-[var(--radius-xl)] border p-1.5"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <Link
              to="/account/profile"
              role="menuitem"
              onClick={() => setAccountMenuOpen(false)}
              className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-label-s hover:bg-[var(--color-surface-subtle)]"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span>Profile &amp; settings</span>
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-label-s hover:bg-[var(--color-status-error-soft)] cursor-pointer"
              style={{ color: 'var(--color-status-error)' }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>

      {/* Phone Header */}
      <div className="md:hidden sticky top-0 z-30">
        <PhoneTopBar
          title="My Account"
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
              aria-label="Mobile account links"
              className="absolute inset-x-0 top-[60px] z-50 border-b px-4 py-3 space-y-1"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              <Link
                to="/home?slide=home"
                onClick={() => setPhoneMenuOpen(false)}
                className="block rounded-[var(--radius-md)] px-3 py-2 text-label-m hover:bg-[var(--color-surface-subtle)]"
              >
                Home
              </Link>
              <Link
                to="/home?slide=map&tab=browse"
                onClick={() => setPhoneMenuOpen(false)}
                className="block rounded-[var(--radius-md)] px-3 py-2 text-label-m hover:bg-[var(--color-surface-subtle)]"
              >
                Interactive Map
              </Link>
              <Link
                to="/home?slide=packages"
                onClick={() => setPhoneMenuOpen(false)}
                className="block rounded-[var(--radius-md)] px-3 py-2 text-label-m hover:bg-[var(--color-surface-subtle)]"
              >
                Packages
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-label-m cursor-pointer hover:bg-[var(--color-status-error-soft)]"
                style={{ color: 'var(--color-status-error)' }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </nav>
          </>
        )}
      </div>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 sm:px-8 md:py-8 md:pb-12 space-y-6">
        <div className="hidden md:block">
          <AccountTabs
            active={activeTab}
            onSelect={(tab) => navigate(TAB_ROUTES[tab])}
          />
        </div>
        <Outlet />
      </main>

      {/* Fixed Phone Bottom Tab Bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30">
        <PhoneAccountTabBar
          active={activeTab}
          onSelect={(tab) => navigate(TAB_ROUTES[tab])}
        />
      </div>
    </div>
  )
}
