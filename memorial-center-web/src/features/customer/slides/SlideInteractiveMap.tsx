import { useQuery } from '@tanstack/react-query'
import Fuse from 'fuse.js'
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flower2,
  Info,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trees,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { deceasedService } from '../../../services/deceasedService'
import { lotService } from '../../../services/lotService'
import { sectionService } from '../../../services/sectionService'
import {
  LOT_TIERS,
  LOT_TYPES,
  type DeceasedRecord,
  type Inquiry,
  type Lot,
  type LotTier,
  type LotType,
  type ParkSection,
} from '../../../types/schemas'
import { DEFAULT_MAP_FILTERS, filterLots, type MapFilters } from '../../map/mapConfig'
import { InquiryHoldForm } from '../InquiryHoldForm'

const UnifiedParkMap = lazy(() =>
  import('../../map/UnifiedParkMap').then((m) => ({ default: m.UnifiedParkMap })),
)

const EMPTY_SECTIONS: ParkSection[] = []
const EMPTY_LOTS: Lot[] = []
const EMPTY_DECEASED: DeceasedRecord[] = []

interface SlideInteractiveMapProps {
  isActive: boolean
  activeTab: 'locator' | 'browse'
  activeSectionId: string | null
  focusedBlockCode: string | null
  highlightedLotId: string | null
  filters: MapFilters
  focusSearchNonce: number
  onChangeTab: (tab: 'locator' | 'browse') => void
  onSelectSection: (sectionId: string | null) => void
  onFocusBlock: (blockCode: string | null) => void
  onZoomToPlot: (target: {
    sectionId: string | null
    blockCode: string | null
    lotId: string
  }) => void
  onFiltersChange: (next: MapFilters) => void
  onResetFilters: () => void
}

