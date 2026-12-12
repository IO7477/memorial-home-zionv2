import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SITE_PLAN_BASE_URI, SITE_PLAN_LABELS_URI } from '../../data/parkSitePlanArt'
import { OVERVIEW_BOUNDS, svgToLeaflet } from '../../data/sections'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import type { MapMode } from './mapConfig'
import { createParkNetworkLayer, createSitePlanPanes, SITE_PLAN_PANES } from './parkNetworkLayer'

interface ParkOverviewMapProps {
  mode: MapMode
  onSelectSection: (sectionId: string) => void
}

const EMPTY_SECTIONS: ParkSection[] = []

const EMPTY_LOTS: Lot[] = []

/** Park footprint on the 1000x800 site-plan sheet; the default view frames this, not the whole sheet. */
const OVERVIEW_FIT_BOUNDS: L.LatLngBoundsExpression = [
  [95, 0],
  [705, 1000],
]

const SHORT_SECTION_LABELS: Record<string, string> = {
  'memory-lawns-1': 'Memory Lawn 1',
  'memory-lawns-2': 'Memory Lawn 2',
  'memory-lawns-4': 'Memory Lawn 4',
  'memory-lawns-5': 'Memory Lawn 5',
  'estate-of-peace-1': 'Estate of Peace 1',
  'eternal-lawns-2-west': 'Eternal 1',
  'eternal-lawns-2-east': 'Eternal 2',
  'eternal-lawns-3': 'Eternal 3',
  'eternal-lawns-4': 'Eternal 4',
  'plaza-of-dignity-1': 'Plaza of Dignity',
  'gentle-acres-lawns-1': 'Gentle Acres',
  'plaza-of-hope-1': 'Plaza of Hope',
  'memory-lawns-3': 'Memory Lawn 3',
  'memory-lawns-6': 'Memory Lawn 6',
  'memory-lawns-6b': 'Memory Lawn 6B',
  'emerald-lawns-1': 'Emerald Lawn 1',
  'emerald-lawns-4': 'Emerald Lawns 4',
}

/** Roundabout quadrants are small: show a shorter badge so the four labels don't collide. */
const COMPACT_BADGE_SECTION_IDS = new Set([
  'eternal-lawns-2-west',
  'eternal-lawns-2-east',
  'eternal-lawns-3',
  'eternal-lawns-4',
])

const LANDMARK_MARKERS: Array<{ id: string; label: string; coords: [number, number] }> = [
  { id: 'lm-admin', label: 'Admin Office', coords: svgToLeaflet(104, 318) },
  { id: 'lm-gate', label: 'Main Gate', coords: svgToLeaflet(112, 372) },
  { id: 'lm-chapel', label: 'Chapel', coords: svgToLeaflet(224, 470) },
  { id: 'lm-reserve', label: 'Reserve Area', coords: svgToLeaflet(860.5, 446.1) },
]

