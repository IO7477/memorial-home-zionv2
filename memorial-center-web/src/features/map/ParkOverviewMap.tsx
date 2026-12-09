import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { OVERVIEW_BOUNDS, svgToLeaflet } from '../../data/sections'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import type { MapMode } from './mapConfig'

interface ParkOverviewMapProps {
  mode: MapMode
  onSelectSection: (sectionId: string) => void
}

const EMPTY_SECTIONS: ParkSection[] = []
const EMPTY_LOTS: Lot[] = []

const SHORT_SECTION_LABELS: Record<string, string> = {
  'memory-lawns-1': 'Memory Lawns 1',
  'memory-lawns-2': 'Memory Lawns 2',
  'memory-lawns-4': 'Memory Lawns 4',
  'memory-lawns-5': 'Memory Lawns 5',
  'estate-of-peace-1': 'Estate of Peace 1',
  'eternal-lawns-2-west': 'Eternal 2W',
  'eternal-lawns-2-east': 'Eternal 2E',
  'eternal-lawns-3': 'Eternal 3',
  'eternal-lawns-4': 'Eternal 4',
  'plaza-of-dignity-1': 'Plaza of Dignity',
  'gentle-acres-lawns-1': 'Gentle Acres',
  'plaza-of-hope-1': 'Plaza of Hope',
}

const PARK_OVERVIEW_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <rect width="1000" height="800" fill="#F4F7F5"/>

  <!-- Subtle Botanical Backdrop Framing -->
  <rect x="14" y="14" width="972" height="772" rx="18" fill="none" stroke="#DCE5E0" stroke-width="1.5"/>

  <!-- Park Grounds Perimeter -->
  <polygon points="132,262 614,76 756,344 736,500 436,696 208,505" fill="#EAF1EC" stroke="#C5D4CC" stroke-width="2"/>

  <!-- Eastern Future Lawn Quadrants (Visual Context) -->
  <polygon points="528,150 610,118 672,276 574,312" fill="#E1EBE5" stroke="#CBD8D1" stroke-width="1.2"/>
  <polygon points="582,340 682,304 732,414 714,484 636,514" fill="#E1EBE5" stroke="#CBD8D1" stroke-width="1.2"/>

  <!-- Reserve Area Parcel (East) -->
  <polygon points="776,366 942,366 942,512 768,512" fill="#DCE6E0" stroke="#9AA8A1" stroke-width="1.5" stroke-dasharray="6 4"/>

  <!-- Road Network -->
  <!-- MacArthur Highway (West) -->
  <path d="M 14 175 L 188 688" fill="none" stroke="#64748B" stroke-width="44" stroke-linecap="round"/>
  <path d="M 14 175 L 188 688" fill="none" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="10 10"/>

  <!-- Entrance Pad (Main Gate / Admin / Chapel Strip) -->
  <polygon points="78,284 132,262 212,504 156,526" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>

  <!-- Perimeter & Internal Park Roads -->
  <g fill="none" stroke="#7A858C" stroke-linecap="round" stroke-linejoin="round">
    <!-- Top & East Perimeter (Chrysanthemum Lane) -->
    <path d="M 134 264 L 614 76 L 752 344" stroke-width="16"/>
    <!-- Tulip Drive (South & Southeast Curve) -->
    <path d="M 434 692 L 724 504 Q 764 440 752 344" stroke-width="18"/>
    <!-- Carnation Avenue -->
    <path d="M 136 336 L 336 376" stroke-width="18"/>
    <!-- Hydrangea Road -->
    <path d="M 392 288 L 342 168" stroke-width="14"/>
    <!-- Gardenia Drive -->
    <path d="M 464 486 L 506 644" stroke-width="14"/>
    <!-- Calla Lily Road -->
    <path d="M 532 356 L 710 290" stroke-width="16"/>
    <!-- Rose Lane -->
    <path d="M 514 116 L 634 524" stroke-width="14"/>
    <!-- Enlarged Orchids Road Roundabout -->
    <circle cx="435" cy="385" r="98" stroke-width="20"/>
  </g>

  <!-- Roundabout Interior & Cross Walkways -->
  <circle cx="435" cy="385" r="87" fill="#E6EFEA" stroke="#C5A059" stroke-width="1.5"/>
  <line x1="348" y1="385" x2="522" y2="385" stroke="#FFFFFF" stroke-width="3.5"/>
  <line x1="435" y1="298" x2="435" y2="472" stroke="#FFFFFF" stroke-width="3.5"/>

  <!-- Architectural Road Labels -->
  <g font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="1.2" fill="#FFFFFF" text-anchor="middle">
    <text transform="translate(82, 435) rotate(71)">MACARTHUR HIGHWAY</text>
    <text transform="translate(238, 355) rotate(11)" fill="#F8FAFC">CARNATION AVENUE</text>
    <text transform="translate(366, 228) rotate(70)" fill="#F8FAFC">HYDRANGEA RD</text>
    <text transform="translate(486, 566) rotate(73)" fill="#F8FAFC">GARDENIA DR</text>
    <text transform="translate(622, 323) rotate(-20)" fill="#F8FAFC">CALLA LILY ROAD</text>
    <text transform="translate(574, 320) rotate(73)" fill="#F8FAFC">ROSE LANE</text>
    <text transform="translate(690, 212) rotate(63)" fill="#F8FAFC">CHRYSANTHEMUM LN</text>
    <text transform="translate(592, 594) rotate(-33)" fill="#F8FAFC">TULIP DRIVE</text>
  </g>

  <!-- Roundabout Label -->
  <text x="435" y="497" font-family="Inter, system-ui, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1.2" fill="#2E5E4E" text-anchor="middle">ORCHIDS ROAD</text>

  <!-- North Compass Rose (Top-Right Corner, clear of bottom-left legend) -->
  <g transform="translate(942, 74)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-16 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,16 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-26" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>

  <!-- Subtitle Footer -->
  <text x="500" y="768" font-family="Newsreader, Georgia, serif" font-size="14" font-weight="500" fill="#525B60" text-anchor="middle">Mt. Zion Memorial Park · Barangay Palakipak, Rosales, Pangasinan</text>
