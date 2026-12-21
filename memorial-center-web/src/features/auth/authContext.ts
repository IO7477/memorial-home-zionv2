import { createContext, useContext } from 'react'
import type { User } from '../../types/schemas'

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isPending: boolean
  signIn: (email: string, password: string, keepSignedIn?: boolean) => Promise<User>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