export function ParkOverviewMap({ mode, onSelectSection }: ParkOverviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const sectionsLayerRef = useRef<L.LayerGroup | null>(null)
  const noticeRef = useRef<HTMLDivElement | null>(null)
  const onSelectSectionRef = useRef(onSelectSection)
  const isZoomingSectionRef = useRef(false)
  const zoomTimeoutRef = useRef<number | null>(null)

  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null)

  useEffect(() => {
    onSelectSectionRef.current = onSelectSection
  }, [onSelectSection])

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const sections = sectionsQuery.data ?? EMPTY_SECTIONS
  const lots = lotsQuery.data ?? EMPTY_LOTS

  const availableCountBySection = useMemo(() => {
    const counts = new Map<string, number>()
    for (const lot of lots) {
      if (lot.status === 'Available') {
        counts.set(lot.sectionId, (counts.get(lot.sectionId) ?? 0) + 1)
      }
    }
    return counts
  }, [lots])

  useEffect(() => {
    if (!comingSoonNotice) return

    const el = noticeRef.current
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
      setComingSoonNotice(null)
    }, 3800)

    return () => {
      anim?.revert()
      window.clearTimeout(timer)
    }
  }, [comingSoonNotice])

  // Initialize Leaflet CRS.Simple once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      crs: L.CRS.Simple,
      zoomControl: false,
      attributionControl: false,
      minZoom: -2,
      maxZoom: 2,
      zoomSnap: 0.25,
      maxBounds: [
        [-80, -100],
        [880, 1100],
      ],
      maxBoundsViscosity: 0.85,
    })

    // Site plan: base artwork -> snapped vector road network -> road names, all under the sections
    createSitePlanPanes(map)
    L.imageOverlay(SITE_PLAN_BASE_URI, OVERVIEW_BOUNDS, { pane: SITE_PLAN_PANES.base }).addTo(map)
    createParkNetworkLayer().addTo(map)
    L.imageOverlay(SITE_PLAN_LABELS_URI, OVERVIEW_BOUNDS, { pane: SITE_PLAN_PANES.labels }).addTo(map)

    const landmarksLayer = L.layerGroup().addTo(map)
    for (const landmark of LANDMARK_MARKERS) {
      L.marker(landmark.coords, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [96, 20],
          iconAnchor: [48, 10],
          html: `<div class="mhz-ov-landmark" style="display:inline-flex;align-items:center;justify-content:center;width:96px;padding:1.5px 6px;border-radius:9999px;background:rgba(255,255,255,0.95);border:1px solid #C5A059;color:#1A1D20;font-family:var(--font-sans);font-size:10px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.14);white-space:nowrap;">${landmark.label}</div>`,
        }),
      }).addTo(landmarksLayer)
    }

    const sectionsLayer = L.layerGroup().addTo(map)
    map.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })

    // Label density follows zoom so narrow screens stay legible (see .mhz-ov-* in index.css)
    const syncLabelDensity = () => {
      const zoom = map.getZoom()
      container.dataset.density = zoom < -1.1 ? 'minimal' : zoom < -0.6 ? 'names' : 'full'
    }
    map.on('zoomend', syncLabelDensity)
    syncLabelDensity()

    mapRef.current = map
    sectionsLayerRef.current = sectionsLayer

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize()
          })
        : null
    resizeObserver?.observe(container)

    return () => {
      if (zoomTimeoutRef.current !== null) {
        window.clearTimeout(zoomTimeoutRef.current)
        zoomTimeoutRef.current = null
      }
      isZoomingSectionRef.current = false
      resizeObserver?.disconnect()
      sectionsLayerRef.current = null
      mapRef.current = null
      map.remove()
    }
  }, [])

  // Render interactive ParkSection polygons and compact non-overlapping badges
  useEffect(() => {
    const layer = sectionsLayerRef.current
    if (!layer) return

    layer.clearLayers()

    for (const section of sections) {
      const availableCount = availableCountBySection.get(section.id) ?? 0
      const baseStyle: L.PathOptions = section.isDigitized
        ? {
            color: '#2E5E4E',
            fillColor: '#2E7D5B',
            weight: 2.5,
            opacity: 0.95,
            fillOpacity: 0.26,
          }
        : {
            color: '#64748B',
            fillColor: '#64748B',
            dashArray: '4, 4',
            weight: 1.4,
            opacity: 0.72,
            fillOpacity: 0.14,
          }

      const polygon = L.polygon(section.overviewPolygonCoords, baseStyle)

      polygon.on('mouseover', () => {
        if (section.isDigitized) {
          polygon.setStyle({
            color: '#C5A059',
            weight: 3.5,
            fillOpacity: 0.42,
          })
        } else {
          polygon.setStyle({
            color: '#2E5E4E',
            fillOpacity: 0.22,
          })
        }
      })

      polygon.on('mouseout', () => {
        polygon.setStyle(baseStyle)
      })

      polygon.on('click', () => {
        if (!section.isDigitized) {
          setComingSoonNotice(
            `${section.name} (${section.pageRef}) is scheduled for blueprint digitization.`,
          )
          return
        }

        if (isZoomingSectionRef.current) return

        const map = mapRef.current
        if (!map || prefersReducedMotion()) {
          onSelectSectionRef.current(section.id)
          return
        }

        isZoomingSectionRef.current = true
        polygon.closeTooltip()
        polygon.setStyle({
          color: '#C5A059',
          weight: 3.5,
          fillOpacity: 0.45,
        })

        map.flyToBounds(L.latLngBounds(section.overviewPolygonCoords), {
          duration: 0.55,
          easeLinearity: 0.25,
          padding: [24, 24],
        })

        zoomTimeoutRef.current = window.setTimeout(() => {
          zoomTimeoutRef.current = null
          isZoomingSectionRef.current = false
          onSelectSectionRef.current(section.id)
        }, 520)
      })

      polygon.bindTooltip(
        section.isDigitized
          ? `<strong>${section.name}</strong> · ${availableCount} Available (${section.pageRef})`
          : `<strong>${section.name}</strong> · Coming Soon (${section.pageRef})`,
        { direction: 'top', sticky: true },
      )

      polygon.addTo(layer)

      const shortLabel = SHORT_SECTION_LABELS[section.id] ?? section.name
      const isCompact = COMPACT_BADGE_SECTION_IDS.has(section.id)
      const badgeText = section.isDigitized
        ? `${availableCount} ${isCompact ? 'avail.' : 'Available'}`
        : 'Coming Soon'
      const badgeBg = section.isDigitized ? '#2E5E4E' : 'rgba(255, 255, 255, 0.92)'
      const badgeColor = section.isDigitized ? '#FFFFFF' : '#525B60'
      const badgeBorder = section.isDigitized ? '#C5A059' : '#CBD5E1'

      L.marker(section.labelPosition, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [110, 32],
          iconAnchor: [55, 16],
          html: `<div class="mhz-ov-label${isCompact ? ' mhz-ov-roundabout' : ''}" style="display:flex;flex-direction:column;align-items:center;gap:1.5px;pointer-events:none;width:110px;">
            <span style="padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.92);color:#1A1D20;font-family:var(--font-sans);font-size:9.5px;font-weight:700;line-height:1.2;box-shadow:0 1px 2px rgba(0,0,0,0.12);white-space:nowrap;">${shortLabel}</span>
            <span class="mhz-ov-badge" style="padding:0.5px 5px;border-radius:9999px;background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};font-family:var(--font-mono);font-size:8.5px;font-weight:600;line-height:1.25;white-space:nowrap;">${badgeText}</span>
          </div>`,
        }),
      }).addTo(layer)
    }
  }, [sections, availableCountBySection, onSelectSection])

  function handleZoomIn() {
    mapRef.current?.zoomIn(0.5)
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut(0.5)
  }

  function handleResetView() {
    mapRef.current?.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })
  }

  const isLoading = sectionsQuery.isLoading || lotsQuery.isLoading

  return (
    <div
      className="relative isolate w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border overflow-hidden shadow-xs"
      style={{
        borderColor: 'var(--color-border-subtle)',
        backgroundColor: '#F4F7F5',
      }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mt. Zion Memorial Park Rosales master overview map"
      />

      {/* Top Instruction & Coming Soon Banner */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-start justify-between gap-2">
        <div
          className="pointer-events-auto rounded-lg border px-3 py-1.5 shadow-sm backdrop-blur-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.94)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <p className="text-xs font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
              Park Overview ({mode === 'staff' ? 'Staff' : 'Visitor'})
            </span>
            {' · '}Select any highlighted section to open its detailed lot blueprint.
          </p>
        </div>

        {comingSoonNotice && (
          <div
            ref={noticeRef}
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs shadow-sm"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              borderColor: 'var(--color-brand-accent)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <Info
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-brand-accent)' }}
              aria-hidden="true"
            />
            <span>{comingSoonNotice}</span>
            <button
              type="button"
              onClick={() => setComingSoonNotice(null)}
              aria-label="Dismiss notice"
              className="ml-1 rounded p-0.5 cursor-pointer"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
          <div
            className="rounded-xl border px-4 py-3 text-sm font-medium shadow-sm"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
            }}
          >
            Loading Mt. Zion Rosales park sections…
          </div>
        </div>
      )}

      {/* Bottom-Left Overview Legend */}
      <div
        className="pointer-events-auto absolute bottom-3 left-3 z-[400] rounded-xl border px-2.5 py-2 shadow-sm backdrop-blur-sm space-y-1"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-[11px]">
          <span
            className="h-2.5 w-4 rounded border-2"
            style={{ backgroundColor: 'rgba(46,125,91,0.28)', borderColor: '#2E5E4E' }}
          />
          <span style={{ color: 'var(--color-ink-primary)' }}>Digitized</span>
        </div>
        {sections.some((s) => !s.isDigitized) && (
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className="h-2.5 w-4 rounded border border-dashed"
              style={{ backgroundColor: 'rgba(100,116,139,0.16)', borderColor: '#64748B' }}
            />
            <span style={{ color: 'var(--color-ink-secondary)' }}>Coming Soon</span>
          </div>
        )}
      </div>

      {/* Accessible Zoom & Reset Controls (44x44px min touch targets) */}
      <div
        className="absolute bottom-3 right-3 z-[400] flex flex-col gap-1.5"
        role="group"
        aria-label="Overview map zoom and view controls"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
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
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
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
          aria-label="Reset overview map"
          title="Reset overview map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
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
  )
}
