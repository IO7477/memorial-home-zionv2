import { useQuery } from '@tanstack/react-query'
import Fuse from 'fuse.js'
import {
  Calendar,
  Check,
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
} from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { StatusBadge } from '../../../components/StatusBadge'
import { Button } from '../../../components/ui/Button'
import { DataState } from '../../../components/ui/DataState'
import { SearchField } from '../../../components/ui/SearchField'
import { deceasedService } from '../../../services/deceasedService'
import { lotService } from '../../../services/lotService'
import { sectionService } from '../../../services/sectionService'
import {
  LOT_TIERS,
  LOT_TYPES,
  type DeceasedRecord,
  type Inquiry,
  type InquiryType,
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
  quickLocatorQuery?: { query: string; nonce: number }
  onChangeTab: (tab: 'locator' | 'browse') => void
  onSelectSection: (sectionId: string | null) => void
  onFocusBlock: (blockCode: string | null) => void
  onZoomToPlot: (target: {
    sectionId: string | null
    blockCode: string | null
    lotId: string
  }) => void
  onGoToPackages: () => void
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
  quickLocatorQuery,
  onChangeTab,
  onSelectSection,
  onFocusBlock,
  onZoomToPlot,
  onGoToPackages,
  onFiltersChange,
  onResetFilters,
}: SlideInteractiveMapProps) {
  const [hasMountedMap, setHasMountedMap] = useState(isActive)
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [prevFocusNonce, setPrevFocusNonce] = useState(focusSearchNonce)
  const [prevQuickNonce, setPrevQuickNonce] = useState(quickLocatorQuery?.nonce ?? 0)
  const [locatorQuery, setLocatorQuery] = useState('')
  const [submittedByLot, setSubmittedByLot] = useState<Record<string, Inquiry>>({})
  const [activeFormByLot, setActiveFormByLot] = useState<Record<string, InquiryType>>({})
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

  if (quickLocatorQuery && quickLocatorQuery.nonce !== prevQuickNonce) {
    setPrevQuickNonce(quickLocatorQuery.nonce)
    if (quickLocatorQuery.query) {
      setLocatorQuery(quickLocatorQuery.query)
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

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const deceasedQuery = useQuery({
    queryKey: ['deceased'],
    queryFn: () => deceasedService.getAll(),
  })

  const sections = sectionsQuery.data ?? EMPTY_SECTIONS
  const allLots = lotsQuery.data ?? EMPTY_LOTS
  const deceasedRecords = deceasedQuery.data ?? EMPTY_DECEASED
  const deceasedLoading = deceasedQuery.isLoading
  const deceasedError = deceasedQuery.isError

  const mapError = sectionsQuery.isError || lotsQuery.isError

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

  function handleShowNearbyAvailable(lot: Lot) {
    onFiltersChange({ ...filters, status: 'Available' })
    onChangeTab('browse')
    if (lot.sectionId) {
      onSelectSection(lot.sectionId)
    }
  }

  function renderInspectorFooter(lot: Lot) {
    const submitted = submittedByLot[lot.id]

    if (submitted) {
      const isHold = submitted.type === 'Hold Request'
      const firstName = submitted.customerName.trim().split(/\s+/)[0] || submitted.customerName

      return (
        <div
          role="status"
          className="rounded-[var(--radius-xl)] border p-4 space-y-3"
          style={{
            backgroundColor: 'var(--color-status-success-soft)',
            borderColor: 'var(--color-lot-available-border)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--color-lot-available)' }}
              aria-hidden="true"
            />
            <span className="text-heading-m">
              {isHold ? 'Lot Hold Request Submitted' : 'Inquiry Submitted'}
            </span>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <div className="space-y-0.5">
              <span
                className="block text-overline"
                style={{ color: 'var(--color-ink-secondary)' }}
              >
                Reference ID
              </span>
              <span
                className="text-mono-s font-bold"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                {submitted.id}
              </span>
            </div>
            {isHold && <StatusBadge status="Reserved" size="sm" />}
          </div>

          <p className="text-body-s leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
            {isHold
              ? `We’re holding ${lot.code} for you for 7 days. A Rosales advisor will call you within 24 hours to arrange a site visit and payment.`
              : `Thanks, ${firstName}. A Rosales advisor will reply about ${lot.code} within 24 hours by text or call. The lot stays available to others until you place a hold.`}
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              kind="secondary"
              size="sm"
              onClick={() =>
                setSubmittedByLot((prev) => {
                  const next = { ...prev }
                  delete next[lot.id]
                  return next
                })
              }
            >
              Back to map
            </Button>
            <Button kind="primary" size="sm" onClick={onGoToPackages}>
              See packages
            </Button>
          </div>
        </div>
      )
    }

    if (lot.status === 'Available') {
      const openFormType = activeFormByLot[lot.id]

      if (!openFormType) {
        return (
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              kind="secondary"
              fullWidth
              onClick={() =>
                setActiveFormByLot((prev) => ({ ...prev, [lot.id]: 'Inquiry' }))
              }
            >
              Send Inquiry
            </Button>
            <Button
              kind="primary"
              fullWidth
              onClick={() =>
                setActiveFormByLot((prev) => ({ ...prev, [lot.id]: 'Hold Request' }))
              }
            >
              Request 7-day Hold
            </Button>
          </div>
        )
      }

      return (
        <InquiryHoldForm
          key={`${lot.id}-${openFormType}`}
          lot={lot}
          initialType={openFormType}
          onCancel={() =>
            setActiveFormByLot((prev) => {
              const next = { ...prev }
              delete next[lot.id]
              return next
            })
          }
          onSubmitted={(inquiry) => {
            setActiveFormByLot((prev) => {
              const next = { ...prev }
              delete next[lot.id]
              return next
            })
            setSubmittedByLot((prev) => ({
              ...prev,
              [lot.id]: inquiry,
            }))
          }}
        />
      )
    }

    const deceased = lot.status === 'Occupied' ? deceasedByLotId.get(lot.id) : undefined

    return (
      <div className="space-y-3">
        {lot.status === 'Occupied' && (
          <>
            {deceased && (
              <div
                className="rounded-[var(--radius-xl)] border p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div
                  className="flex items-center gap-2 text-overline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resting Place Record</span>
                </div>
                <p
                  className="text-display-s font-medium"
                  style={{ color: 'var(--color-ink-primary)' }}
                >
                  {deceased.fullName}
                </p>
                <p
                  className="flex items-center gap-1.5 text-caption"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {deceased.birthDate} – {deceased.deathDate} · Interred{' '}
                    {deceased.intermentDate}
                  </span>
                </p>
              </div>
            )}

            <div
              className="rounded-[var(--radius-xl)] border p-3.5 space-y-3 text-body-s"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
              }}
            >
              <p className="leading-relaxed">
                This lot isn’t available for purchase. Nearby available lots are shown in
                green on the map.
              </p>
              <Button
                kind="secondary"
                size="sm"
                fullWidth
                onClick={() => handleShowNearbyAvailable(lot)}
              >
                Show available lots nearby
              </Button>
            </div>
          </>
        )}

        {lot.status !== 'Occupied' && (
          <div
            className="flex items-start gap-2.5 rounded-[var(--radius-xl)] border p-3.5 text-caption leading-relaxed"
            style={{
              backgroundColor:
                lot.status === 'Not for Sale'
                  ? 'var(--color-lot-not-for-sale-soft)'
                  : 'var(--color-surface-card)',
              borderColor:
                lot.status === 'Not for Sale'
                  ? 'var(--color-lot-not-for-sale-border)'
                  : 'var(--color-border-subtle)',
              color:
                lot.status === 'Not for Sale'
                  ? 'var(--color-lot-not-for-sale)'
                  : 'var(--color-ink-secondary)',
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
        )}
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
        {mapError ? (
          <div
            className="flex h-full w-full items-center justify-center p-6"
            style={{ backgroundColor: 'var(--color-surface-canvas)' }}
          >
            <div
              className="w-full max-w-md rounded-[var(--radius-xl)] border"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <DataState
                kind="error"
                title="Unable to load the park map right now."
                description="Check your connection and try again. You can still browse packages or call the park office."
                actionLabel="Retry"
                onAction={() => {
                  void sectionsQuery.refetch()
                  void lotsQuery.refetch()
                }}
              />
            </div>
          </div>
        ) : hasMountedMap ? (
          <Suspense
            fallback={
              <div
                className="flex h-full w-full items-center justify-center text-body-s"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  color: 'var(--color-ink-secondary)',
                }}
              >
                Loading park map…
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
          <div
            className="h-full w-full"
            style={{ backgroundColor: 'var(--color-surface-subtle)' }}
          />
        )}
      </div>

      {/* Collapsed Mobile/Desktop Panel Re-open Pill */}
      {panelCollapsed && (
        <button
          type="button"
          onClick={() => setPanelCollapsed(false)}
          className={`absolute left-3 lg:left-16 z-[420] inline-flex items-center gap-2 rounded-[var(--radius-lg)] border px-3.5 py-2 text-label-s font-semibold backdrop-blur-sm cursor-pointer ${
            resolvedSectionId ? 'top-20 sm:top-[72px]' : 'top-16 sm:top-14'
          }`}
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-brand-primary)',
            boxShadow: 'var(--shadow-popover)',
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
          className="absolute left-3 right-3 sm:right-auto sm:w-[360px] lg:left-16 top-14 sm:top-3 z-[420] flex max-h-[calc(100%-76px)] flex-col rounded-[var(--radius-xl)] border backdrop-blur-sm overflow-hidden"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-popover)',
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
              className="flex flex-1 items-center gap-1 rounded-[var(--radius-lg)] p-1"
              style={{ backgroundColor: 'var(--color-surface-subtle)' }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'locator'}
                onClick={() => onChangeTab('locator')}
                className="flex-1 rounded-[var(--radius-md)] px-2.5 py-1.5 text-caption font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'locator' ? 'var(--color-brand-primary)' : 'transparent',
                  color:
                    activeTab === 'locator'
                      ? 'var(--color-ink-inverse)'
                      : 'var(--color-ink-secondary)',
                }}
              >
                Find a Loved One
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'browse'}
                onClick={() => onChangeTab('browse')}
                className="flex-1 rounded-[var(--radius-md)] px-2.5 py-1.5 text-caption font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'browse' ? 'var(--color-brand-primary)' : 'transparent',
                  color:
                    activeTab === 'browse'
                      ? 'var(--color-ink-inverse)'
                      : 'var(--color-ink-secondary)',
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
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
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
              <SearchField
                ref={searchInputRef}
                value={locatorQuery}
                onChange={(e) => setLocatorQuery(e.target.value)}
                onClear={() => setLocatorQuery('')}
                placeholder="Name, section or lot code"
                aria-label="Search deceased records by name, section, or lot code"
              />

              <div className="flex items-center justify-between gap-2 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                <span>Displays public resting-place location only.</span>
                {trimmedQuery && !deceasedLoading && !deceasedError && (
                  <span className="font-semibold shrink-0" style={{ color: 'var(--color-ink-primary)' }}>
                    {locatorResults.length} found
                  </span>
                )}
              </div>

              {deceasedLoading && <DataState kind="loading" rows={2} className="px-0 py-3" />}

              {deceasedError && (
                <DataState
                  kind="error"
                  title="Unable to load memorial locator directory."
                  actionLabel="Retry"
                  onAction={() => void deceasedQuery.refetch()}
                  className="px-2 py-4"
                />
              )}

              {!deceasedLoading && !deceasedError && !trimmedQuery && (
                <div
                  className="rounded-[var(--radius-lg)] border p-3.5 text-caption space-y-1.5"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <div
                    className="flex items-center gap-1.5 font-semibold"
                    style={{ color: 'var(--color-brand-primary)' }}
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {deceasedRecords.length === 0
                        ? 'Public Directory Ready'
                        : `${deceasedRecords.length} Records Indexed`}
                    </span>
                  </div>
                  <p className="leading-relaxed">
                    Directory is ready. Search by surname for the best results.
                  </p>
                </div>
              )}

              {!deceasedLoading && !deceasedError && trimmedQuery && locatorResults.length === 0 && (
                <div
                  role="status"
                  className="rounded-[var(--radius-lg)] border p-4 text-caption space-y-2.5"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <p className="text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                    No matching record found
                  </p>
                  <p className="leading-relaxed">
                    Try searching by surname only, or check the spelling. Still can’t find
                    them? Call the park office at (075) 582-4190.
                  </p>
                  <Button
                    kind="secondary"
                    size="sm"
                    onClick={() => setLocatorQuery('')}
                  >
                    Clear Search
                  </Button>
                </div>
              )}

              {!deceasedLoading && !deceasedError && trimmedQuery && locatorResults.length > 0 && (
                <div className="space-y-2">
                  {locatorResults.map((record) => {
                    const isLocated = highlightedLotId === record.lotId
                    return (
                      <div
                        key={record.id}
                        className="flex items-center justify-between gap-2.5 rounded-[var(--radius-lg)] border p-2.5"
                        style={{
                          backgroundColor: isLocated
                            ? 'var(--color-status-success-soft)'
                            : 'var(--color-surface-canvas)',
                          borderColor: isLocated
                            ? 'var(--color-lot-available-border)'
                            : 'var(--color-border-subtle)',
                        }}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p
                            className="truncate text-label-s font-semibold"
                            style={{ color: 'var(--color-ink-primary)' }}
                          >
                            {record.fullName}
                          </p>
                          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {record.birthDate} – {record.deathDate}
                          </p>
                          <p
                            className="flex items-center gap-1 truncate text-mono-s font-medium"
                            style={{ color: 'var(--color-brand-primary)' }}
                          >
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {record.section} · {record.lotCode}
                            </span>
                          </p>
                        </div>

                        {isLocated ? (
                          <span
                            className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1.5 text-caption font-semibold"
                            style={{
                              backgroundColor: 'var(--color-surface-card)',
                              borderColor: 'var(--color-lot-available-border)',
                              color: 'var(--color-lot-available)',
                            }}
                          >
                            <span>Located</span>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            kind="primary"
                            onClick={() => handleZoomResult(record)}
                            className="shrink-0"
                          >
                            Zoom to Plot →
                          </Button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Browse Plots (Synced directly with UnifiedParkMap filters) */}
          {activeTab === 'browse' && (
            <div className="flex flex-col gap-3.5 overflow-y-auto p-3.5">
              {/* Live Available Counter + Scope */}
              <div
                className="flex items-center justify-between gap-2 rounded-[var(--radius-lg)] border px-3 py-2.5"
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
                    {matchedAvailableCount.toLocaleString('en-PH')} Available
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {resolvedSectionId
                      ? 'Matching in active section'
                      : `Matching across ${sections.length || 17} park sections`}
                  </p>
                </div>
                {isFilterDirty && (
                  <Button
                    kind="secondary"
                    size="sm"
                    onClick={onResetFilters}
                    leftIcon={<RotateCcw className="h-3 w-3" aria-hidden="true" />}
                  >
                    Reset
                  </Button>
                )}
              </div>

              {/* Search by Lot Code */}
              <SearchField
                value={filters.search}
                onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
                onClear={() => onFiltersChange({ ...filters, search: '' })}
                placeholder="Filter by lot code (e.g. L0001-A)"
                aria-label="Filter by lot code"
              />

              {/* Lot Type Chips */}
              <div className="space-y-1.5">
                <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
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
                        className="rounded-full border px-2.5 py-1 text-caption font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? 'var(--color-brand-primary)'
                            : 'var(--color-surface-canvas)',
                          borderColor: active
                            ? 'var(--color-brand-primary)'
                            : 'var(--color-border-subtle)',
                          color: active
                            ? 'var(--color-ink-inverse)'
                            : 'var(--color-ink-primary)',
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
                <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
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
                        className="rounded-full border px-2.5 py-1 text-caption font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? 'var(--color-brand-accent-soft)'
                            : 'var(--color-surface-canvas)',
                          borderColor: active
                            ? 'var(--color-brand-accent)'
                            : 'var(--color-border-subtle)',
                          color: active
                            ? 'var(--color-brand-accent-ink)'
                            : 'var(--color-ink-primary)',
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
                    className="block text-overline"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    Status
                  </label>
                  <select
                    id="browse-status-select"
                    value={filters.status}
                    onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
                    className="h-9 w-full rounded-[var(--radius-md)] border px-2.5 text-caption outline-none"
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
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 text-caption font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: filters.withTreesOnly
                        ? 'var(--color-lot-not-for-sale-soft)'
                        : 'var(--color-surface-canvas)',
                      borderColor: filters.withTreesOnly
                        ? 'var(--color-lot-not-for-sale-border)'
                        : 'var(--color-border-subtle)',
                      color: filters.withTreesOnly
                        ? 'var(--color-lot-not-for-sale)'
                        : 'var(--color-ink-primary)',
                    }}
                  >
                    <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>With Trees</span>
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