export function SlideInteractiveMap({
  isActive,
  activeTab,
  activeSectionId,
  focusedBlockCode,
  highlightedLotId,
  filters,
  focusSearchNonce,
  onChangeTab,
  onSelectSection,
  onFocusBlock,
  onZoomToPlot,
  onFiltersChange,
  onResetFilters,
}: SlideInteractiveMapProps) {
  const [hasMountedMap, setHasMountedMap] = useState(isActive)
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [prevFocusNonce, setPrevFocusNonce] = useState(focusSearchNonce)
  const [locatorQuery, setLocatorQuery] = useState('')
  const [submittedByLot, setSubmittedByLot] = useState<Record<string, Inquiry>>({})
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  if (isActive && !hasMountedMap) {
    setHasMountedMap(true)
  }

  if (focusSearchNonce !== prevFocusNonce) {
    setPrevFocusNonce(focusSearchNonce)
    if (isActive && activeTab === 'locator' && focusSearchNonce > 0) {
      setPanelCollapsed(false)
    }
  }

  useEffect(() => {
    if (isActive && activeTab === 'locator' && focusSearchNonce > 0) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus()
      }, 120)
      return () => window.clearTimeout(timer)
    }
  }, [isActive, activeTab, focusSearchNonce])

  const { data: sections = EMPTY_SECTIONS } = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const { data: allLots = EMPTY_LOTS } = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const {
    data: deceasedRecords = EMPTY_DECEASED,
    isLoading: deceasedLoading,
    isError: deceasedError,
    refetch: refetchDeceased,
  } = useQuery({
    queryKey: ['deceased'],
    queryFn: () => deceasedService.getAll(),
  })

  const sectionIdByName = useMemo(() => {
    const map = new Map<string, string>()
    for (const sec of sections) map.set(sec.name, sec.id)
    return map
  }, [sections])

  const lotById = useMemo(() => {
    const map = new Map<string, Lot>()
    for (const lot of allLots) map.set(lot.id, lot)
    return map
  }, [allLots])

  const deceasedByLotId = useMemo(() => {
    const map = new Map<string, DeceasedRecord>()
    for (const rec of deceasedRecords) map.set(rec.lotId, rec)
    return map
  }, [deceasedRecords])

  const resolvedSectionId = useMemo(() => {
    if (activeSectionId) {
      const target = sections.find((s) => s.id === activeSectionId)
      return target && !target.isDigitized ? null : activeSectionId
    }
    if (highlightedLotId) {
      return lotById.get(highlightedLotId)?.sectionId ?? null
    }
    return null
  }, [activeSectionId, sections, highlightedLotId, lotById])

  const fuse = useMemo(
    () =>
      new Fuse(deceasedRecords, {
        keys: ['fullName', 'lotCode', 'section', 'birthDate', 'deathDate'],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [deceasedRecords],
  )

  const trimmedQuery = locatorQuery.trim()
  const locatorResults = useMemo(() => {
    if (!trimmedQuery) return EMPTY_DECEASED
    return fuse.search(trimmedQuery).map((hit) => hit.item)
  }, [fuse, trimmedQuery])

  const scopeLots = useMemo(
    () =>
      resolvedSectionId
        ? allLots.filter((l) => l.sectionId === resolvedSectionId)
        : allLots,
    [allLots, resolvedSectionId],
  )

  const matchedIds = useMemo(
    () => filterLots(scopeLots, filters, 'customer'),
    [scopeLots, filters],
  )

  const matchedAvailableCount = useMemo(
    () =>
      scopeLots.filter((l) => l.status === 'Available' && matchedIds.has(l.id))
        .length,
    [scopeLots, matchedIds],
  )

  const isFilterDirty =
    filters.search !== DEFAULT_MAP_FILTERS.search ||
    filters.type !== DEFAULT_MAP_FILTERS.type ||
    filters.status !== DEFAULT_MAP_FILTERS.status ||
    filters.tier !== DEFAULT_MAP_FILTERS.tier ||
    filters.withTreesOnly !== DEFAULT_MAP_FILTERS.withTreesOnly

  function handleZoomResult(record: DeceasedRecord) {
    const lot = lotById.get(record.lotId)
    const sectionId = lot?.sectionId ?? sectionIdByName.get(record.section) ?? null
    const blockCode = lot?.blockCode ?? record.lotCode.split('-')[0] ?? null
    onZoomToPlot({ sectionId, blockCode, lotId: record.lotId })
  }

  function renderInspectorFooter(lot: Lot) {
    const submitted = submittedByLot[lot.id]

    if (submitted) {
      return (
        <div
          role="status"
          className="rounded-xl border p-4 space-y-2"
          style={{
            backgroundColor: '#E8F4EE',
            borderColor: '#B8DEC9',
            color: 'var(--color-ink-primary)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-status-available)' }}
              aria-hidden="true"
            />
            <span className="text-sm font-semibold">
              {submitted.type === 'Hold Request'
                ? 'Lot Hold Request Submitted'
                : 'Inquiry Submitted'}
            </span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
            Thank you, {submitted.customerName}. Our family concierge team will reach out shortly.
          </p>
          <div
            className="rounded-lg border bg-white px-3 py-2 text-xs"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <span style={{ color: 'var(--color-ink-secondary)' }}>Reference ID: </span>
            <span
              className="font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {submitted.id}
            </span>
          </div>
        </div>
      )
    }

    if (lot.status === 'Available') {
      return (
        <InquiryHoldForm
          key={lot.id}
          lot={lot}
          onSubmitted={(inquiry) =>
            setSubmittedByLot((prev) => ({
              ...prev,
              [lot.id]: inquiry,
            }))
          }
        />
      )
    }

    const deceased = lot.status === 'Occupied' ? deceasedByLotId.get(lot.id) : undefined

    return (
      <div className="space-y-3">
        {deceased && (
          <div
            className="rounded-xl border p-4 space-y-2"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <div
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Resting Place Record</span>
            </div>
            <p
              className="text-base font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {deceased.fullName}
            </p>
            <p
              className="flex items-center gap-1.5 text-xs"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {deceased.birthDate} – {deceased.deathDate} · Interred {deceased.intermentDate}
              </span>
            </p>
          </div>
        )}

        <div
          className="flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor:
              lot.status === 'Not for Sale' ? '#F0FDF4' : 'var(--color-surface-card)',
            borderColor:
              lot.status === 'Not for Sale' ? '#166534' : 'var(--color-border-subtle)',
            color:
              lot.status === 'Not for Sale' ? '#14532D' : 'var(--color-ink-secondary)',
          }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lot.status === 'Not for Sale'
              ? 'This plot is marked Not for Sale because it is occupied by a protected park tree. Please select an Available plot highlighted in green to submit an inquiry.'
              : lot.status === 'Reserved'
                ? 'This plot currently has an active reservation hold. Please select an Available plot (green) to submit an inquiry.'
                : 'This plot is currently unavailable for new inquiries. Please explore nearby Available plots highlighted in green.'}
          </span>
        </div>
      </div>
    )
  }

  return (
    <section
      aria-label="Interactive Park Map and Locator"
      className="relative h-full w-full overflow-hidden"
    >
      {/* Full-bleed MapLibre 3-stage drill-zoom map */}
      <div className="h-full w-full">
        {hasMountedMap ? (
          <Suspense
            fallback={
              <div
                className="flex h-full w-full items-center justify-center text-sm"
                style={{
                  backgroundColor: '#F4F7F5',
                  color: 'var(--color-ink-secondary)',
                }}
              >
                Loading Mt. Zion Rosales interactive map…
              </div>
            }
          >
            <UnifiedParkMap
              mode="customer"
              fullBleed
              isActive={isActive}
              hideBuiltInFilterBar
              panelLeftInset={!panelCollapsed}
              activeSectionId={resolvedSectionId}
              focusedBlockCode={focusedBlockCode}
              highlightedLotId={highlightedLotId}
              filters={filters}
              onFiltersChange={onFiltersChange}
              onFocusBlock={onFocusBlock}
              onSelectSection={onSelectSection}
              renderInspectorFooter={renderInspectorFooter}
            />
          </Suspense>
        ) : (
          <div className="h-full w-full" style={{ backgroundColor: '#F4F7F5' }} />
        )}
      </div>

      {/* Collapsed Mobile/Desktop Panel Re-open Pill */}
      {panelCollapsed && (
        <button
          type="button"
          onClick={() => setPanelCollapsed(false)}
          className={`absolute left-3 lg:left-16 z-[420] inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-md backdrop-blur-sm cursor-pointer ${
            resolvedSectionId ? 'top-20 sm:top-[72px]' : 'top-16 sm:top-14'
          }`}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-brand-primary)',
          }}
        >
          {activeTab === 'locator' ? (
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{activeTab === 'locator' ? 'Find a Loved One' : 'Browse Plots'}</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      {/* Docked Floating Left Panel (360px on desktop, collapsible) */}
      {!panelCollapsed && (
        <aside
          aria-label="Map search and plot filters"
          className="absolute left-3 right-3 sm:right-auto sm:w-[360px] lg:left-16 top-14 sm:top-3 z-[420] flex max-h-[calc(100%-76px)] flex-col rounded-2xl border shadow-lg backdrop-blur-sm overflow-hidden"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.97)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          {/* Panel Header + 2-Tab Switcher */}
          <div
            className="flex items-center gap-2 border-b p-3"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <div
              role="tablist"
              aria-label="Map explorer mode"
              className="flex flex-1 items-center gap-1 rounded-xl p-1"
              style={{ backgroundColor: 'var(--color-surface-subtle)' }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'locator'}
                onClick={() => onChangeTab('locator')}
                className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'locator' ? 'var(--color-brand-primary)' : 'transparent',
                  color:
                    activeTab === 'locator' ? '#FFFFFF' : 'var(--color-ink-secondary)',
                }}
              >
                Find a Loved One
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'browse'}
                onClick={() => onChangeTab('browse')}
                className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'browse' ? 'var(--color-brand-primary)' : 'transparent',
                  color:
                    activeTab === 'browse' ? '#FFFFFF' : 'var(--color-ink-secondary)',
                }}
              >
                Browse Plots
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPanelCollapsed(true)}
              aria-label="Collapse map panel"
              title="Collapse panel"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors hover:bg-black/5 cursor-pointer"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
              }}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Tab 1: Find a Loved One */}
          {activeTab === 'locator' && (
            <div className="flex flex-col gap-3 overflow-y-auto p-3.5">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4"
                  style={{ color: 'var(--color-ink-secondary)' }}
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={locatorQuery}
                  onChange={(e) => setLocatorQuery(e.target.value)}
                  placeholder="Enter name, section, or lot code..."
                  aria-label="Search deceased records by name, section, or lot code"
                  className="w-full rounded-xl border py-2.5 pl-9 pr-8 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#2E5E4E]/20"
                  style={{
                    backgroundColor: 'var(--color-surface-canvas)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-primary)',
                  }}
                />
                {trimmedQuery && (
                  <button
                    type="button"
                    onClick={() => setLocatorQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 rounded p-1 cursor-pointer"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                Displays public resting-place location only.
              </p>

              {deceasedLoading && (
                <div className="space-y-2">
                  {[1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-16 animate-pulse rounded-xl border"
                      style={{
                        backgroundColor: 'var(--color-surface-canvas)',
                        borderColor: 'var(--color-border-subtle)',
                      }}
                    />
                  ))}
                </div>
              )}

              {deceasedError && (
                <div
                  role="alert"
                  className="rounded-xl border p-3 text-xs space-y-2"
                  style={{
                    backgroundColor: '#FBECEB',
                    borderColor: '#E9B9B5',
                    color: 'var(--color-status-maintenance)',
                  }}
                >
                  <p>Unable to load memorial locator directory.</p>
                  <button
                    type="button"
                    onClick={() => void refetchDeceased()}
                    className="rounded-lg border bg-white px-2.5 py-1 font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!deceasedLoading && !deceasedError && !trimmedQuery && (
                <div
                  className="rounded-xl border p-3.5 text-xs space-y-1.5"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {deceasedRecords.length === 0
                        ? 'Public Directory Ready'
                        : `${deceasedRecords.length} Records Indexed`}
                    </span>
                  </div>
                  <p className="leading-relaxed">
                    {deceasedRecords.length === 0
                      ? 'Interment records added by park staff will appear here for guided map zoom.'
                      : 'Search by surname, full name, or lot code (e.g. L0001-A) to zoom directly to a plot.'}
                  </p>
                </div>
              )}

              {!deceasedLoading && !deceasedError && trimmedQuery && locatorResults.length === 0 && (
                <div
                  role="status"
                  className="rounded-xl border p-3.5 text-xs space-y-2"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <p className="font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                    No matching record found
                  </p>
                  <p>Try searching by surname only or contact the Admin Office.</p>
                </div>
              )}

              {!deceasedLoading && !deceasedError && trimmedQuery && locatorResults.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                    {locatorResults.length} {locatorResults.length === 1 ? 'match' : 'matches'} found
                  </p>
                  {locatorResults.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border p-2.5"
                      style={{
                        backgroundColor: 'var(--color-surface-canvas)',
                        borderColor: 'var(--color-border-subtle)',
                      }}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p
                          className="truncate text-xs font-semibold"
                          style={{ color: 'var(--color-ink-primary)' }}
                        >
                          {record.fullName}
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                          {record.birthDate} – {record.deathDate}
                        </p>
                        <p
                          className="flex items-center gap-1 truncate text-[11px] font-medium"
                          style={{
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--color-brand-primary)',
                          }}
                        >
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {record.section} · {record.lotCode}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleZoomResult(record)}
                        className="shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
                        style={{ backgroundColor: 'var(--color-brand-primary)' }}
                      >
                        Zoom to Plot →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Browse Plots (Synced directly with UnifiedParkMap filters) */}
          {activeTab === 'browse' && (
            <div className="flex flex-col gap-3.5 overflow-y-auto p-3.5">
              {/* Live Available Counter + Scope */}
              <div
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div>
                  <p
                    className="text-lg font-semibold leading-tight tabular-nums"
                    style={{
                      fontFamily: 'var(--font-display)',
                      color: 'var(--color-brand-primary)',
                    }}
                  >
                    {matchedAvailableCount.toLocaleString()} Available
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                    {resolvedSectionId
                      ? 'Matching in active section'
                      : 'Matching across 12 park sections'}
                  </p>
                </div>
                {isFilterDirty && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    style={{
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Search by Lot Code */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: 'var(--color-ink-secondary)' }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
                  placeholder="Filter by lot code (e.g. L0001-A)"
                  aria-label="Filter by lot code"
                  className="w-full rounded-xl border py-2 pl-8 pr-7 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-surface-canvas)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-primary)',
                  }}
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => onFiltersChange({ ...filters, search: '' })}
                    aria-label="Clear lot code filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Lot Type Chips */}
              <div className="space-y-1.5">
                <p
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  Lot Type
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...LOT_TYPES] as const).map((lotType) => {
                    const active = filters.type === lotType
                    const shortLabel =
                      lotType === 'Lawn Lot'
                        ? 'Lawn'
                        : lotType === 'Garden Lot'
                          ? 'Garden'
                          : lotType === 'Columbarium Niche'
                            ? 'Columbarium'
                            : lotType
                    return (
                      <button
                        key={lotType}
                        type="button"
                        onClick={() =>
                          onFiltersChange({ ...filters, type: lotType as 'All' | LotType })
                        }
                        className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? 'var(--color-brand-primary)'
                            : 'var(--color-surface-canvas)',
                          borderColor: active
                            ? 'var(--color-brand-primary)'
                            : 'var(--color-border-subtle)',
                          color: active ? '#FFFFFF' : 'var(--color-ink-primary)',
                        }}
                      >
                        {shortLabel}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Tier Chips */}
              <div className="space-y-1.5">
                <p
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  Tier
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...LOT_TIERS] as const).map((tier) => {
                    const active = filters.tier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          onFiltersChange({ ...filters, tier: tier as 'All' | LotTier })
                        }
                        className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? 'var(--color-brand-accent-soft)'
                            : 'var(--color-surface-canvas)',
                          borderColor: active
                            ? 'var(--color-brand-accent)'
                            : 'var(--color-border-subtle)',
                          color: active ? '#8F7032' : 'var(--color-ink-primary)',
                        }}
                      >
                        {tier}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Status & With Trees Row */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="browse-status-select"
                    className="block text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    Status
                  </label>
                  <select
                    id="browse-status-select"
                    value={filters.status}
                    onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
                    className="w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--color-surface-canvas)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Available">Available</option>
                    <option value="Not for Sale">Not for Sale (Trees)</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() =>
                      onFiltersChange({ ...filters, withTreesOnly: !filters.withTreesOnly })
                    }
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: filters.withTreesOnly
                        ? '#DCFCE7'
                        : 'var(--color-surface-canvas)',
                      borderColor: filters.withTreesOnly
                        ? '#166534'
                        : 'var(--color-border-subtle)',
                      color: filters.withTreesOnly
                        ? '#14532D'
                        : 'var(--color-ink-primary)',
                    }}
                  >
                    <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tree Plots</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      )}
    </section>
  )
}
