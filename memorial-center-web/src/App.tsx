import { Route, Routes } from 'react-router-dom'
import { AppShellCustomer } from './components/AppShellCustomer'
import { AppShellStaff } from './components/AppShellStaff'
import { DemoUtilityBar } from './components/DemoUtilityBar'
import { StaffRouteGuard } from './components/StaffRouteGuard'
import { CustomerMapPage } from './features/customer/CustomerMapPage'
import { DeceasedLocatorPage } from './features/customer/DeceasedLocatorPage'
import { LandingPage } from './features/customer/LandingPage'
import { DeceasedRegistryPage } from './features/staff/DeceasedRegistryPage'
import { InquiryQueuePage } from './features/staff/InquiryQueuePage'
import { LotRegistryPage } from './features/staff/LotRegistryPage'
import { PaymentsPage } from './features/staff/PaymentsPage'
import { StaffDashboardPage } from './features/staff/StaffDashboardPage'
import { StaffLoginPage } from './features/staff/StaffLoginPage'
import { StaffMapEditorPage } from './features/staff/StaffMapEditorPage'
import { STAFF_ROUTE_PERMISSIONS } from './features/staff/staffPermissions'

function App() {
  return (
    <>
      <Routes>
        <Route element={<AppShellCustomer />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/locator" element={<DeceasedLocatorPage />} />
          <Route path="/map" element={<CustomerMapPage />} />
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
                <StaffMapEditorPage />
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

      <DemoUtilityBar />
    </>
  )
}

export default App
