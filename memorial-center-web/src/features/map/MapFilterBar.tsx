import { RotateCcw, Search, Trees } from 'lucide-react'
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
  const isDirty =
    filters.search !== DEFAULT_MAP_FILTERS.search ||
    filters.type !== DEFAULT_MAP_FILTERS.type ||
    filters.status !== DEFAULT_MAP_FILTERS.status ||
    filters.priceRange !== DEFAULT_MAP_FILTERS.priceRange ||
    filters.tier !== DEFAULT_MAP_FILTERS.tier ||
    filters.withTreesOnly !== DEFAULT_MAP_FILTERS.withTreesOnly

  const statusOptions = mode === 'customer' ? ['Available', 'Unavailable'] : [...LOT_STATUSES]

  return (
    <div
      className="pointer-events-auto rounded-xl border p-2.5 sm:p-3 shadow-sm backdrop-blur-sm"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search lot code (e.g. L0001-A)"
            aria-label="Search by lot code"
            className="w-full rounded-lg border py-1.5 pl-8 pr-2.5 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
        </div>

        <select
          aria-label="Filter by lot type"
          value={filters.type}
          onChange={(e) => onChange({ ...filters, type: e.target.value as 'All' | LotType })}
          className="rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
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

        <select
          aria-label="Filter by lot status"
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
          className="rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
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

        <select
          aria-label="Filter by lot tier"
          value={filters.tier}
          onChange={(e) => onChange({ ...filters, tier: e.target.value as 'All' | LotTier })}
          className="rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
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

        <select
          aria-label="Filter by price range"
          value={filters.priceRange}
          onChange={(e) =>
            onChange({ ...filters, priceRange: e.target.value as PriceRangeFilter })
          }
          className="rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <option value="all">All Prices</option>
          <option value="under-100k">Under ₱100,000</option>
          <option value="100k-250k">₱100,000 – ₱250,000</option>
          <option value="above-250k">Above ₱250,000</option>
        </select>

        <button
          type="button"
          aria-pressed={filters.withTreesOnly}
          onClick={() => onChange({ ...filters, withTreesOnly: !filters.withTreesOnly })}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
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

        <div className="ml-auto flex items-center gap-2">
          <span
            className="text-xs font-medium tabular-nums"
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
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
