import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { AppShellCustomer } from './components/AppShellCustomer'
import { AppShellStaff } from './components/AppShellStaff'
import { StaffRouteGuard } from './components/StaffRouteGuard'
import { CustomerPortalPage } from './features/customer/CustomerPortalPage'
import { DeceasedRegistryPage } from './features/staff/DeceasedRegistryPage'
import { InquiryQueuePage } from './features/staff/InquiryQueuePage'
import { LotRegistryPage } from './features/staff/LotRegistryPage'
import { PaymentsPage } from './features/staff/PaymentsPage'
import { StaffDashboardPage } from './features/staff/StaffDashboardPage'
import { StaffLoginPage } from './features/staff/StaffLoginPage'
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
          className="flex h-[60vh] items-center justify-center text-sm"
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
  return <Navigate to={`/?${next.toString()}`} replace />
}

function App() {
  return (
    <Routes>
      <Route element={<AppShellCustomer />}>
        <Route path="/" element={<CustomerPortalPage />} />
        <Route path="/map" element={<CustomerPortalRedirect defaultSlide="map" />} />
        <Route
          path="/locator"
          element={<CustomerPortalRedirect defaultSlide="map" defaultTab="locator" />}
        />
      </Route>

      <Route path="/staff/login" element={<StaffLoginPage />} />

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
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.dashboard}>
              <StaffDashboardPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="map"
          element={
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.map}>
              <MapRoute>
                <StaffMapEditorPage />
              </MapRoute>
            </StaffRouteGuard>
          }
        />
        <Route
          path="inquiries"
          element={
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.inquiries}>
              <InquiryQueuePage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="payments"
          element={
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.payments}>
              <PaymentsPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="lots"
          element={
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.lots}>
              <LotRegistryPage />
            </StaffRouteGuard>
          }
        />
        <Route
          path="deceased"
          element={
            <StaffRouteGuard allowedRoles={STAFF_ROUTE_PERMISSIONS.deceased}>
              <DeceasedRegistryPage />
            </StaffRouteGuard>
          }
        />
      </Route>
    </Routes>
  )
}

export default App
