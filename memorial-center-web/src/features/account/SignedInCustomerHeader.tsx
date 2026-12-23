import { Bell, ChevronDown, LogOut, User as UserIcon, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PhoneTopBar } from '../../components/PhoneTopBar'
import { BrandMark } from '../../components/BrandMark'
import { useAuth } from '../auth/authContext'
import { firstNameOf, formatDateLong, initialsOf } from './accountFormat'
import {
  ACCOUNT_NAV_ITEMS,
  customerNavKeyFor,
  PARK_MENU_ITEMS,
  PARK_NAV_ITEMS,
  PROFILE_PATH,
  type CustomerNavItem,
  type CustomerNavKey,
} from './accountNavItems'
import { useAccountOverview } from './accountQueries'

function HeaderTab({ item, activeKey }: { item: CustomerNavItem; activeKey: CustomerNavKey | null }) {
  const isActive = item.key === activeKey
  return (
    <Link
      to={item.to}
      aria-current={isActive ? 'page' : undefined}
      className="relative py-2 text-label-m whitespace-nowrap transition-colors hover:text-[var(--color-ink-primary)]"
      style={{
        fontWeight: isActive ? 600 : 500,
        color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
      }}
    >
      {item.label}
      {isActive && (
        <span
          className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full"
          style={{ backgroundColor: 'var(--color-brand-accent)' }}
          aria-hidden="true"
        />
      )}
    </Link>
  )
}

const MENU_LINK_CLASS =
  'flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2.5 text-label-m transition-colors hover:bg-[var(--color-surface-subtle)]'

/**
 * The one header a signed-in customer sees, on their account pages and on the park pages:
 * account sections, then the park map and packages; notices and a name menu (profile,
 * sign out) on the right. Below `md` it becomes the phone top bar with a menu.
 */
