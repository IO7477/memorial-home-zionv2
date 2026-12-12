import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, RotateCcw, Trees, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { StatusBadge } from '../../components/StatusBadge'
import { lotService } from '../../services/lotService'
import type { Lot, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { BlueprintPickerController } from './BlueprintPickerController'
import { LotInspectorDrawer } from './LotInspectorDrawer'
import {
  DEFAULT_MAP_FILTERS,
  filterLots,
  getLotPolygonStyle,
  MAP_BOUNDS,
  type MapFilters,
  type MapMode,
} from './mapConfig'
import { MapFilterBar } from './MapFilterBar'
import { MapLegend } from './MapLegend'
import { SectionalHeaderBar } from './SectionalHeaderBar'
import { getSectionVectorBackdropUri } from './sectionVectors'

interface BlueprintMapProps {
  mode: MapMode
  sectionId?: string | null
  section?: ParkSection | null
  allSections?: ParkSection[]
  sectionTitle?: string
  highlightedLotId?: string | null
  isBlockPickerOpen?: boolean
  headerBadge?: string
  onBackToOverview?: () => void
  onNavigateSection?: (targetSectionId: string) => void
  onCloseBlockPicker?: () => void
  renderInspectorFooter?: (lot: Lot) => ReactNode
}

const EMPTY_SECTIONS: ParkSection[] = []
const SLOT_LABEL_ZOOM_THRESHOLD = 1.25

export function BlueprintMap({
  mode,
  sectionId = null,
  section = null,
  allSections = EMPTY_SECTIONS,
  sectionTitle,
  highlightedLotId = null,
  isBlockPickerOpen = false,
  headerBadge,
  onBackToOverview,
  onNavigateSection,
  onCloseBlockPicker,
  renderInspectorFooter,
}: BlueprintMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const lotsLayerRef = useRef<L.LayerGroup | null>(null)
  const treeMarkersLayerRef = useRef<L.LayerGroup | null>(null)
  const blockLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const slotLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const polygonsByIdRef = useRef<Map<string, L.Polygon>>(new Map())
  const treeMarkersByIdRef = useRef<Map<string, L.CircleMarker>>(new Map())
  const isBlockPickerOpenRef = useRef(isBlockPickerOpen)
  const modeRef = useRef(mode)
  const lastAppliedHighlightRef = useRef<string | null>(null)
  const neighborToastRef = useRef<HTMLDivElement | null>(null)

  const [mapInstance, setMapInstance] = useState<L.Map | null>(null)
  const [zoomLevel, setZoomLevel] = useState(0)
  const [viewportTick, setViewportTick] = useState(0)
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null)
  const [hoveredLot, setHoveredLot] = useState<Lot | null>(null)
  const [neighborNotice, setNeighborNotice] = useState<string | null>(null)

  useEffect(() => {
    isBlockPickerOpenRef.current = isBlockPickerOpen
  }, [isBlockPickerOpen])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  // Keyed by value: a refetched section object with the same bounds must not rebuild the map.
  const boundsKey = JSON.stringify(section?.bounds ?? MAP_BOUNDS)
  const activeBounds = useMemo(() => JSON.parse(boundsKey) as typeof MAP_BOUNDS, [boundsKey])

  const {
    data: lots = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: sectionId ? ['lots', sectionId] : ['lots'],
    queryFn: () => (sectionId ? lotService.getBySection(sectionId) : lotService.getAll()),
  })

  const matchingIds = useMemo(
    () => filterLots(lots, filters, mode),
    [lots, filters, mode],
  )

  const selectedLot = useMemo(() => {
    if (isBlockPickerOpen) return null
    return lots.find((lot) => lot.id === selectedLotId) ?? null
  }, [lots, selectedLotId, isBlockPickerOpen])

  const availableLotsCount = useMemo(
    () => lots.filter((lot) => lot.status === 'Available').length,
    [lots],
  )

  const lotGeometryIndex = useMemo(() => {
    const lotCenters: Array<{
      lot: Lot
      center: [number, number]
      treeCorner: [number, number]
    }> = []
    const blockBoundsByCode = new Map<
      string,
      { minY: number; maxY: number; minX: number; maxX: number }
    >()

    for (const lot of lots) {
      let minY = Infinity
      let maxY = -Infinity
      let minX = Infinity
      let maxX = -Infinity
      for (const [y, x] of lot.polygonCoords) {
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
      lotCenters.push({
        lot,
        center: [(minY + maxY) / 2, (minX + maxX) / 2],
        treeCorner: [minY + (maxY - minY) * 0.76, minX + (maxX - minX) * 0.76],
      })

      const existing = blockBoundsByCode.get(lot.blockCode)
      blockBoundsByCode.set(lot.blockCode, {
        minY: Math.min(existing?.minY ?? Infinity, minY),
        maxY: Math.max(existing?.maxY ?? -Infinity, maxY),
        minX: Math.min(existing?.minX ?? Infinity, minX),
        maxX: Math.max(existing?.maxX ?? -Infinity, maxX),
      })
    }

    const blockCenters = Array.from(blockBoundsByCode.entries()).map(([blockCode, bounds]) => ({
      blockCode,
      center: [
        (bounds.minY + bounds.maxY) / 2,
        (bounds.minX + bounds.maxX) / 2,
      ] as [number, number],
    }))

    return { lotCenters, blockCenters }
  }, [lots])

  useEffect(() => {
    if (!neighborNotice) return

    const el = neighborToastRef.current
    const anim =
      el && !prefersReducedMotion()
        ? animate(el, {
            opacity: [0, 1],
            translateY: [-6, 0],
            duration: 180,
            ease: 'outQuad',
          })
        : null

    const timer = window.setTimeout(() => {
      setNeighborNotice(null)
    }, 3600)

    return () => {
      anim?.revert()
      window.clearTimeout(timer)
    }
  }, [neighborNotice])

  // Initialize Leaflet CRS.Simple map with preferCanvas & vectorized backdrop
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const [[minY, minX], [maxY, maxX]] = activeBounds

    const map = L.map(container, {
      crs: L.CRS.Simple,
      preferCanvas: true,
      zoomControl: false,
      attributionControl: false,
      minZoom: -2,
      maxZoom: 2.5,
      zoomSnap: 0.25,
      maxBounds: [
        [minY - 120, minX - 120],
        [maxY + 120, maxX + 120],
      ],
      maxBoundsViscosity: 0.85,
    })

    const vectorBackdropUri = getSectionVectorBackdropUri(sectionId, sectionTitle)
    L.imageOverlay(vectorBackdropUri, activeBounds).addTo(map)

    const lotsLayer = L.layerGroup().addTo(map)
    const treeMarkersLayer = L.layerGroup().addTo(map)
    const blockLabelsLayer = L.layerGroup().addTo(map)
    const slotLabelsLayer = L.layerGroup().addTo(map)
    const polygonsMap = polygonsByIdRef.current
    const treeMarkersMap = treeMarkersByIdRef.current

    map.fitBounds(activeBounds, { padding: [24, 24] })
    setZoomLevel(map.getZoom())

    function handleZoomEnd() {
      setZoomLevel(map.getZoom())
      setViewportTick((t) => t + 1)
    }

    function handleMoveEnd() {
      if (map.getZoom() >= SLOT_LABEL_ZOOM_THRESHOLD) {
        setViewportTick((t) => t + 1)
      }
    }

    function handleMapMouseOut() {
      setHoveredLot(null)
    }

    map.on('zoomend', handleZoomEnd)
    map.on('moveend', handleMoveEnd)
    map.on('mouseout', handleMapMouseOut)

    mapRef.current = map
    lotsLayerRef.current = lotsLayer
    treeMarkersLayerRef.current = treeMarkersLayer
    blockLabelsLayerRef.current = blockLabelsLayer
    slotLabelsLayerRef.current = slotLabelsLayer
    setMapInstance(map)

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize()
          })
        : null
    resizeObserver?.observe(container)

    return () => {
      resizeObserver?.disconnect()
      map.off('zoomend', handleZoomEnd)
      map.off('moveend', handleMoveEnd)
      map.off('mouseout', handleMapMouseOut)
      polygonsMap.clear()
      treeMarkersMap.clear()
      lotsLayerRef.current = null
      treeMarkersLayerRef.current = null
      blockLabelsLayerRef.current = null
      slotLabelsLayerRef.current = null
      mapRef.current = null
      setMapInstance(null)
      setHoveredLot(null)
      map.remove()
    }
  }, [sectionId, sectionTitle, activeBounds])

  // Effect 1: Build Canvas lot polygons, tree corner cues, and compact block code micro-labels
  useEffect(() => {
    const lotsLayer = lotsLayerRef.current
    const treeMarkersLayer = treeMarkersLayerRef.current
    const blockLabelsLayer = blockLabelsLayerRef.current
    if (!lotsLayer || !treeMarkersLayer || !blockLabelsLayer) return

    lotsLayer.clearLayers()
    treeMarkersLayer.clearLayers()
    blockLabelsLayer.clearLayers()
    polygonsByIdRef.current.clear()
    treeMarkersByIdRef.current.clear()

    for (const { lot, treeCorner } of lotGeometryIndex.lotCenters) {
      const polygon = L.polygon(
        lot.polygonCoords,
        getLotPolygonStyle(lot, modeRef.current, {
          isDimmed: false,
          isSelected: false,
          isHighlighted: false,
        }),
      )

      polygon.on('mouseover', () => {
        if (isBlockPickerOpenRef.current) return
        setHoveredLot(lot)
      })

      polygon.on('mouseout', () => {
        setHoveredLot((current) => (current?.id === lot.id ? null : current))
      })

      polygon.on('click', () => {
        if (isBlockPickerOpenRef.current) return
        setSelectedLotId(lot.id)
      })

      polygon.addTo(lotsLayer)
      polygonsByIdRef.current.set(lot.id, polygon)

      if (lot.hasTree) {
        const treeMarker = L.circleMarker(treeCorner, {
          radius: 2.3,
          fillColor: '#1B4332',
          color: '#FFFFFF',
          weight: 0.8,
          fillOpacity: 0.92,
          opacity: 0.95,
          interactive: false,
        }).addTo(treeMarkersLayer)
        treeMarkersByIdRef.current.set(lot.id, treeMarker)
      }
    }

    for (const { blockCode, center } of lotGeometryIndex.blockCenters) {
      L.marker(center, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;transform:translate(-50%,-50%);padding:0.5px 3.5px;border-radius:3px;background:rgba(255,255,255,0.88);border:1px solid rgba(46,94,78,0.2);color:#2E5E4E;font-family:var(--font-mono);font-size:8.5px;font-weight:700;letter-spacing:0.01em;line-height:1.15;white-space:nowrap;pointer-events:none;user-select:none;">${blockCode}</div>`,
        }),
      }).addTo(blockLabelsLayer)
    }
  }, [lots, lotGeometryIndex, mapInstance])

  // Effect 2: Update Canvas polygon styles in-place on filter, selection, or mode changes
  useEffect(() => {
    const polygonsMap = polygonsByIdRef.current
    const treeMarkersMap = treeMarkersByIdRef.current
    if (polygonsMap.size === 0) return

    for (const lot of lots) {
      const polygon = polygonsMap.get(lot.id)
      if (!polygon) continue

      const isDimmed = !matchingIds.has(lot.id)
      const isSelected = !isBlockPickerOpen && lot.id === selectedLotId
      const isHighlighted = lot.id === highlightedLotId

      polygon.setStyle(
        getLotPolygonStyle(lot, mode, { isDimmed, isSelected, isHighlighted }),
      )

      const treeMarker = treeMarkersMap.get(lot.id)
      if (treeMarker) {
        treeMarker.setStyle({
          fillOpacity: isDimmed ? 0.14 : 0.92,
          opacity: isDimmed ? 0.18 : 0.95,
        })
      }
    }
  }, [lots, matchingIds, selectedLotId, highlightedLotId, mode, isBlockPickerOpen, mapInstance])

  // Effect 3: Render slot letters strictly within the visible viewport when zoomed in
  useEffect(() => {
    const slotLabelsLayer = slotLabelsLayerRef.current
    const map = mapRef.current
    if (!slotLabelsLayer || !map) return

    slotLabelsLayer.clearLayers()

    if (zoomLevel < SLOT_LABEL_ZOOM_THRESHOLD || isBlockPickerOpen) {
      return
    }

    const visibleBounds = map.getBounds()
    for (const { lot, center } of lotGeometryIndex.lotCenters) {
      if (!matchingIds.has(lot.id)) continue
      if (!visibleBounds.contains(center)) continue

      L.marker(center, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [14, 12],
          iconAnchor: [7, 6],
          html: `<span style="display:flex;align-items:center;justify-content:center;width:14px;height:12px;color:rgba(26,29,32,0.72);font-family:var(--font-mono);font-size:8px;font-weight:700;pointer-events:none;user-select:none;">${lot.slotLetter}</span>`,
        }),
      }).addTo(slotLabelsLayer)
    }
  }, [lotGeometryIndex, matchingIds, zoomLevel, viewportTick, isBlockPickerOpen])

  // Adjacent sections are listed in an overlay (see render) rather than pinned to the
  // blueprint, so the buttons never overlap however small the section is drawn.
  const neighborLinks = useMemo(() => {
    if (!section) return []
    const sectionsById = new Map(allSections.map((item) => [item.id, item]))
    return section.neighbors.map((neighbor) => {
      const target = sectionsById.get(neighbor.targetSectionId)
      return {
        id: neighbor.targetSectionId,
        name: target?.name ?? neighbor.label,
        pageRef: target?.pageRef ?? 'Upcoming',
        isDigitized: target?.isDigitized ?? false,
      }
    })
  }, [section, allSections])

  function handleNeighborClick(link: (typeof neighborLinks)[number]) {
    if (link.isDigitized && onNavigateSection) {
      onNavigateSection(link.id)
    } else {
      setNeighborNotice(`${link.name} (${link.pageRef}) is scheduled for blueprint digitization.`)
    }
  }

  // Auto-select, fly to, and SVG-pulse highlight lot when highlightedLotId is set
  useEffect(() => {
    const map = mapRef.current
    if (!map || !highlightedLotId || lots.length === 0) {
      if (!highlightedLotId) {
        lastAppliedHighlightRef.current = null
      }
      return
    }

    const targetLot = lots.find((l) => l.id === highlightedLotId)
    if (!targetLot) return

    if (lastAppliedHighlightRef.current !== highlightedLotId) {
      lastAppliedHighlightRef.current = highlightedLotId
      setSelectedLotId(targetLot.id)

      const bounds = L.latLngBounds(targetLot.polygonCoords)
      map.flyToBounds(bounds, {
        padding: [110, 110],
        maxZoom: 1.5,
        duration: prefersReducedMotion() ? 0 : 0.65,
      })
    }

    const pulsePolygon = L.polygon(targetLot.polygonCoords, {
      renderer: L.svg(),
      color: '#C5A059',
      fillColor: '#C5A059',
      fillOpacity: 0.24,
      weight: 4,
      opacity: 0.95,
      interactive: false,
    }).addTo(map)

    const svgElement = pulsePolygon.getElement()
    const pulseAnim =
      svgElement && !prefersReducedMotion()
        ? animate(svgElement, {
            opacity: [0.3, 1],
            duration: 900,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        : null

    return () => {
      pulseAnim?.revert()
      pulsePolygon.remove()
    }
  }, [highlightedLotId, lots])

  function handleZoomIn() {
    mapRef.current?.zoomIn(0.5)
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut(0.5)
  }

  function handleResetView() {
    mapRef.current?.fitBounds(activeBounds, { padding: [24, 24] })
  }

  function handleResetFilters() {
    setFilters(DEFAULT_MAP_FILTERS)
  }

  const showEmptyFilteredBanner = !isLoading && lots.length > 0 && matchingIds.size === 0
  const showTopNotices = showEmptyFilteredBanner || Boolean(neighborNotice)

  return (
    <>
      <div className="space-y-2">
        <SectionalHeaderBar
          section={section}
          availableLots={availableLotsCount}
          onBackToOverview={onBackToOverview}
          headerBadge={headerBadge}
          rightSlot={
            <MapFilterBar
              filters={filters}
              mode={mode}
              totalCount={lots.length}
              matchedCount={matchingIds.size}
              onChange={setFilters}
              onReset={handleResetFilters}
            />
          }
        />

        <div
          className="relative isolate w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border overflow-hidden shadow-xs"
          style={{
            borderColor: 'var(--color-border-subtle)',
            backgroundColor: '#FAFAFA',
          }}
        >
          <div
            ref={containerRef}
            className="h-full w-full"
            aria-label="Memorial Home Zion interactive blueprint map"
          />

          {neighborLinks.length > 0 && (
            <nav
              aria-label="Adjacent sections"
              className="pointer-events-none absolute right-3 top-3 z-[390] flex max-w-[min(70%,520px)] flex-wrap items-center justify-end gap-1.5"
            >
              <span
                className="pointer-events-none rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ backgroundColor: 'rgba(255,255,255,0.88)', color: 'var(--color-ink-secondary)' }}
              >
                Next to
              </span>
              {neighborLinks.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  title={`${link.name} (${link.pageRef})`}
                  onClick={() => handleNeighborClick(link)}
                  className="pointer-events-auto inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-tight shadow-sm cursor-pointer whitespace-nowrap"
                  style={
                    link.isDigitized
                      ? { backgroundColor: '#2E5E4E', color: '#FFFFFF', borderColor: '#C5A059' }
                      : { backgroundColor: 'rgba(255,255,255,0.94)', color: '#525B60', borderColor: '#CBD5E1' }
                  }
                >
                  {link.name}
                </button>
              ))}
            </nav>
          )}

          {/* Conditional Filter Empty / Neighbor Notice Banners */}
          {showTopNotices && (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] space-y-2">
              {showEmptyFilteredBanner && (
                <div
                  role="status"
                  className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm shadow-sm"
                  style={{
                    backgroundColor: 'var(--color-brand-accent-soft)',
                    borderColor: 'var(--color-brand-accent)',
                    color: 'var(--color-ink-primary)',
                  }}
                >
                  <span>No lots match the current filters.</span>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--color-brand-primary)' }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Filters</span>
                  </button>
                </div>
              )}

              {neighborNotice && (
                <div
                  ref={neighborToastRef}
                  role="status"
                  className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs shadow-sm max-w-md"
                  style={{
                    backgroundColor: 'var(--color-brand-accent-soft)',
                    borderColor: 'var(--color-brand-accent)',
                    color: 'var(--color-ink-primary)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Info
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--color-brand-accent)' }}
                      aria-hidden="true"
                    />
                    <span>{neighborNotice}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setNeighborNotice(null)}
                    aria-label="Dismiss notice"
                    className="rounded p-0.5 cursor-pointer"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

        {/* Single Controlled Hover Status Pill (prevents stacked tooltips) */}
        {hoveredLot && !isBlockPickerOpen && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-[410] flex items-center gap-2 rounded-full border px-3.5 py-1.5 shadow-md backdrop-blur-sm whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              borderColor: 'var(--color-brand-accent)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <span
              className="text-xs font-bold"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {hoveredLot.code}
            </span>
            <span className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
              · {hoveredLot.tier}
            </span>
            <StatusBadge
              status={hoveredLot.status}
              customerMode={mode === 'customer'}
              size="sm"
            />
            {hoveredLot.hasTree && (
              <Trees
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--color-status-available)' }}
                aria-label="Includes Tree"
              />
            )}
          </div>
        )}

        {/* Loading / Error State Overlay */}
        {(isLoading || isError) && (
          <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
            <div
              className="rounded-xl border px-4 py-3 text-sm font-medium shadow-sm"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: isError ? 'var(--color-status-maintenance)' : 'var(--color-ink-secondary)',
              }}
            >
              {isError ? 'Unable to load lot inventory.' : 'Loading blueprint inventory…'}
            </div>
          </div>
        )}

        {/* Bottom-Left Collapsible Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[230px]">
          <MapLegend mode={mode} />
        </div>

        {/* Accessible Map Zoom & Reset Controls (44x44px min touch targets) */}
        <div
          className="absolute bottom-3 right-3 z-[400] flex flex-col gap-1.5"
          role="group"
          aria-label="Map zoom and view controls"
        >
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset map view"
            title="Reset map view"
            className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-brand-primary)',
            }}
          >
            <LocateFixed className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        </div>
      </div>

      {/* Lot Inspector Drawer (rendered outside isolated map via portal) */}
      <LotInspectorDrawer
        lot={selectedLot}
        mode={mode}
        onClose={() => setSelectedLotId(null)}
        footerSlot={
          selectedLot && renderInspectorFooter ? renderInspectorFooter(selectedLot) : undefined
        }
      />

      {/* Dev-Only 4-Corner Block Coordinate Picker */}
      {isBlockPickerOpen && sectionId && (
        <BlueprintPickerController
          key={sectionId}
          map={mapInstance}
          sectionId={sectionId}
          sectionName={sectionTitle ?? section?.name ?? sectionId}
          onClose={() => onCloseBlockPicker?.()}
        />
      )}
    </>
  )
}
