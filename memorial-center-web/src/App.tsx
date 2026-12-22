import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { AppShellCustomer } from './components/AppShellCustomer'
import { AppShellStaff } from './components/AppShellStaff'
import { StaffRouteGuard } from './components/StaffRouteGuard'
import { AccountHoldsPage } from './features/account/AccountHoldsPage'
import { AccountLayout } from './features/account/AccountLayout'
import { AccountLotDetailPage } from './features/account/AccountLotDetailPage'
import { AccountLotsPage } from './features/account/AccountLotsPage'
import { AccountOverviewPage } from './features/account/AccountOverviewPage'
import { AccountPaymentsPage } from './features/account/AccountPaymentsPage'
import { AccountProfilePage } from './features/account/AccountProfilePage'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { ResetPasswordPage } from './features/auth/ResetPasswordPage'
import { CustomerPortalPage } from './features/customer/CustomerPortalPage'
import { DeceasedRegistryPage } from './features/staff/DeceasedRegistryPage'
import { InquiryQueuePage } from './features/staff/InquiryQueuePage'
import { LotRegistryPage } from './features/staff/LotRegistryPage'
import { PaymentsPage } from './features/staff/PaymentsPage'
import { StaffDashboardPage } from './features/staff/StaffDashboardPage'
import { STAFF_ROUTE_PERMISSIONS } from './features/staff/staffPermissions'

const StaffMapEditorPage = lazy(() =>
  import('./features/staff/StaffMapEditorPage').then((m) => ({ default: m.StaffMapEditorPage })),
)

const UiShowcasePage = import.meta.env.DEV
  ? lazy(() => import('./features/dev/UiShowcasePage').then((m) => ({ default: m.UiShowcasePage })))
  : null

function MapRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div
          className="flex h-[60vh] items-center justify-center text-body-s"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          Loading park map…
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

function CustomerPortalRedirect({
  defaultSlide,
  defaultTab,
}: {
  defaultSlide: 'map' | 'packages' | 'visit'
  defaultTab?: 'locator' | 'browse'
}) {
  const [searchParams] = useSearchParams()
  const next = new URLSearchParams(searchParams)
  if (!next.has('slide')) next.set('slide', defaultSlide)
  if (defaultTab && !next.has('tab')) next.set('tab', defaultTab)
  return <Navigate to={`/home?${next.toString()}`} replace />
}

function App() {
  return (
    <Routes>
      <Route element={<AppShellCustomer />}>
        <Route path="/home" element={<CustomerPortalPage />} />
        <Route path="/map" element={<CustomerPortalRedirect defaultSlide="map" />} />
        <Route
          path="/locator"
          element={<CustomerPortalRedirect defaultSlide="map" defaultTab="locator" />}
        />
      </Route>

      {/* The app opens on sign-in; signed-in users are sent on to their portal from /login. */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Unified authentication routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/login/forgot" element={<ForgotPasswordPage />} />
      <Route path="/login/reset" element={<ResetPasswordPage />} />
      <Route path="/staff/login" element={<Navigate to="/login" replace />} />

      {/* Customer account portal */}
      <Route path="/account" element={<AccountLayout />}>
        <Route index element={<AccountOverviewPage />} />
        <Route path="lots" element={<AccountLotsPage />} />
        <Route path="lots/:lotId" element={<AccountLotDetailPage />} />
        <Route path="payments" element={<AccountPaymentsPage />} />
        <Route path="holds" element={<AccountHoldsPage />} />
        <Route path="profile" element={<AccountProfilePage />} />
      </Route>

      {UiShowcasePage && (
        <Route
          path="/dev/ui"
          element={
            <Suspense
              fallback={
                <div
                  className="flex min-h-screen items-center justify-center text-body-m"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  Loading UI showcase…
                </div>
              }
            >
              <UiShowcasePage />
            </Suspense>
          }
        />
      )}

      <Route path="/staff" element={<AppShellStaff />}>
        <Route
          index
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.dashboard}
              pageName="Dashboard"
            >
              <StaffDashboardPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="map"
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.map}
              pageName="Map Editor"
            >
              <MapRoute>
                <StaffMapEditorPage />
              </MapRoute>
            </StaffRouteGuard>
          }
        />
        <Route
          path="inquiries"
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.inquiries}
              pageName="Inquiry Queue"
            >
              <InquiryQueuePage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="payments"
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.payments}
              pageName="Payments"
            >
              <PaymentsPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="lots"
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.lots}
              pageName="Lot Registry"
            >
              <LotRegistryPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="deceased"
          element={
            <StaffRouteGuard
              allowedRoles={STAFF_ROUTE_PERMISSIONS.deceased}
              pageName="Deceased Registry"
            >
              <DeceasedRegistryPage />
            </StaffRouteGuard>
          }
        />
      </Route>
    </Routes>
  )
}

export default App
