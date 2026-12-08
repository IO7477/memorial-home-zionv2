import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { lotService } from '../../services/lotService'
import type { Lot, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { BlueprintPickerController } from './BlueprintPickerController'
import { LotInspectorDrawer } from './LotInspectorDrawer'
import {
  BLUEPRINT_IMAGE_URL,
  createSectionFallbackBlueprintUri,
  DEFAULT_MAP_FILTERS,
  filterLots,
  getLotPolygonStyle,
  MAP_BOUNDS,
  type MapFilters,
  type MapMode,
} from './mapConfig'
import { MapFilterBar } from './MapFilterBar'
import { MapLegend } from './MapLegend'

interface BlueprintMapProps {
  mode: MapMode
  sectionId?: string | null
  section?: ParkSection | null
  allSections?: ParkSection[]
  sectionTitle?: string
  blueprintImageUrl?: string
  highlightedLotId?: string | null
  isBlockPickerOpen?: boolean
  onNavigateSection?: (targetSectionId: string) => void
  onCloseBlockPicker?: () => void
  renderInspectorFooter?: (lot: Lot) => ReactNode
}

const EMPTY_SECTIONS: ParkSection[] = []

export function BlueprintMap({
  mode,
  sectionId = null,
  section = null,
  allSections = EMPTY_SECTIONS,
  sectionTitle,
  blueprintImageUrl,
  highlightedLotId = null,
  isBlockPickerOpen = false,
  onNavigateSection,
  onCloseBlockPicker,
  renderInspectorFooter,
}: BlueprintMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const lotsLayerRef = useRef<L.LayerGroup | null>(null)
  const blockLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const neighborsLayerRef = useRef<L.LayerGroup | null>(null)
  const polygonsByIdRef = useRef<Map<string, L.Polygon>>(new Map())
  const lastAppliedHighlightRef = useRef<string | null>(null)
  const neighborToastRef = useRef<HTMLDivElement | null>(null)

  const [mapInstance, setMapInstance] = useState<L.Map | null>(null)
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null)
  const [neighborNotice, setNeighborNotice] = useState<string | null>(null)

  const activeBounds = useMemo(() => section?.bounds ?? MAP_BOUNDS, [section])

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

  // Initialize Leaflet CRS.Simple map once per section
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const [[minY, minX], [maxY, maxX]] = activeBounds

    const map = L.map(container, {
      crs: L.CRS.Simple,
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

    let didFallback = false
    const primaryUrl = blueprintImageUrl ?? BLUEPRINT_IMAGE_URL
    const overlay = L.imageOverlay(primaryUrl, activeBounds)
    overlay.on('error', () => {
      if (didFallback) return
      didFallback = true
      overlay.setUrl(createSectionFallbackBlueprintUri(sectionTitle))
    })
    overlay.addTo(map)

    const lotsLayer = L.layerGroup().addTo(map)
    const blockLabelsLayer = L.layerGroup().addTo(map)
    const neighborsLayer = L.layerGroup().addTo(map)
    const polygonsMap = polygonsByIdRef.current
    map.fitBounds(activeBounds, { padding: [24, 24] })

    mapRef.current = map
    lotsLayerRef.current = lotsLayer
    blockLabelsLayerRef.current = blockLabelsLayer
    neighborsLayerRef.current = neighborsLayer
    setMapInstance(map)

    return () => {
      polygonsMap.clear()
      lotsLayerRef.current = null
      blockLabelsLayerRef.current = null
      neighborsLayerRef.current = null
      mapRef.current = null
      setMapInstance(null)
      map.remove()
    }
  }, [sectionId, sectionTitle, blueprintImageUrl, activeBounds])

  // Render/update lot polygons and block code labels
  useEffect(() => {
    const lotsLayer = lotsLayerRef.current
    const blockLabelsLayer = blockLabelsLayerRef.current
    if (!lotsLayer || !blockLabelsLayer) return

    lotsLayer.clearLayers()
    blockLabelsLayer.clearLayers()
    polygonsByIdRef.current.clear()

    const blockBoundsByCode = new Map<
      string,
      { minY: number; maxY: number; minX: number; maxX: number }
    >()

    for (const lot of lots) {
      const isDimmed = !matchingIds.has(lot.id)
      const isSelected = !isBlockPickerOpen && lot.id === selectedLotId
      const isHighlighted = lot.id === highlightedLotId

      const polygon = L.polygon(
        lot.polygonCoords,
        getLotPolygonStyle(lot, mode, { isDimmed, isSelected, isHighlighted }),
      )

      const tooltipStatus =
        mode === 'customer' && lot.status !== 'Available' && lot.status !== 'Reserved'
          ? 'Unavailable'
          : lot.status
      polygon.bindTooltip(
        `<span style="font-family:var(--font-mono);font-weight:600;">${lot.code}</span> · ${lot.tier} · ${tooltipStatus}`,
        { direction: 'top', sticky: true },
      )

      polygon.on('click', () => {
        if (isBlockPickerOpen) return
        setSelectedLotId(lot.id)
      })

      polygon.addTo(lotsLayer)
      polygonsByIdRef.current.set(lot.id, polygon)

      const existing = blockBoundsByCode.get(lot.blockCode)
      let minY = existing?.minY ?? Infinity
      let maxY = existing?.maxY ?? -Infinity
      let minX = existing?.minX ?? Infinity
      let maxX = existing?.maxX ?? -Infinity
      for (const [y, x] of lot.polygonCoords) {
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
      blockBoundsByCode.set(lot.blockCode, { minY, maxY, minX, maxX })
    }

    for (const [blockCode, bounds] of blockBoundsByCode.entries()) {
      const centerLat = (bounds.minY + bounds.maxY) / 2
      const centerLng = (bounds.minX + bounds.maxX) / 2
      L.marker([centerLat, centerLng], {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [74, 22],
          iconAnchor: [37, 11],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:74px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,0.9);border:1px solid #D8E0DC;color:#2E5E4E;font-family:var(--font-mono);font-size:10px;font-weight:700;letter-spacing:0.04em;box-shadow:0 1px 2px rgba(0,0,0,0.12);pointer-events:none;">${blockCode}</div>`,
        }),
      }).addTo(blockLabelsLayer)
    }
  }, [lots, matchingIds, selectedLotId, highlightedLotId, mode, isBlockPickerOpen])

  // Render floating adjacent page connectors ("Connect to Page XX")
  useEffect(() => {
    const layer = neighborsLayerRef.current
    if (!layer) return

    layer.clearLayers()

    if (!section || section.neighbors.length === 0) return

    const sectionsById = new Map(allSections.map((item) => [item.id, item]))

    for (const neighbor of section.neighbors) {
      const target = sectionsById.get(neighbor.targetSectionId)
      const isDigitized = target?.isDigitized ?? false
      const labelText = target
        ? `Connect to ${target.pageRef} (${target.name})`
        : neighbor.label

      const marker = L.marker(neighbor.position, {
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [210, 28],
          iconAnchor: [105, 14],
          html: `<button type="button" style="display:inline-flex;align-items:center;justify-content:center;width:210px;padding:4px 10px;border-radius:9999px;background:${
            isDigitized ? '#2E5E4E' : 'rgba(255,255,255,0.95)'
          };color:${isDigitized ? '#FFFFFF' : '#525B60'};border:1.5px solid ${
            isDigitized ? '#C5A059' : '#CBD5E1'
          };font-family:var(--font-sans);font-size:10.5px;font-weight:600;box-shadow:0 2px 6px rgba(0,0,0,0.14);cursor:pointer;white-space:nowrap;">${labelText}</button>`,
        }),
      })

      marker.on('click', () => {
        if (isDigitized && onNavigateSection) {
          onNavigateSection(neighbor.targetSectionId)
        } else {
          setNeighborNotice(
            `${target?.name ?? neighbor.label} (${target?.pageRef ?? 'Upcoming'}) is scheduled for blueprint digitization.`,
          )
        }
      })

      marker.addTo(layer)
    }
  }, [section, allSections, onNavigateSection])

  // Auto-select, fly to, and pulse-highlight lot when highlightedLotId is set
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
        maxZoom: 1.25,
        duration: prefersReducedMotion() ? 0 : 0.65,
      })
    }

    const pulsePolygon = L.polygon(targetLot.polygonCoords, {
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

  return (
    <>
      <div
        className="relative isolate w-full h-[640px] sm:h-[680px] rounded-2xl border overflow-hidden shadow-xs"
        style={{
          borderColor: 'var(--color-border-subtle)',
          backgroundColor: '#F6F9F7',
        }}
      >
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-label="Memorial Home Zion interactive blueprint map"
        />

        {/* Top Floating Filter Bar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] space-y-2">
          <MapFilterBar
            filters={filters}
            mode={mode}
            totalCount={lots.length}
            matchedCount={matchingIds.size}
            onChange={setFilters}
            onReset={handleResetFilters}
          />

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
