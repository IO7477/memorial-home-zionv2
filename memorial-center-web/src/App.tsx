import { Route, Routes } from 'react-router-dom'
import { AppShellCustomer } from './components/AppShellCustomer'
import { AppShellStaff } from './components/AppShellStaff'
import { DemoUtilityBar } from './components/DemoUtilityBar'
import { RouteStub } from './components/RouteStub'
import { CustomerMapPage } from './features/customer/CustomerMapPage'
import { StaffLoginStub } from './features/staff/StaffLoginStub'
import { StaffMapPage } from './features/staff/StaffMapPage'

function App() {
  return (
    <>
      <Routes>
        <Route element={<AppShellCustomer />}>
          <Route
            path="/"
            element={
              <RouteStub
                title="Welcome to Memorial Home Zion"
                portal="Customer Portal"
                description="Serene botanical grounds, memorial packages, and guided assistance. Full landing content will be built in a later phase."
              />
            }
          />
          <Route
            path="/locator"
            element={
              <RouteStub
                title="Deceased & Memorial Locator"
                portal="Customer Portal"
                description="Search loved ones by name and locate their resting plot on the memorial map."
              />
            }
          />
          <Route path="/map" element={<CustomerMapPage />} />
        </Route>

        <Route path="/staff/login" element={<StaffLoginStub />} />

        <Route path="/staff" element={<AppShellStaff />}>
          <Route
            index
            element={
              <RouteStub
                title="Staff Operations Dashboard"
                portal="Staff Portal"
                description="Overview of lot inventory, pending inquiries, and recent payment activity."
              />
            }
          />
          <Route path="map" element={<StaffMapPage />} />
          <Route
            path="inquiries"
            element={
              <RouteStub
                title="Inquiry & Hold Queue"
                portal="Staff Portal"
                description="Review customer inquiries, approve lot holds, or release expired reservations."
              />
            }
          />
          <Route
            path="payments"
            element={
              <RouteStub
                title="Payments & Receipts"
                portal="Staff Portal"
                description="Record lot payments, issue receipt numbers, and finalize sold lots."
              />
            }
          />
          <Route
            path="lots"
            element={
              <RouteStub
                title="Lot Registry"
                portal="Staff Portal"
                description="Manage lot classifications, dimensions, pricing, and maintenance notes."
              />
            }
          />
          <Route
            path="deceased"
            element={
              <RouteStub
                title="Deceased Registry"
                portal="Staff Portal"
                description="Maintain interment records linked to occupied memorial lots."
              />
            }
          />
        </Route>
      </Routes>

      <DemoUtilityBar />
    </>
  )
}

export default App
