import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { authService } from '../../services/authService'
import type { UserRole } from '../../types/schemas'
import { AuthContext } from './authContext'

const AUTH_QUERY_KEY = ['auth', 'currentUser'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const { data: user = null, isLoading } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => authService.getCurrentUser(),
  })

  const switchRoleMutation = useMutation({
    mutationFn: (role: UserRole) => authService.switchRole(role),
    onSuccess: (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser)
    },
  })

  const loginMutation = useMutation({
    mutationFn: (role: UserRole) => authService.loginAsDemoRole(role),
    onSuccess: (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
    },
  })

  const isSwitching =
    switchRoleMutation.isPending ||
    loginMutation.isPending ||
    logoutMutation.isPending

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isSwitching,
        switchRole: switchRoleMutation.mutateAsync,
        loginAsDemoRole: loginMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
