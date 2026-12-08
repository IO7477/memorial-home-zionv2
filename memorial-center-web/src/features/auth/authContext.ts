import { createContext, useContext } from 'react'
import type { User, UserRole } from '../../types/schemas'

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isSwitching: boolean
  switchRole: (role: UserRole) => Promise<User>
  loginAsDemoRole: (role: UserRole) => Promise<User>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
