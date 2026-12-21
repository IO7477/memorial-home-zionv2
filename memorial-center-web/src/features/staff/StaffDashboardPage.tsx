import { useAuth } from '../auth/authContext'
import { AdminDashboard } from './dashboards/AdminDashboard'
import { CashierDashboard } from './dashboards/CashierDashboard'
import { ManagerDashboard } from './dashboards/ManagerDashboard'
import { SalesAgentDashboard } from './dashboards/SalesAgentDashboard'

export function StaffDashboardPage() {
  const { user } = useAuth()

  switch (user?.role) {
    case 'Admin':
      return <AdminDashboard />
    case 'Manager':
      return <ManagerDashboard />
    case 'Sales Agent':
      return <SalesAgentDashboard />
    case 'Cashier':
      return <CashierDashboard />
    default:
      return null
  }
}
