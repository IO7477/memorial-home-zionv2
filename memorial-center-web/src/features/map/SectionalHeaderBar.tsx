import { ChevronRight, MapPin } from 'lucide-react'
import type { ParkSection } from '../../types/schemas'

interface SectionalHeaderBarProps {
  section: ParkSection | null
  totalLots: number
  availableLots: number
  onBackToOverview: () => void
}

export function SectionalHeaderBar({
  section,
  totalLots,
  availableLots,
  onBackToOverview,
}: SectionalHeaderBarProps) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 shadow-xs"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <nav aria-label="Map section breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium transition-colors hover:bg-[#E6EFEA] cursor-pointer"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Park Overview</span>
        </button>

        <ChevronRight
          className="h-4 w-4 shrink-0"
          style={{ color: 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />

        <span
          className="font-semibold"
          style={{
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink-primary)',
          }}
        >
          {section?.name ?? 'Section Blueprint'}
        </span>

        {section && (
          <span
            className="ml-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-brand-accent-soft)',
              borderColor: 'var(--color-brand-accent)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {section.pageRef}
          </span>
        )}
      </nav>

      <div className="flex items-center gap-2 text-xs">
        <span
          className="rounded-lg border px-2.5 py-1 font-medium tabular-nums"
          style={{
            fontFamily: 'var(--font-mono)',
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          {totalLots} Total
        </span>
        <span
          className="rounded-lg border px-2.5 py-1 font-semibold tabular-nums"
          style={{
            fontFamily: 'var(--font-mono)',
            backgroundColor: '#E8F4EE',
            borderColor: '#B8DEC9',
            color: 'var(--color-status-available)',
          }}
        >
          {availableLots} Available
        </span>
      </div>
    </div>
  )
}
