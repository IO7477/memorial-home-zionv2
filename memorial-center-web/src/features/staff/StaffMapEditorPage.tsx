import { animate } from 'animejs'
import { CheckCircle2, Eye } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Lot } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { useAuth } from '../auth/authContext'
import { BlueprintMap } from '../map/BlueprintMap'
import { StaffLotEditForm } from './StaffLotEditForm'
import { CAN_EDIT_MAP_LOTS, hasStaffAccess } from './staffPermissions'

export function StaffMapEditorPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const highlightedLotId = searchParams.get('lot')

  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const toastRef = useRef<HTMLDivElement | null>(null)

  const canEdit = hasStaffAccess(user?.role, CAN_EDIT_MAP_LOTS)

  useEffect(() => {
    if (!savedNotice) return

    const toastEl = toastRef.current
    const anim =
      toastEl && !prefersReducedMotion()
        ? animate(toastEl, {
            opacity: [0, 1],
            translateY: [-6, 0],
            duration: 180,
            ease: 'outQuad',
          })
        : null

    const timer = window.setTimeout(() => {
      setSavedNotice(null)
    }, 3200)

    return () => {
      anim?.revert()
      window.clearTimeout(timer)
    }
  }, [savedNotice])

  function renderInspectorFooter(lot: Lot) {
    if (!canEdit) {
      return (
        <div
          className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--color-brand-accent-soft)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <Eye className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-accent)' }} />
          <span>View-only access for {user?.role} role</span>
        </div>
      )
    }

    return (
      <StaffLotEditForm
        key={`${lot.id}-${lot.status}-${lot.price}-${lot.notes ?? ''}`}
        lot={lot}
        onSaved={(updated) => {
          setSavedNotice(`Updated ${updated.code} (${updated.status}).`)
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Staff Operations
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {canEdit ? 'Interactive Map Editor' : 'Park Lot Blueprint (View Only)'}
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            {canEdit
              ? 'Select any lot polygon to update its status, published price, or internal notes.'
              : 'Inspect all 5 granular lot statuses and plot details.'}
          </p>
        </div>

        {savedNotice && (
          <div
            ref={toastRef}
            role="status"
            className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xs"
            style={{
              backgroundColor: '#E8F4EE',
              borderColor: '#B8DEC9',
              color: 'var(--color-status-available)',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}
      </header>

      <BlueprintMap
        mode="staff"
        highlightedLotId={highlightedLotId}
        renderInspectorFooter={renderInspectorFooter}
      />
    </div>
  )
}
