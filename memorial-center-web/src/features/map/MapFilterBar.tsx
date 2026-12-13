import { RotateCcw, Search, SlidersHorizontal, Trees, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  LOT_STATUSES,
  LOT_TIERS,
  LOT_TYPES,
  type LotTier,
  type LotType,
} from '../../types/schemas'
import {
  DEFAULT_MAP_FILTERS,
  type MapFilters,
  type MapMode,
  type PriceRangeFilter,
} from './mapConfig'

interface MapFilterBarProps {
  filters: MapFilters
  mode: MapMode
  totalCount: number
  matchedCount: number
  onChange: (next: MapFilters) => void
  onReset: () => void
}

export function MapFilterBar({
  filters,
  mode,
  totalCount,
  matchedCount,
  onChange,
  onReset,
}: MapFilterBarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const activePopoverFilterCount = [
    filters.type !== DEFAULT_MAP_FILTERS.type,
    filters.status !== DEFAULT_MAP_FILTERS.status,
    filters.tier !== DEFAULT_MAP_FILTERS.tier,
    filters.priceRange !== DEFAULT_MAP_FILTERS.priceRange,
    filters.withTreesOnly !== DEFAULT_MAP_FILTERS.withTreesOnly,
  ].filter(Boolean).length

  const isDirty =
    filters.search !== DEFAULT_MAP_FILTERS.search || activePopoverFilterCount > 0

  const statusOptions =
    mode === 'customer' ? ['Available', 'Not for Sale', 'Unavailable'] : [...LOT_STATUSES]

  useEffect(() => {
    if (!isOpen) return

    function handleMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative flex items-center gap-2">
      {/* Compact Lot Code Search */}
      <div className="relative w-40 sm:w-52">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
          style={{ color: 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search lot code"
          aria-label="Search lot code"
          className="w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none transition-colors"
          style={{
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
            fontFamily: 'var(--font-sans)',
          }}
        />
        {filters.search && (
          <button
            type="button"
            onClick={() => onChange({ ...filters, search: '' })}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer hover:bg-black/5"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Filters Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
        style={{
          backgroundColor:
            isOpen || activePopoverFilterCount > 0
              ? 'var(--color-surface-subtle)'
              : 'var(--color-surface-canvas)',
          borderColor:
            isOpen || activePopoverFilterCount > 0
              ? 'var(--color-brand-primary)'
              : 'var(--color-border-subtle)',
          color:
            isOpen || activePopoverFilterCount > 0
              ? 'var(--color-brand-primary)'
              : 'var(--color-ink-primary)',
        }}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Filters</span>
        {activePopoverFilterCount > 0 && (
          <span
            className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
            style={{
              backgroundColor: 'var(--color-brand-accent)',
              color: '#FFFFFF',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {activePopoverFilterCount}
          </span>
        )}
      </button>

      {/* Filters Dropdown Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Map lot filters"
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-xl border p-3.5 shadow-lg z-[600] space-y-3"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              Filter Lots
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close filters"
              className="rounded p-0.5 cursor-pointer hover:bg-black/5"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-xs">
              <span className="block font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                Type
              </span>
              <select
                aria-label="Filter by lot type"
                value={filters.type}
                onChange={(e) => onChange({ ...filters, type: e.target.value as 'All' | LotType })}
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                <option value="All">All Types</option>
                {LOT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="block font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                Status
              </span>
              <select
                aria-label="Filter by lot status"
                value={filters.status}
                onChange={(e) => onChange({ ...filters, status: e.target.value })}
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                <option value="All">All Statuses</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="block font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                Tier
              </span>
              <select
                aria-label="Filter by lot tier"
                value={filters.tier}
                onChange={(e) => onChange({ ...filters, tier: e.target.value as 'All' | LotTier })}
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                <option value="All">All Tiers</option>
                {LOT_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="block font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                Price
              </span>
              <select
                aria-label="Filter by price range"
                value={filters.priceRange}
                onChange={(e) =>
                  onChange({ ...filters, priceRange: e.target.value as PriceRangeFilter })
                }
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                <option value="all">All Prices</option>
                <option value="under-100k">Under ₱100,000</option>
                <option value="100k-250k">₱100k – ₱250k</option>
                <option value="above-250k">Above ₱250,000</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            aria-pressed={filters.withTreesOnly}
            onClick={() => onChange({ ...filters, withTreesOnly: !filters.withTreesOnly })}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: filters.withTreesOnly
                ? 'var(--color-brand-primary)'
                : 'var(--color-surface-canvas)',
              borderColor: filters.withTreesOnly
                ? 'var(--color-brand-primary)'
                : 'var(--color-border-subtle)',
              color: filters.withTreesOnly ? '#FFFFFF' : 'var(--color-ink-primary)',
            }}
          >
            <Trees className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>With Trees Only</span>
          </button>

          <div
            className="flex items-center justify-between border-t pt-2.5 text-xs"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <span
              className="font-medium tabular-nums"
              style={{
                color: 'var(--color-ink-secondary)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {matchedCount}/{totalCount} lots
            </span>

            {isDirty && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-brand-primary)',
                }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
