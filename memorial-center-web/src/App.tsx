import { lazy, Suspense, type ReactNode } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShellCustomer } from './components/AppShellCustomer'
import { AppShellStaff } from './components/AppShellStaff'
import { StaffRouteGuard } from './components/StaffRouteGuard'
import { DeceasedLocatorPage } from './features/customer/DeceasedLocatorPage'
import { LandingPage } from './features/customer/LandingPage'
import { DeceasedRegistryPage } from './features/staff/DeceasedRegistryPage'
import { InquiryQueuePage } from './features/staff/InquiryQueuePage'
import { LotRegistryPage } from './features/staff/LotRegistryPage'
import { PaymentsPage } from './features/staff/PaymentsPage'
import { StaffDashboardPage } from './features/staff/StaffDashboardPage'
import { StaffLoginPage } from './features/staff/StaffLoginPage'
import { STAFF_ROUTE_PERMISSIONS } from './features/staff/staffPermissions'

// The map pages carry the MapLibre engine; load them only when a map is opened.
const CustomerMapPage = lazy(() =>
  import('./features/customer/CustomerMapPage').then((m) => ({ default: m.CustomerMapPage })),
)
const StaffMapEditorPage = lazy(() =>
  import('./features/staff/StaffMapEditorPage').then((m) => ({ default: m.StaffMapEditorPage })),
)

function MapRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-[60vh] items-center justify-center text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
          Loading park map…
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

function App() {
  return (
    <Routes>
        <Route element={<AppShellCustomer />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/locator" element={<DeceasedLocatorPage />} />
          <Route path="/map" element={<MapRoute><CustomerMapPage /></MapRoute>} />
        </Route>

        <Route path="/staff/login" element={<StaffLoginPage />} />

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
