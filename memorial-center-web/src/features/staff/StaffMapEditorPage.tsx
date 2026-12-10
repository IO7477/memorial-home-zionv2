import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import { Eye } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { StaffToastBanner } from '../../components/StaffToastBanner'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { useAuth } from '../auth/authContext'
import { BlueprintMap } from '../map/BlueprintMap'
import { ParkOverviewMap } from '../map/ParkOverviewMap'
import { StaffLotEditForm } from './StaffLotEditForm'
import { CAN_EDIT_MAP_LOTS, hasStaffAccess } from './staffPermissions'

export function StaffMapEditorPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const sectionParam = searchParams.get('section')
  const highlightedLotId = searchParams.get('lot')
  const isBlockPickerOpen = searchParams.get('dev') === 'picker'

  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const level2Ref = useRef<HTMLDivElement | null>(null)

  const canEdit = hasStaffAccess(user?.role, CAN_EDIT_MAP_LOTS)

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const allLotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
    enabled: Boolean(highlightedLotId) && !sectionParam,
  })

  const activeSectionId = useMemo(() => {
    if (sectionParam) {
      // "Coming soon" sections have no lot blueprint yet: stay on the overview
      const target = sectionsQuery.data?.find((s) => s.id === sectionParam)
      return target && !target.isDigitized ? null : sectionParam
    }
    if (highlightedLotId && allLotsQuery.data) {
      return allLotsQuery.data.find((l) => l.id === highlightedLotId)?.sectionId ?? null
    }
    return null
  }, [sectionParam, sectionsQuery.data, highlightedLotId, allLotsQuery.data])

  const activeSection = useMemo(
    () => (sectionsQuery.data ?? []).find((s) => s.id === activeSectionId) ?? null,
    [sectionsQuery.data, activeSectionId],
  )

  useEffect(() => {
    const el = level2Ref.current
    if (!activeSectionId || !el || prefersReducedMotion()) return

    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 180,
      ease: 'outQuad',
    })

    return () => {
      anim.revert()
    }
  }, [activeSectionId])

  function handleCloseBlockPicker() {
    const next = new URLSearchParams(searchParams)
    next.delete('dev')
    setSearchParams(next)
  }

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
    <div className="space-y-3">
      {!activeSectionId ? (
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1
              className="text-xl font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {canEdit ? 'Park Overview & Map Editor' : 'Park Overview (View Only)'}
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
              Select a digitized section to inspect or edit individual lots.
            </p>
          </div>

          <StaffToastBanner message={savedNotice} onDismiss={() => setSavedNotice(null)} />
        </header>
      ) : (
        savedNotice && (
          <div className="flex justify-end">
            <StaffToastBanner message={savedNotice} onDismiss={() => setSavedNotice(null)} />
          </div>
        )
      )}

      {activeSectionId ? (
        <div ref={level2Ref}>
          <BlueprintMap
            key={activeSectionId}
            mode="staff"
            sectionId={activeSectionId}
            section={activeSection}
            allSections={sectionsQuery.data}
            sectionTitle={activeSection?.name}
            highlightedLotId={highlightedLotId}
            isBlockPickerOpen={isBlockPickerOpen}
            headerBadge={!canEdit ? 'View Only' : undefined}
            onBackToOverview={() => setSearchParams({})}
            onNavigateSection={(targetId) => setSearchParams({ section: targetId })}
            onCloseBlockPicker={handleCloseBlockPicker}
            renderInspectorFooter={renderInspectorFooter}
          />
        </div>
      ) : (
        <ParkOverviewMap
          mode="staff"
          onSelectSection={(sectionId) => setSearchParams({ section: sectionId })}
        />
      )}
    </div>
  )
}
