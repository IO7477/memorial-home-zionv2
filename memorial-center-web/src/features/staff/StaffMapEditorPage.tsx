import { useQuery } from '@tanstack/react-query'
import { Eye } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useToast } from '../../components/ui/toastContext'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot } from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { UnifiedParkMap } from '../map/UnifiedParkMap'
import { StaffLotEditForm } from './StaffLotEditForm'
import { CAN_EDIT_MAP_LOTS, hasStaffAccess } from './staffPermissions'

export function StaffMapEditorPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const sectionParam = searchParams.get('section')
  const highlightedLotId = searchParams.get('lot')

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
      const target = sectionsQuery.data?.find((s) => s.id === sectionParam)
      return target && !target.isDigitized ? null : sectionParam
    }
    if (highlightedLotId && allLotsQuery.data) {
      return allLotsQuery.data.find((l) => l.id === highlightedLotId)?.sectionId ?? null
    }
    return null
  }, [sectionParam, sectionsQuery.data, highlightedLotId, allLotsQuery.data])

  function renderInspectorFooter(lot: Lot) {
    if (!canEdit) {
      return (
        <div
          className="flex items-center gap-2 rounded-[var(--radius-xl)] border px-3.5 py-3 text-caption font-medium"
          style={{
            backgroundColor: 'var(--color-brand-accent-soft)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <Eye
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--color-brand-accent-ink)' }}
            aria-hidden="true"
          />
          <span>View only. Ask a Manager to change this lot’s status or price.</span>
        </div>
      )
    }

    return (
      <StaffLotEditForm
        key={`${lot.id}-${lot.status}-${lot.price}-${lot.notes ?? ''}`}
        lot={lot}
        onSaved={(updated) => {
          toast({
            type: 'success',
            title: 'Lot updated',
            description: `${updated.code} is now ${updated.status}. The Lot Registry and customer map are updated.`,
          })
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
              Map Editor
            </h1>
            {!canEdit && (
              <span
                className="rounded-full border px-2.5 py-0.5 text-caption font-semibold"
                style={{
                  backgroundColor: 'var(--color-brand-accent-soft)',
                  borderColor: 'var(--color-brand-accent)',
                  color: 'var(--color-brand-accent-ink)',
                }}
              >
                View Only
              </span>
            )}
          </div>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {canEdit
              ? 'Click a lawn to zoom in, then click a lot to edit its status, price and notes'
              : 'You can view lots and their status. Editing is limited to Admins, Managers and Sales Agents.'}
          </p>
        </div>
      </header>

      <UnifiedParkMap
        mode="staff"
        activeSectionId={activeSectionId}
        highlightedLotId={highlightedLotId}
        headerBadge={!canEdit ? 'View Only' : undefined}
        onSelectSection={(nextId) => setSearchParams(nextId ? { section: nextId } : {})}
        renderInspectorFooter={renderInspectorFooter}
      />
    </div>
  )
}
