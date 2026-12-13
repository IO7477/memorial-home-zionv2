import { ArrowLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ParkSection } from '../../types/schemas'

interface SectionalHeaderBarProps {
  section: ParkSection | null
  availableLots: number
  focusedBlockCode?: string | null
  onBackToOverview?: () => void
  onBackToSection?: () => void
  headerBadge?: string
  rightSlot?: ReactNode
}

export function SectionalHeaderBar({
  section,
  availableLots,
  focusedBlockCode = null,
  onBackToOverview,
  onBackToSection,
  headerBadge,
  rightSlot,
}: SectionalHeaderBarProps) {
  const sectionLabel = section?.name ?? 'Section Blueprint'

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
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-[#DCE9E2] cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-brand-primary)',
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Back to Overview</span>
          </button>

          <ChevronRight
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />

          {focusedBlockCode && onBackToSection ? (
            <button
              type="button"
              onClick={onBackToSection}
              className="rounded-lg px-2 py-1 font-semibold truncate transition-colors hover:bg-[#E6EFEA] cursor-pointer"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {sectionLabel}
            </button>
          ) : (
            <span
              className="font-semibold truncate px-1"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {sectionLabel}
            </span>
          )}

          {section && !focusedBlockCode && (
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

          {focusedBlockCode && (
            <>
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--color-ink-secondary)' }}
                aria-hidden="true"
              />
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-brand-accent-soft)',
                  borderColor: 'var(--color-brand-accent)',
                  color: 'var(--color-brand-primary)',
                }}
              >
                Block {focusedBlockCode}
              </span>
            </>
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
