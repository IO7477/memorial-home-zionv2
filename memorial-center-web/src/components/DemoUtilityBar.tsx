import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Crosshair, RotateCcw, UserCog } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import { resetDemoData } from '../services/storage'
import { USER_ROLES, type UserRole } from '../types/schemas'

export function DemoUtilityBar() {
  const { user, isSwitching, switchRole } = useAuth()
  const queryClient = useQueryClient()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [isExpanded, setIsExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia('(max-width: 639px)').matches
      : true,
  )

  const isOnSectionMap =
    (pathname === '/map' || pathname === '/staff/map') && Boolean(searchParams.get('section'))
  const isPickerOpen = isOnSectionMap && searchParams.get('picker') === '1'

  const resetMutation = useMutation({
    mutationFn: () => resetDemoData(),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
    },
  })

  async function handleRoleChange(nextRole: UserRole) {
    await switchRole(nextRole)
  }

  function handleTogglePicker() {
    if (!isOnSectionMap) return
    const next = new URLSearchParams(searchParams)
    if (next.get('picker') === '1') {
      next.delete('picker')
    } else {
      next.set('picker', '1')
    }
    setSearchParams(next)
  }

  if (!isExpanded) {
    return (
      <aside
        aria-label="Demo Utility Controls"
        className="fixed bottom-3 right-3 z-[900]"
      >
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          aria-expanded={false}
          aria-label="Expand demo utility controls"
          className="inline-flex items-center gap-2 rounded-full border px-3 py-2 shadow-md transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <UserCog
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--color-brand-primary)' }}
            aria-hidden="true"
          />
          <span
            className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              color: 'var(--color-ink-primary)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {user?.role ?? 'Signed Out'}
          </span>
          <ChevronUp
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />
        </button>
      </aside>
    )
  }

  return (
    <aside
      aria-label="Demo Utility Controls"
      className="fixed bottom-3 right-3 z-[900] max-w-[calc(100vw-1.5rem)] flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 shadow-md"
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
        disabled={!isOnSectionMap}
        onClick={handleTogglePicker}
        title={
          isOnSectionMap
            ? 'Toggle Dev 4-Corner Block Coordinate Picker'
            : 'Open a Level 2 section map to use Block Picker'
        }
        aria-pressed={isPickerOpen}
        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        style={{
          backgroundColor: isPickerOpen
            ? 'var(--color-brand-accent-soft)'
            : 'var(--color-surface-canvas)',
          borderColor: isPickerOpen
            ? 'var(--color-brand-accent)'
            : 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
        }}
      >
        <Crosshair
          className="h-3.5 w-3.5"
          style={{ color: isPickerOpen ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />
        <span>Block Picker</span>
      </button>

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

      <button
        type="button"
        onClick={() => setIsExpanded(false)}
        aria-expanded
        aria-label="Collapse demo utility controls"
        className="inline-flex h-7 w-7 items-center justify-center rounded-md border cursor-pointer"
        style={{
          backgroundColor: 'var(--color-surface-canvas)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-secondary)',
        }}
      >
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </aside>
  )
}
