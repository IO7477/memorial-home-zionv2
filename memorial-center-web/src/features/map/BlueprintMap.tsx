import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { LocateFixed, Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { lotService } from '../../services/lotService'
import type { Lot } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { LotInspectorDrawer } from './LotInspectorDrawer'
import {
  AMENITY_MARKERS,
  BLUEPRINT_IMAGE_URL,
  DEFAULT_MAP_FILTERS,
  FALLBACK_BLUEPRINT_SVG_DATA_URI,
  filterLots,
  getLotPolygonStyle,
  MAP_BOUNDS,
  SECTION_LABELS,
  type MapFilters,
  type MapMode,
} from './mapConfig'
import { MapFilterBar } from './MapFilterBar'
import { MapLegend } from './MapLegend'

interface BlueprintMapProps {
  mode: MapMode
  sectionId?: string | null
  highlightedLotId?: string | null
  renderInspectorFooter?: (lot: Lot) => ReactNode
}

export function BlueprintMap({
  mode,
  sectionId = null,
  highlightedLotId = null,
  renderInspectorFooter,
}: BlueprintMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const lotsLayerRef = useRef<L.LayerGroup | null>(null)
  const polygonsByIdRef = useRef<Map<string, L.Polygon>>(new Map())
  const lastAppliedHighlightRef = useRef<string | null>(null)

  const [filters, setFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null)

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

  const selectedLot = useMemo(
    () => lots.find((lot) => lot.id === selectedLotId) ?? null,
    [lots, selectedLotId],
  )

  // Initialize Leaflet CRS.Simple map once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      crs: L.CRS.Simple,
      zoomControl: false,
      attributionControl: false,
      minZoom: -1,
      maxZoom: 2.5,
      zoomSnap: 0.25,
      maxBounds: [
        [-90, -110],
        [890, 1110],
      ],
      maxBoundsViscosity: 0.85,
    })

    let didFallback = false
    const overlay = L.imageOverlay(BLUEPRINT_IMAGE_URL, MAP_BOUNDS)
    overlay.on('error', () => {
      if (didFallback) return
      didFallback = true
      overlay.setUrl(FALLBACK_BLUEPRINT_SVG_DATA_URI)
    })
    overlay.addTo(map)

    const markersLayer = L.layerGroup().addTo(map)
    if (!sectionId) {
      for (const marker of SECTION_LABELS) {
        L.marker(marker.coords, {
          interactive: false,
          icon: L.divIcon({
            className: 'mhz-div-icon',
            iconSize: [220, 28],
            iconAnchor: [110, 14],
            html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:220px;padding:3px 10px;border-radius:9999px;background:rgba(46,94,78,0.92);color:#FFFFFF;font-family:var(--font-display);font-size:12px;font-weight:500;letter-spacing:0.02em;box-shadow:0 1px 4px rgba(0,0,0,0.16);white-space:nowrap;">${marker.label}</div>`,
          }),
        }).addTo(markersLayer)
      }
    }

    for (const marker of AMENITY_MARKERS) {
      L.marker(marker.coords, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [110, 24],
          iconAnchor: [55, 12],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:110px;padding:2px 8px;border-radius:9999px;background:rgba(255,255,255,0.94);border:1px solid #C5A059;color:#1A1D20;font-family:var(--font-sans);font-size:11px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.14);white-space:nowrap;">${marker.label}</div>`,
        }),
      }).addTo(markersLayer)
    }

    const lotsLayer = L.layerGroup().addTo(map)
    const polygonsMap = polygonsByIdRef.current
    map.fitBounds(MAP_BOUNDS, { padding: [28, 28] })

    mapRef.current = map
    lotsLayerRef.current = lotsLayer

    return () => {
      polygonsMap.clear()
      lotsLayerRef.current = null
      mapRef.current = null
      map.remove()
    }
  }, [sectionId])

  // Render/update lot polygons whenever lots, filters, selection, or mode change
  useEffect(() => {
    const lotsLayer = lotsLayerRef.current
    if (!lotsLayer) return

    lotsLayer.clearLayers()
    polygonsByIdRef.current.clear()

    for (const lot of lots) {
      const isDimmed = !matchingIds.has(lot.id)
      const isSelected = lot.id === selectedLotId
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
        `<span style="font-family:var(--font-mono);font-weight:600;">${lot.code}</span> · ${tooltipStatus}`,
        { direction: 'top', sticky: true },
      )

      polygon.on('click', () => {
        setSelectedLotId(lot.id)
      })

      polygon.addTo(lotsLayer)
      polygonsByIdRef.current.set(lot.id, polygon)
    }
  }, [lots, matchingIds, selectedLotId, highlightedLotId, mode])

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
    mapRef.current?.fitBounds(MAP_BOUNDS, { padding: [28, 28] })
  }

  function handleResetFilters() {
    setFilters(DEFAULT_MAP_FILTERS)
  }

  const showEmptyFilteredBanner = !isLoading && lots.length > 0 && matchingIds.size === 0

  return (
    <div
      className="relative w-full h-[640px] sm:h-[680px] rounded-2xl border overflow-hidden shadow-xs"
      style={{
        borderColor: 'var(--color-border-subtle)',
        backgroundColor: '#F3F7F4',
      }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Memorial Home Zion interactive blueprint map"
      />

      {/* Top Floating Filter Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400]">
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
            className="pointer-events-auto mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm shadow-sm"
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

      {/* Lot Inspector Drawer */}
      <LotInspectorDrawer
        lot={selectedLot}
        mode={mode}
        onClose={() => setSelectedLotId(null)}
        footerSlot={
          selectedLot && renderInspectorFooter ? renderInspectorFooter(selectedLot) : undefined
        }
      />
    </div>
  )
}
