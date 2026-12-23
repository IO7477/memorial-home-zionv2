import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext'
import { PhoneAccountTabBar, type AccountTabKey } from './AccountNav'
import { ACCOUNT_NAV_ITEMS, customerNavKeyFor, PROFILE_PATH } from './accountNavItems'
import { SignedInCustomerHeader } from './SignedInCustomerHeader'

/** The phone tab bar holds the header's account sections plus Profile. */
function activeTabFor(pathname: string): AccountTabKey {
  if (pathname.startsWith(PROFILE_PATH)) return 'profile'
  const key = customerNavKeyFor(pathname, '')
  return key === 'lots' || key === 'payments' || key === 'holds' ? key : 'overview'
}

function routeFor(tab: AccountTabKey): string {
  if (tab === 'profile') return PROFILE_PATH
  return ACCOUNT_NAV_ITEMS.find((item) => item.key === tab)?.to ?? '/account'
}

export function AccountLayout() {
  const { user, isLoading } = useAuth()
  const location = useLocation()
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

  const activeTab = activeTabFor(location.pathname)

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      {/* Account sections live in the header; there is no second row of tabs. */}
      <SignedInCustomerHeader phoneTitle="My Account" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 sm:px-8 md:py-8 md:pb-12">
        <Outlet />
      </main>

      {/* Phone bottom tab bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30">
        <PhoneAccountTabBar active={activeTab} onSelect={(tab) => navigate(routeFor(tab))} />
      </div>
    </div>
  )
}
