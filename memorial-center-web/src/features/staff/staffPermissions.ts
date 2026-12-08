import type { UserRole } from '../../types/schemas'

export type StaffRole = Exclude<UserRole, 'Customer'>

export const STAFF_ROLES: StaffRole[] = [
  'Admin',
  'Manager',
  'Sales Agent',
  'Cashier',
]

export const STAFF_ROUTE_PERMISSIONS = {
  dashboard: ['Admin', 'Manager', 'Sales Agent', 'Cashier'] as StaffRole[],
  map: ['Admin', 'Manager', 'Sales Agent', 'Cashier'] as StaffRole[],
  inquiries: ['Admin', 'Manager', 'Sales Agent'] as StaffRole[],
  payments: ['Admin', 'Manager', 'Cashier'] as StaffRole[],
  lots: ['Admin', 'Manager'] as StaffRole[],
  deceased: ['Admin', 'Manager'] as StaffRole[],
}

export const CAN_EDIT_MAP_LOTS: StaffRole[] = ['Admin', 'Manager', 'Sales Agent']

export function hasStaffAccess(
  role: UserRole | undefined | null,
  allowedRoles: StaffRole[],
): boolean {
  if (!role || role === 'Customer') return false
  return allowedRoles.includes(role)
}
