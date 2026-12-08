import { animate } from 'animejs'
import { ArrowLeft, ArrowRight, Loader2, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SEED_USERS } from '../../data/seed'
import { prefersReducedMotion } from '../../utils/motion'
import { useAuth } from '../auth/authContext'
import type { StaffRole } from './staffPermissions'

const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  Admin: 'Full access to operations, lots, inquiries, payments, and deceased records.',
  Manager: 'Oversees park inventory, inquiry approvals, payments, and registries.',
  'Sales Agent': 'Manages customer inquiry queue and updates lot availability on map.',
  Cashier: 'Records lot payments, issues receipts, and views park map read-only.',
}

export function StaffLoginPage() {
  const { user, isSwitching, loginAsDemoRole } = useAuth()
  const [pendingRole, setPendingRole] = useState<StaffRole | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const card = cardRef.current
    if (!card || prefersReducedMotion()) return

    const anim = animate(card, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 180,
      ease: 'outQuad',
    })

    return () => {
      anim.revert()
    }
  }, [])

  const staffUsers = SEED_USERS.filter(
    (u): u is (typeof SEED_USERS)[number] & { role: StaffRole } => u.role !== 'Customer',
  )

  async function handleLogin(role: StaffRole) {
    setPendingRole(role)
    try {
      await loginAsDemoRole(role)
      navigate('/staff')
    } finally {
      setPendingRole(null)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div
        ref={cardRef}
        className="w-full max-w-lg rounded-2xl border p-6 sm:p-8 shadow-sm"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          <ShieldCheck
            className="h-4 w-4"
            style={{ color: 'var(--color-brand-accent)' }}
            aria-hidden="true"
          />
          <span>Memorial Home Zion · Staff Operations</span>
        </div>

        <h1
          className="mt-2 text-2xl font-medium"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Staff Sign In
        </h1>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
          Select a demo staff credential to enter the operations portal. Current session:{' '}
          <strong style={{ color: 'var(--color-ink-primary)' }}>
            {user?.role ?? 'Signed Out'}
          </strong>
          .
        </p>

        <div className="mt-5 space-y-2.5">
          {staffUsers.map((staffUser) => {
            const isBusy = isSwitching && pendingRole === staffUser.role

            return (
              <button
                key={staffUser.id}
                type="button"
                disabled={isSwitching}
                onClick={() => void handleLogin(staffUser.role)}
                className="group flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer disabled:opacity-60 hover:bg-[#F3F7F4]"
                style={{
                  borderColor: 'var(--color-border-subtle)',
                  backgroundColor: 'var(--color-surface-card)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--color-brand-accent-soft)',
                        color: 'var(--color-ink-primary)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {staffUser.role}
                    </span>
                    <span className="text-sm font-semibold">{staffUser.name}</span>
                    <span
                      className="text-xs truncate"
                      style={{ color: 'var(--color-ink-secondary)' }}
                    >
                      {staffUser.email}
                    </span>
                  </div>
                  <p
                    className="mt-1 text-xs leading-snug"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    {ROLE_DESCRIPTIONS[staffUser.role]}
                  </p>
                </div>

                <span
                  className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    color: 'var(--color-brand-primary)',
                  }}
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <div
          className="mt-6 border-t pt-4 flex items-center justify-between"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Customer Portal</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
