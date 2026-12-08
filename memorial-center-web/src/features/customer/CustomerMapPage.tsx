import { useSearchParams } from 'react-router-dom'
import { BlueprintMap } from '../map/BlueprintMap'

export function CustomerMapPage() {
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
            Customer Portal
          </span>
          <h1
            className="mt-1 text-2xl sm:text-3xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Interactive Park Lot Map
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Explore available Lawn, Garden, Family Estate, and Columbarium Niche plots across Lawn A
            and Lawn B. Select any plot to inspect availability and plan pricing.
          </p>
        </div>
      </header>

      <BlueprintMap mode="customer" highlightedLotId={highlightedLotId} />
    </div>
  )
}
