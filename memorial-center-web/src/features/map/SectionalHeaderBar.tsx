import { ChevronRight, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ParkSection } from '../../types/schemas'

interface SectionalHeaderBarProps {
  section: ParkSection | null
  availableLots: number
  onBackToOverview?: () => void
  headerBadge?: string
  rightSlot?: ReactNode
}

export function SectionalHeaderBar({
  section,
  availableLots,
  onBackToOverview,
  headerBadge,
  rightSlot,
}: SectionalHeaderBarProps) {
  return (
    <div
      className="relative z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 shadow-xs"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm min-w-0">
        <nav aria-label="Map section breadcrumb" className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors hover:bg-[#E6EFEA] cursor-pointer"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Park Overview</span>
          </button>

          <ChevronRight
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />

          <span
            className="font-semibold truncate"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {section?.name ?? 'Section Blueprint'}
          </span>

          {section && (
            <span
              className="ml-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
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

        <span
          className="rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums"
          style={{
            fontFamily: 'var(--font-mono)',
            backgroundColor: '#E8F4EE',
            borderColor: '#B8DEC9',
            color: 'var(--color-status-available)',
          }}
        >
          {availableLots} Available
        </span>

        {headerBadge && (
          <span
            className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
            }}
          >
            {headerBadge}
          </span>
        )}
      </div>

      {rightSlot && <div className="flex items-center gap-2 ml-auto">{rightSlot}</div>}
    </div>
  )
}
