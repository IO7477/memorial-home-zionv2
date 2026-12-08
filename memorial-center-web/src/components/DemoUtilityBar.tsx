import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, UserCog } from 'lucide-react'
import { useAuth } from '../features/auth/authContext'
import { resetDemoData } from '../services/storage'
import { USER_ROLES, type UserRole } from '../types/schemas'

export function DemoUtilityBar() {
  const { user, isSwitching, switchRole } = useAuth()
  const queryClient = useQueryClient()

  const resetMutation = useMutation({
    mutationFn: () => resetDemoData(),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
    },
  })

  async function handleRoleChange(nextRole: UserRole) {
    await switchRole(nextRole)
  }

  return (
    <aside
      aria-label="Demo Utility Controls"
      className="fixed bottom-4 right-4 z-50 flex flex-wrap items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-md"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div className="flex items-center gap-1.5">
        <UserCog
          className="h-4 w-4 shrink-0"
          style={{ color: 'var(--color-brand-primary)' }}
          aria-hidden="true"
        />
        <span
          className="rounded px-2 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--color-brand-accent-soft)',
            color: 'var(--color-ink-primary)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {user?.role ?? 'Signed Out'}
        </span>
      </div>

      <label className="sr-only" htmlFor="demo-role-select">
        Switch Demo Role
      </label>
      <select
        id="demo-role-select"
        value={user?.role ?? 'Customer'}
        disabled={isSwitching || resetMutation.isPending}
        onChange={(e) => void handleRoleChange(e.target.value as UserRole)}
        className="rounded-md border px-2 py-1 text-xs font-medium outline-none cursor-pointer disabled:opacity-60"
        style={{
          backgroundColor: 'var(--color-surface-canvas)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
        }}
      >
        {USER_ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={resetMutation.isPending || isSwitching}
        onClick={() => void resetMutation.mutateAsync()}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
        style={{
          backgroundColor: 'var(--color-brand-primary)',
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{resetMutation.isPending ? 'Resetting…' : 'Reset Demo Data'}</span>
      </button>
    </aside>
  )
}
