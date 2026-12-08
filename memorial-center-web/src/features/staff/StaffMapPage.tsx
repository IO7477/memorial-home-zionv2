import { useSearchParams } from 'react-router-dom'
import { BlueprintMap } from '../map/BlueprintMap'

export function StaffMapPage() {
  const [searchParams] = useSearchParams()
  const highlightedLotId = searchParams.get('lot')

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
            Park Lot Blueprint
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Inspect real-time lot statuses across all 40 parcels, filter inventory, and review plot
            details.
          </p>
        </div>
      </header>

      <BlueprintMap mode="staff" highlightedLotId={highlightedLotId} />
    </div>
  )
}