export function SignedInCustomerHeader({
  accountLinksInMenu = false,
  phoneTitle,
}: {
  /** Put the account sections in the phone menu too (pages without the phone tab bar). */
  accountLinksInMenu?: boolean
  /** Title in the phone top bar; the park's name when not set. */
  phoneTitle?: string
}) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false)
  const desktopRef = useRef<HTMLDivElement | null>(null)

  const overviewQuery = useAccountOverview()

  useEffect(() => {
    if (!notifOpen && !menuOpen && !phoneMenuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setMenuOpen(false)
        setPhoneMenuOpen(false)
      }
    }
    function onPointerDown(e: MouseEvent) {
      if (desktopRef.current && !desktopRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onPointerDown)
    }
  }, [notifOpen, menuOpen, phoneMenuOpen])

  if (!user) return null

  const activeKey = customerNavKeyFor(location.pathname, location.search)
  const activeHold = overviewQuery.data?.activeHold ?? null
  const overdueCount = overviewQuery.data?.primaryPlanTotals?.overdueInstallments.length ?? 0
  const notificationCount = (activeHold ? 1 : 0) + (overdueCount > 0 ? 1 : 0)
  const firstName = firstNameOf(user.name)

  function closeAll() {
    setNotifOpen(false)
    setMenuOpen(false)
    setPhoneMenuOpen(false)
  }

  async function handleSignOut() {
    closeAll()
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {/* Tablet and desktop */}
      <div ref={desktopRef} className="hidden md:block sticky top-0 z-30">
        <header
          className="h-[72px] border-b"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <div className="mx-auto flex h-full max-w-[1440px] items-center gap-4 px-8 lg:px-20">
            <Link
              to="/account"
              className="flex shrink-0 items-center gap-2.5"
              aria-label="Memorial Home Zion, your account overview"
            >
              <BrandMark size={32} />
              <span
                className="hidden lg:inline whitespace-nowrap text-display-s font-semibold tracking-tight"
                style={{ color: 'var(--color-ink-primary)' }}
              >
                Memorial Home Zion
              </span>
            </Link>

            <nav aria-label="Your account and the park" className="ml-auto flex items-center gap-4 lg:gap-6">
              {ACCOUNT_NAV_ITEMS.map((item) => (
                <HeaderTab key={item.key} item={item} activeKey={activeKey} />
              ))}
              <span
                className="h-5 w-px shrink-0"
                style={{ backgroundColor: 'var(--color-border-subtle)' }}
                aria-hidden="true"
              />
              {PARK_NAV_ITEMS.map((item) => (
                <HeaderTab key={item.key} item={item} activeKey={activeKey} />
              ))}
            </nav>

            <div className="ml-2 flex shrink-0 items-center gap-2 lg:ml-4">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((open) => !open)
                    setMenuOpen(false)
                  }}
                  aria-expanded={notifOpen}
                  aria-label={
                    notificationCount > 0 ? `Notices, ${notificationCount} new` : 'Notices'
                  }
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
                      aria-hidden="true"
                    >
                      {notificationCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="dialog"
                    aria-label="Notices"
                    className="absolute right-0 top-full z-50 mt-2 w-[320px] space-y-2.5 rounded-[var(--radius-xl)] border p-4"
                    style={{
                      backgroundColor: 'var(--color-surface-card)',
                      borderColor: 'var(--color-border-subtle)',
                      boxShadow: 'var(--shadow-popover)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-label-m font-semibold">Notices</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close notices"
                        className="rounded p-1 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {notificationCount === 0 ? (
                      <p className="py-3 text-center text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                        No new notices right now.
                      </p>
                    ) : (
                      <ul className="space-y-2 text-body-s">
                        {activeHold && (
                          <li>
                            <Link
                              to="/account/holds"
                              onClick={closeAll}
                              className="flex items-start gap-2 rounded-[var(--radius-md)] border p-2.5 hover:bg-[var(--color-surface-hover)]"
                              style={{ borderColor: 'var(--color-border-subtle)' }}
                            >
                              <Bell className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--color-lot-sold)' }} aria-hidden="true" />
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
                              onClick={closeAll}
                              className="flex items-start gap-2 rounded-[var(--radius-md)] border p-2.5 hover:bg-[var(--color-surface-hover)]"
                              style={{ borderColor: 'var(--color-border-subtle)' }}
                            >
                              <Bell className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--color-status-error)' }} aria-hidden="true" />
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
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((open) => !open)
                    setNotifOpen(false)
                  }}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label={`Account menu for ${user.name}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border px-1.5 text-label-s transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer xl:px-2"
                  style={{
                    borderColor:
                      location.pathname === PROFILE_PATH
                        ? 'var(--color-brand-primary)'
                        : 'var(--color-border-subtle)',
                    color: 'var(--color-ink-primary)',
                    backgroundColor: 'var(--color-surface-card)',
                  }}
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--color-status-success-soft)',
                      color: 'var(--color-brand-primary)',
                    }}
                    aria-hidden="true"
                  >
                    {initialsOf(user.name)}
                  </span>
                  <span className="hidden max-w-[110px] truncate xl:inline">{firstName}</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Account"
                    className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-xl)] border p-1.5"
                    style={{
                      backgroundColor: 'var(--color-surface-card)',
                      borderColor: 'var(--color-border-subtle)',
                      boxShadow: 'var(--shadow-popover)',
                    }}
                  >
                    <div className="px-3 pb-2 pt-1.5">
                      <p className="truncate text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                        {user.name}
                      </p>
                      <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {user.email}
                      </p>
                    </div>
                    <Link
                      to={PROFILE_PATH}
                      role="menuitem"
                      onClick={closeAll}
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
            </div>
          </div>
        </header>
      </div>

      {/* Phone */}
      <div className="md:hidden sticky top-0 z-40">
        <PhoneTopBar
          title={phoneTitle}
          homeTo="/account"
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
              aria-label="Menu"
              className="absolute inset-x-0 top-[60px] z-50 max-h-[calc(100vh-60px)] space-y-1 overflow-y-auto border-b px-4 py-3"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              {accountLinksInMenu && (
                <>
                  {ACCOUNT_NAV_ITEMS.map((item) => (
                    <Link
                      key={item.key}
                      to={item.to}
                      onClick={closeAll}
                      aria-current={item.key === activeKey ? 'page' : undefined}
                      className={MENU_LINK_CLASS}
                      style={{
                        color: item.key === activeKey ? 'var(--color-brand-primary)' : 'var(--color-ink-primary)',
                        fontWeight: item.key === activeKey ? 600 : 500,
                      }}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link to={PROFILE_PATH} onClick={closeAll} className={MENU_LINK_CLASS} style={{ color: 'var(--color-ink-primary)' }}>
                    Profile &amp; settings
                  </Link>
                  <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border-subtle)' }} aria-hidden="true" />
                </>
              )}
              {PARK_MENU_ITEMS.map((item) => (
                <Link key={item.label} to={item.to} onClick={closeAll} className={MENU_LINK_CLASS} style={{ color: 'var(--color-ink-primary)' }}>
                  {item.label}
                </Link>
              ))}
              <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border-subtle)' }} aria-hidden="true" />
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={`${MENU_LINK_CLASS} w-full cursor-pointer hover:bg-[var(--color-status-error-soft)]`}
                style={{ color: 'var(--color-status-error)' }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </nav>
          </>
        )}
      </div>
    </>
  )
}