</svg>
`.trim()

const PARK_OVERVIEW_SVG_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  PARK_OVERVIEW_SVG,
)}`

const LANDMARK_MARKERS: Array<{ id: string; label: string; coords: [number, number] }> = [
  { id: 'lm-gate', label: 'Main Gate', coords: svgToLeaflet(92, 286) },
  { id: 'lm-admin', label: 'Admin Office', coords: svgToLeaflet(118, 366) },
  { id: 'lm-chapel', label: 'Chapel', coords: svgToLeaflet(150, 458) },
  { id: 'lm-reserve', label: 'Reserve Area', coords: svgToLeaflet(856, 438) },
]

export function ParkOverviewMap({ mode, onSelectSection }: ParkOverviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const sectionsLayerRef = useRef<L.LayerGroup | null>(null)
  const noticeRef = useRef<HTMLDivElement | null>(null)

  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null)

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
      minZoom: -1,
      maxZoom: 2,
      zoomSnap: 0.25,
      maxBounds: [
        [-80, -100],
        [880, 1100],
      ],
      maxBoundsViscosity: 0.85,
    })

    L.imageOverlay(PARK_OVERVIEW_SVG_URI, OVERVIEW_BOUNDS).addTo(map)

    const landmarksLayer = L.layerGroup().addTo(map)
    for (const landmark of LANDMARK_MARKERS) {
      L.marker(landmark.coords, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [96, 20],
          iconAnchor: [48, 10],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:96px;padding:1.5px 6px;border-radius:9999px;background:rgba(255,255,255,0.95);border:1px solid #C5A059;color:#1A1D20;font-family:var(--font-sans);font-size:10px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.14);white-space:nowrap;">${landmark.label}</div>`,
        }),
      }).addTo(landmarksLayer)
    }

    const sectionsLayer = L.layerGroup().addTo(map)
    map.fitBounds(OVERVIEW_BOUNDS, { padding: [20, 20] })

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
        if (section.isDigitized) {
          onSelectSection(section.id)
        } else {
          setComingSoonNotice(
            `${section.name} (${section.pageRef}) is scheduled for blueprint digitization.`,
          )
        }
      })

      polygon.bindTooltip(
        section.isDigitized
          ? `<strong>${section.name}</strong> · ${availableCount} Available (${section.pageRef})`
          : `<strong>${section.name}</strong> · Coming Soon (${section.pageRef})`,
        { direction: 'top', sticky: true },
      )

      polygon.addTo(layer)

      const shortLabel = SHORT_SECTION_LABELS[section.id] ?? section.name
      const badgeText = section.isDigitized ? `${availableCount} Available` : 'Coming Soon'
      const badgeBg = section.isDigitized ? '#2E5E4E' : 'rgba(255, 255, 255, 0.92)'
      const badgeColor = section.isDigitized ? '#FFFFFF' : '#525B60'
      const badgeBorder = section.isDigitized ? '#C5A059' : '#CBD5E1'

      L.marker(section.labelPosition, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [110, 32],
          iconAnchor: [55, 16],
          html: `<div style="display:flex;flex-direction:column;align-items:center;gap:1.5px;pointer-events:none;width:110px;">
            <span style="padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.92);color:#1A1D20;font-family:var(--font-sans);font-size:9.5px;font-weight:700;line-height:1.2;box-shadow:0 1px 2px rgba(0,0,0,0.12);white-space:nowrap;">${shortLabel}</span>
            <span style="padding:0.5px 5px;border-radius:9999px;background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};font-family:var(--font-mono);font-size:8.5px;font-weight:600;line-height:1.25;white-space:nowrap;">${badgeText}</span>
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
    mapRef.current?.fitBounds(OVERVIEW_BOUNDS, { padding: [20, 20] })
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
