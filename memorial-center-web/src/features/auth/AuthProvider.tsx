import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { authService } from '../../services/authService'
import { AuthContext } from './authContext'

const AUTH_QUERY_KEY = ['auth', 'currentUser'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const { data: user = null, isLoading } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => authService.getCurrentUser(),
  })

  const signInMutation = useMutation({
    mutationFn: ({
      email,
      password,
      keepSignedIn,
    }: {
      email: string
      password: string
      keepSignedIn?: boolean
    }) => authService.signIn(email, password, keepSignedIn),
    onSuccess: (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser)
    },
  })

  const signOutMutation = useMutation({
    mutationFn: () => authService.signOut(),
    onSuccess: () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
    },
  })

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isPending: signInMutation.isPending || signOutMutation.isPending,
        signIn: (email, password, keepSignedIn) =>
          signInMutation.mutateAsync({ email, password, keepSignedIn }),
        signOut: () => signOutMutation.mutateAsync(),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
