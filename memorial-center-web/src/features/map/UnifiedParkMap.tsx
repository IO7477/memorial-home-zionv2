import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import maplibregl, { type MapGeoJSONFeature, type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl'
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson'
import { Compass, Info, LocateFixed, Minus, Plus, RotateCcw, Trees, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { StatusBadge } from '../../components/StatusBadge'
import { SECTION_FITS } from '../../data/sectionFits'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { CoordinatePair, Lot, LotTier, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { LotInspectorDrawer } from './LotInspectorDrawer'
import {
  DEFAULT_MAP_FILTERS,
  filterLots,
  getLotPolygonStyle,
  type MapFilters,
  type MapMode,
} from './mapConfig'
import { MapFilterBar } from './MapFilterBar'
import { MapLegend } from './MapLegend'
import { computeConvexHull, projectSectionLotsToOverview } from './overviewProjection'
import { MAPZION_LANDMARKS, MAPZION_SECTION_LABELS, MAPZION_SECTION_POLYGONS } from './mapzionGeometry'
import { MAPZION_SECTION_FITS } from './mapzionSectionFits'
import { loadThemedMapzionImageUrl, MAPZION_BOUNDS_COORDS } from './mapzionOverlay'
import { MAX_BOX, OVERVIEW_BOX, simplePolygon, simpleToLngLat, type LngLat } from './parkMapGeo'
import { animateCamera, enterElements, pulseLine, revealFeatures, type MotionHandle } from './parkMapMotion'
import { addParkImages, BLOCK_LAYERS, createParkStyle, LOT_LAYERS, SECTION_LAYERS } from './parkMapStyle'
import { SectionalHeaderBar } from './SectionalHeaderBar'

interface UnifiedParkMapProps {
  mode: MapMode
  activeSectionId: string | null
  highlightedLotId?: string | null
  focusedBlockCode?: string | null
  headerBadge?: string
  fullBleed?: boolean
  isActive?: boolean
  hideBuiltInFilterBar?: boolean
  panelLeftInset?: boolean
  filters?: MapFilters
  onFiltersChange?: (next: MapFilters) => void
  onFocusBlock?: (blockCode: string | null) => void
  onSelectSection: (sectionId: string | null) => void
  renderInspectorFooter?: (lot: Lot) => ReactNode
}

interface BlockSummary {
  blockCode: string
  featureId: number
  lots: Lot[]
  totalCount: number
  availableCount: number
  /** All plot corners, in map [lng, lat]. */
  points: LngLat[]
  center: CoordinatePair
  footprintCoords: CoordinatePair[]
  representativeLot: Lot
}

interface LotPlacement {
  lot: Lot
  featureId: number
  center: CoordinatePair
}

const EMPTY_SECTIONS: ParkSection[] = []
const EMPTY_LOTS: Lot[] = []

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

const COMPACT_BADGE_SECTION_IDS = new Set([
  'eternal-lawns-2-west',
  'eternal-lawns-2-east',
  'eternal-lawns-3',
  'eternal-lawns-4',
])

const MAX_ZOOM = 17.5
const OVERVIEW_PADDING = 16
const SECTION_PADDING = 40
const BLOCK_PADDING = 72
const BLOCK_ZOOM_GAIN = 1.7

function getDominantTier(lotsInBlock: Lot[]): LotTier {
  const counts = new Map<LotTier, number>()
  for (const lot of lotsInBlock) {
    counts.set(lot.tier, (counts.get(lot.tier) ?? 0) + 1)
  }
  let bestTier: LotTier = lotsInBlock[0].tier
  let bestCount = -1
  for (const [tier, count] of counts) {
    if (count > bestCount) {
      bestTier = tier
      bestCount = count
    }
  }
  return bestTier
}

/**
 * Bearing that turns a section's block rows square to the screen: the sheet's row direction,
 * snapped to the nearest quarter turn so the map never rotates by more than 45°.
 */
function sectionBearing(sectionId: string | null): number {
  const fit = sectionId ? (MAPZION_SECTION_FITS[sectionId] ?? SECTION_FITS[sectionId]) : undefined
  if (!fit) return 0
  const angle = (Math.atan2(fit[3], fit[0]) * 180) / Math.PI // clockwise on screen (SVG y is down)
  return ((angle % 90) + 135) % 90 - 45
}

/** Camera that fits points on screen at a bearing (Web Mercator is ~linear around 0°/0°). */
function fitCamera(
  map: MapLibreMap,
  points: LngLat[],
  { bearing = 0, padding = 24, maxZoom = MAX_ZOOM }: { bearing?: number; padding?: number; maxZoom?: number } = {},
) {
  const rad = (bearing * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of points) {
    // screen axes: x right, y down; content turns counter-clockwise by the bearing
    const sx = x * cos - y * sin
    const sy = -(x * sin + y * cos)
    if (sx < minX) minX = sx
    if (sx > maxX) maxX = sx
    if (sy < minY) minY = sy
    if (sy > maxY) maxY = sy
  }
  const container = map.getContainer()
  const w = Math.max(1, container.clientWidth - padding * 2)
  const h = Math.max(1, container.clientHeight - padding * 2)
  const pxPerDeg = Math.min(w / Math.max(maxX - minX, 1e-9), h / Math.max(maxY - minY, 1e-9))
  const zoom = Math.min(maxZoom, Math.log2((pxPerDeg * 360) / 512))
  const cx = (minX + maxX) / 2
  const cy = -(minY + maxY) / 2
  return {
    center: [cx * cos + cy * sin, -cx * sin + cy * cos] as [number, number],
    zoom,
    bearing,
    pitch: 0,
  }
}

function lotFeatureProps(lot: Lot, mode: MapMode) {
  const style = getLotPolygonStyle(lot, mode, { isDimmed: false, isSelected: false, isHighlighted: false })
  const dashText = style.dashArray ? String(style.dashArray) : ''
  const dash = !dashText
    ? 'solid'
    : dashText.startsWith('6')
      ? 'reserved'
      : dashText.startsWith('8')
        ? 'occupied'
        : dashText.startsWith('2')
          ? 'maintenance'
          : dashText.startsWith('5')
            ? 'not-for-sale'
            : 'unavailable'
  return {
    fill: style.fillColor ?? '#3A7D5C',
    stroke: style.color ?? '#265940',
    weight: style.weight ?? 1.5,
    fillOpacity: style.fillOpacity ?? 0.42,
    available: lot.status === 'Available',
    hasTree: lot.hasTree,
    notForSale: lot.status === 'Not for Sale',
    dash,
  }
}

function sectionLabelHtml(section: ParkSection, availableCount: number): string {
  const shortLabel = SHORT_SECTION_LABELS[section.id] ?? section.name
  const isCompact = COMPACT_BADGE_SECTION_IDS.has(section.id)
  const badgeText = section.isDigitized
    ? `${availableCount} ${isCompact ? 'avail.' : 'Available'}`
    : 'Coming Soon'
  const badgeBg = section.isDigitized ? '#2E5E4E' : 'rgba(255, 255, 255, 0.92)'
  const badgeColor = section.isDigitized ? '#FFFFFF' : '#525B60'
  const badgeBorder = section.isDigitized ? '#C5A059' : '#CBD5E1'
  return `<div class="mhz-ov-label${isCompact ? ' mhz-ov-roundabout' : ''}" style="display:flex;flex-direction:column;align-items:center;gap:1.5px;pointer-events:none;width:110px;">
    <span style="padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.92);color:#1A1D20;font-family:var(--font-sans);font-size:9.5px;font-weight:700;line-height:1.2;box-shadow:0 1px 2px rgba(0,0,0,0.12);white-space:nowrap;">${shortLabel}</span>
    <span class="mhz-ov-badge" style="padding:0.5px 5px;border-radius:9999px;background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};font-family:var(--font-mono);font-size:8.5px;font-weight:600;line-height:1.25;white-space:nowrap;">${badgeText}</span>
  </div>`
}

function markerElement(html: string): HTMLDivElement {
  const el = document.createElement('div')
  el.className = 'mhz-map-marker'
  el.innerHTML = html
  return el
}

export function UnifiedParkMap({
  mode,
  activeSectionId,
  highlightedLotId = null,
  focusedBlockCode: controlledFocusedBlockCode,
  headerBadge,
  fullBleed = false,
  isActive = true,
  hideBuiltInFilterBar = false,
  panelLeftInset = false,
  filters: controlledFilters,
  onFiltersChange,
  onFocusBlock,
  onSelectSection,
  renderInspectorFooter,
}: UnifiedParkMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const noticeRef = useRef<HTMLDivElement | null>(null)
  const tooltipRef = useRef<maplibregl.Popup | null>(null)
  const sectionMarkersRef = useRef<maplibregl.Marker[]>([])
  const landmarkMarkersRef = useRef<maplibregl.Marker[]>([])
  const cameraMotionRef = useRef<MotionHandle | null>(null)
  const hoverRef = useRef<{ source: string; id: number } | null>(null)
  const onSelectSectionRef = useRef(onSelectSection)
  const onFocusBlockRef = useRef(onFocusBlock)
  const activeSectionIdRef = useRef(activeSectionId)
  const lastFlownSectionRef = useRef<string | null>(null)
  const lastFlownHighlightRef = useRef<string | null>(null)
  const lastFlownBlockRef = useRef<string | null>(null)
  const enteredRef = useRef(false)
  const markersOnMapRef = useRef(new WeakSet<maplibregl.Marker>())

  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null)
  const [zoomLevel, setZoomLevel] = useState(0)
  const [bearing, setBearing] = useState(0)
  const [internalFilters, setInternalFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const filters = controlledFilters ?? internalFilters
  const setFilters = (next: MapFilters) => {
    if (onFiltersChange) {
      onFiltersChange(next)
    } else {
      setInternalFilters(next)
    }
  }
  const [focusedState, setFocusedState] = useState<{
    sectionId: string | null
    blockCode: string | null
  }>({ sectionId: null, blockCode: null })
  const [selectedState, setSelectedState] = useState<{
    sectionId: string | null
    lotId: string | null
  }>({ sectionId: null, lotId: null })
  const [dismissedHighlightId, setDismissedHighlightId] = useState<string | null>(null)
  const [prevHighlightId, setPrevHighlightId] = useState<string | null>(highlightedLotId)
  const [hoveredLot, setHoveredLot] = useState<Lot | null>(null)
  const [hoveredBlock, setHoveredBlock] = useState<BlockSummary | null>(null)
  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null)
  const [mapzionReady, setMapzionReady] = useState(false)

  if (highlightedLotId !== prevHighlightId) {
    setPrevHighlightId(highlightedLotId)
    if (highlightedLotId) {
      setDismissedHighlightId(null)
      setSelectedState({ sectionId: null, lotId: null })
    }
  }

  useEffect(() => {
    onSelectSectionRef.current = onSelectSection
  }, [onSelectSection])

  useEffect(() => {
    onFocusBlockRef.current = onFocusBlock
  }, [onFocusBlock])

  useEffect(() => {
    activeSectionIdRef.current = activeSectionId
  }, [activeSectionId])

  useEffect(() => {
    if (!isActive || !mapRef.current) return
    const map = mapRef.current
    const raf = requestAnimationFrame(() => map.resize())
    const timer = window.setTimeout(() => map.resize(), 380)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [isActive])

  // Load user's Mapzion.svg directly as the Level 1 overview layer aligned to 1000x800.
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    let cancelled = false
    let objectUrl: string | null = null

    loadThemedMapzionImageUrl()
      .then((url) => {
        if (cancelled || !map.getStyle()) {
          URL.revokeObjectURL(url)
          return
        }
        objectUrl = url
        if (!map.getSource('mapzion-overview')) {
          map.addSource('mapzion-overview', {
            type: 'image',
            url,
            coordinates: MAPZION_BOUNDS_COORDS,
          })
        }
        if (!map.getLayer('mapzion-overview-layer')) {
          map.addLayer(
            {
              id: 'mapzion-overview-layer',
              type: 'raster',
              source: 'mapzion-overview',
              paint: {
                'raster-opacity': activeSectionIdRef.current ? 0.28 : 1,
                'raster-fade-duration': 150,
              },
            },
            'sections-fill',
          )
        }
        setMapzionReady(true)
      })
      .catch(() => {
        // Fallback: keep procedural site layers visible if Mapzion.svg fails to decode.
      })

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [mapInstance])

  // Dim the Mapzion.svg overview backdrop on Level 2/3 so blocks and plots read clearly.
  useEffect(() => {
    const map = mapInstance
    if (!map || !mapzionReady) return
    if (map.getLayer('mapzion-overview-layer')) {
      map.setPaintProperty('mapzion-overview-layer', 'raster-opacity', activeSectionId ? 0.28 : 1)
    }
  }, [mapInstance, mapzionReady, activeSectionId])

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const sections = sectionsQuery.data ?? EMPTY_SECTIONS
  const allLots = lotsQuery.data ?? EMPTY_LOTS

  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) ?? null,
    [sections, activeSectionId],
  )

  const allMatchingIds = useMemo(
    () => filterLots(allLots, filters, mode),
    [allLots, filters, mode],
  )

  const availableCountBySection = useMemo(() => {
    const counts = new Map<string, number>()
    for (const lot of allLots) {
      if (lot.status === 'Available' && allMatchingIds.has(lot.id)) {
        counts.set(lot.sectionId, (counts.get(lot.sectionId) ?? 0) + 1)
      }
    }
    return counts
  }, [allLots, allMatchingIds])

  // Place only the active section's lots on the overview canvas, inside its lawn.
  const projectedSectionLots = useMemo(() => {
    if (!activeSection) return EMPTY_LOTS
    const sectionLots = allLots.filter((l) => l.sectionId === activeSection.id)
    return projectSectionLotsToOverview(activeSection, sectionLots, MAPZION_SECTION_FITS)
  }, [activeSection, allLots])

  const matchingIds = useMemo(
    () => filterLots(projectedSectionLots, filters, mode),
    [projectedSectionLots, filters, mode],
  )

  const { lotPlacements, lotById, blockSummaries, blockByCode } = useMemo(() => {
    const placements: LotPlacement[] = []
    const byId = new Map<string, LotPlacement>()
    const grouped = new Map<string, { lots: Lot[]; allPoints: CoordinatePair[] }>()

    projectedSectionLots.forEach((lot, index) => {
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
      const placement: LotPlacement = {
        lot,
        featureId: index + 1,
        center: [(minY + maxY) / 2, (minX + maxX) / 2],
      }
      placements.push(placement)
      byId.set(lot.id, placement)

      let entry = grouped.get(lot.blockCode)
      if (!entry) {
        entry = { lots: [], allPoints: [] }
        grouped.set(lot.blockCode, entry)
      }
      entry.lots.push(lot)
      for (const pt of lot.polygonCoords) entry.allPoints.push(pt)
    })

    const summaries: BlockSummary[] = []
    const byCode = new Map<string, BlockSummary>()
    let blockId = 0
    for (const [blockCode, { lots: blockLots, allPoints }] of grouped) {
      blockId += 1
      const availableInBlock = blockLots.filter(
        (l) => l.status === 'Available' && matchingIds.has(l.id),
      )
      const firstAvailable = availableInBlock[0] ?? blockLots[0]
      const representativeLot: Lot = {
        ...firstAvailable,
        tier: getDominantTier(blockLots),
        status: availableInBlock.length > 0 ? 'Available' : firstAvailable.status,
      }
      const footprint = computeConvexHull(allPoints)
      let cy = 0
      let cx = 0
      for (const [y, x] of footprint) {
        cy += y
        cx += x
      }
      const summary: BlockSummary = {
        blockCode,
        featureId: blockId,
        lots: blockLots,
        totalCount: blockLots.length,
        availableCount: availableInBlock.length,
        points: allPoints.map(simpleToLngLat),
        center: [cy / footprint.length, cx / footprint.length],
        footprintCoords: footprint,
        representativeLot,
      }
      summaries.push(summary)
      byCode.set(blockCode, summary)
    }

    return { lotPlacements: placements, lotById: byId, blockSummaries: summaries, blockByCode: byCode }
  }, [projectedSectionLots, matchingIds])

  const highlightedLot = useMemo(() => {
    if (!highlightedLotId) return null
    return projectedSectionLots.find((l) => l.id === highlightedLotId) ?? null
  }, [highlightedLotId, projectedSectionLots])

  const focusedBlockCode =
    controlledFocusedBlockCode !== undefined
      ? controlledFocusedBlockCode
      : focusedState.sectionId === activeSectionId
        ? focusedState.blockCode
        : highlightedLot?.blockCode ?? null

  const selectedLotId =
    selectedState.sectionId === activeSectionId
      ? selectedState.lotId
      : dismissedHighlightId === highlightedLotId
        ? null
        : highlightedLot?.id ?? null

  const selectedLot = useMemo(
    () => projectedSectionLots.find((lot) => lot.id === selectedLotId) ?? null,
    [projectedSectionLots, selectedLotId],
  )

  const activeSectionPoints = useMemo(() => {
    if (!activeSection) return null
    const coords = MAPZION_SECTION_POLYGONS[activeSection.id] ?? activeSection.overviewPolygonCoords
    if (coords.length < 3) return null
    return coords.map(simpleToLngLat)
  }, [activeSection])

  const activeBearing = useMemo(() => sectionBearing(activeSectionId), [activeSectionId])

  const sectionFitZoom = useMemo(() => {
    if (!mapInstance || !activeSectionPoints) return 0
    return fitCamera(mapInstance, activeSectionPoints, { bearing: activeBearing, padding: SECTION_PADDING }).zoom
  }, [mapInstance, activeSectionPoints, activeBearing])

  const isPlotLevel =
    Boolean(activeSectionId) && (Boolean(focusedBlockCode) || zoomLevel >= sectionFitZoom + 1.15)

  // A block opens at most this far beyond the lawn view, so its neighbours stay in sight.
  const blockMaxZoomRef = useRef(MAX_ZOOM)
  useEffect(() => {
    blockMaxZoomRef.current = sectionFitZoom > 0 ? sectionFitZoom + BLOCK_ZOOM_GAIN : MAX_ZOOM
  }, [sectionFitZoom])

  const isPlotLevelRef = useRef(isPlotLevel)
  useEffect(() => {
    isPlotLevelRef.current = isPlotLevel
  }, [isPlotLevel])

  const focusedBlockCodeRef = useRef(focusedBlockCode)
  useEffect(() => {
    focusedBlockCodeRef.current = focusedBlockCode
  }, [focusedBlockCode])

  // Lookup tables for the pointer handlers (kept in refs so the map is created once).
  const lookupRef = useRef({
    sections: [] as ParkSection[],
    available: new Map<string, number>(),
    lotPlacements: [] as LotPlacement[],
    blockSummaries: [] as BlockSummary[],
  })
  useEffect(() => {
    lookupRef.current = { sections, available: availableCountBySection, lotPlacements, blockSummaries }
  }, [sections, availableCountBySection, lotPlacements, blockSummaries])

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

  function flyTo(target: ReturnType<typeof fitCamera>, duration: number) {
    const map = mapRef.current
    if (!map) return
    cameraMotionRef.current?.cancel()
    cameraMotionRef.current = animateCamera(map, target, { duration })
  }

  function overviewCamera(map: MapLibreMap) {
    return fitCamera(map, [OVERVIEW_BOX[0], OVERVIEW_BOX[1]], { bearing: 0, padding: OVERVIEW_PADDING })
  }

  // ONE persistent MapLibre map for all three levels.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = new maplibregl.Map({
      container,
      style: createParkStyle(),
      bounds: [OVERVIEW_BOX[0], OVERVIEW_BOX[1]],
      fitBoundsOptions: { padding: OVERVIEW_PADDING },
      maxBounds: [MAX_BOX[0], MAX_BOX[1]],
      minZoom: 8.5,
      maxZoom: MAX_ZOOM,
      attributionControl: false,
      renderWorldCopies: false,
      pitchWithRotate: false,
      touchPitch: false,
      dragRotate: true,
      fadeDuration: 150,
    })
    map.touchZoomRotate.enableRotation()
    map.on('styleimagemissing', () => addParkImages(map))

    const tooltip = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      className: 'mhz-map-tooltip',
      anchor: 'bottom',
      offset: 16,
      maxWidth: 'none',
    })
    tooltipRef.current = tooltip

    let overviewZoom = map.getZoom()
    const syncZoom = () => {
      const zoom = map.getZoom()
      const rel = zoom - overviewZoom
      container.dataset.density = rel < -0.75 ? 'minimal' : rel < -0.35 ? 'names' : 'full'
      setZoomLevel(zoom)
    }

    function setHover(next: { source: string; id: number } | null) {
      const prev = hoverRef.current
      if (prev && next && prev.source === next.source && prev.id === next.id) return
      if (prev && map.getSource(prev.source)) map.setFeatureState(prev, { hover: false })
      if (next) map.setFeatureState(next, { hover: true })
      hoverRef.current = next
    }

    function topFeature(point: maplibregl.PointLike): MapGeoJSONFeature | null {
      const layers = [
        ...(isPlotLevelRef.current ? LOT_LAYERS : []),
        ...(activeSectionIdRef.current && !isPlotLevelRef.current ? BLOCK_LAYERS : []),
        ...SECTION_LAYERS,
      ].filter((id) => map.getLayer(id))
      const hits = map.queryRenderedFeatures(point, { layers })
      return hits.find((f) => !(f.layer.id === 'sections-fill' && f.properties.sid === activeSectionIdRef.current)) ?? null
    }

    function handleMove(e: maplibregl.MapMouseEvent) {
      const hit = topFeature(e.point)
      const canvas = map.getCanvas()
      if (!hit || hit.id === undefined) {
        setHover(null)
        tooltip.remove()
        canvas.style.cursor = ''
        setHoveredLot(null)
        setHoveredBlock(null)
        return
      }
      const id = Number(hit.id)
      const { lotPlacements: lots, blockSummaries: blocks, available } = lookupRef.current
      if (hit.layer.id === 'lots-fill') {
        setHover({ source: 'lots', id })
        tooltip.remove()
        canvas.style.cursor = 'pointer'
        setHoveredBlock(null)
        setHoveredLot(lots[id - 1]?.lot ?? null)
      } else if (hit.layer.id === 'blocks-fill') {
        setHover({ source: 'blocks', id })
        tooltip.remove()
        canvas.style.cursor = 'pointer'
        setHoveredLot(null)
        setHoveredBlock(blocks[id - 1] ?? null)
      } else if (hit.layer.id === 'sections-fill') {
        setHover({ source: 'sections', id })
        setHoveredLot(null)
        setHoveredBlock(null)
        canvas.style.cursor = 'pointer'
        const p = hit.properties
        const count = available.get(String(p.sid)) ?? 0
        tooltip
          .setLngLat(e.lngLat)
          .setHTML(
            p.digitized
              ? `<strong>${p.name}</strong> · ${count} Available (${p.pageRef})`
              : `<strong>${p.name}</strong> · Coming Soon (${p.pageRef})`,
          )
          .addTo(map)
      }
    }

    function handleClick(e: maplibregl.MapMouseEvent) {
      const hit = topFeature(e.point)
      if (!hit || hit.id === undefined) return
      const id = Number(hit.id)
      const { sections: allSections, lotPlacements: lots, blockSummaries: blocks } = lookupRef.current
      const currentSec = activeSectionIdRef.current
      if (hit.layer.id === 'lots-fill') {
        const lot = lots[id - 1]?.lot
        if (!lot) return
        if (focusedBlockCodeRef.current && lot.blockCode !== focusedBlockCodeRef.current) {
          setFocusedState({ sectionId: currentSec, blockCode: lot.blockCode })
          onFocusBlockRef.current?.(lot.blockCode)
        }
        setSelectedState({ sectionId: currentSec, lotId: lot.id })
      } else if (hit.layer.id === 'blocks-fill') {
        const block = blocks[id - 1]
        if (!block) return
        setHoveredBlock(null)
        setHoveredLot(null)
        setSelectedState({ sectionId: currentSec, lotId: null })
        setFocusedState({ sectionId: currentSec, blockCode: block.blockCode })
        onFocusBlockRef.current?.(block.blockCode)
        flyTo(
          fitCamera(map, block.points, {
            bearing: sectionBearing(currentSec),
            padding: BLOCK_PADDING,
            maxZoom: blockMaxZoomRef.current,
          }),
          650,
        )
      } else if (hit.layer.id === 'sections-fill') {
        const section = allSections.find((s) => s.id === hit.properties.sid)
        if (!section) return
        if (!section.isDigitized) {
          setComingSoonNotice(`${section.name} (${section.pageRef}) is scheduled for blueprint digitization.`)
          return
        }
        tooltip.remove()
        setHoveredBlock(null)
        setHoveredLot(null)
        setFocusedState({ sectionId: section.id, blockCode: null })
        onFocusBlockRef.current?.(null)
        setSelectedState({ sectionId: section.id, lotId: null })
        onSelectSectionRef.current(section.id)
      }
    }

    function handleLeave() {
      setHover(null)
      tooltip.remove()
      setHoveredLot(null)
      setHoveredBlock(null)
    }

    map.on('load', () => {
      addParkImages(map)
      overviewZoom = map.getZoom()
      syncZoom()
      setMapInstance(map)
    })
    map.on('zoom', syncZoom)
    map.on('rotate', () => setBearing(map.getBearing()))
    map.on('mousemove', handleMove)
    map.on('click', handleClick)
    map.on('mouseout', handleLeave)

    mapRef.current = map

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.resize()) : null
    resizeObserver?.observe(container)

    return () => {
      resizeObserver?.disconnect()
      cameraMotionRef.current?.cancel()
      tooltip.remove()
      for (const m of sectionMarkersRef.current) m.remove()
      for (const m of landmarkMarkersRef.current) m.remove()
      sectionMarkersRef.current = []
      landmarkMarkersRef.current = []
      hoverRef.current = null
      tooltipRef.current = null
      mapRef.current = null
      setMapInstance(null)
      // React runs this component's effect cleanups in order, and this effect is first, so
      // removing the map here would pull it out from under the later cleanups (the plot
      // reveal resets feature-state as it cancels). Remove it once they have all run.
      queueMicrotask(() => map.remove())
    }
  }, [])

  // Sections (Level 1 lawns): geometry, and their HTML name/availability labels.
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const source = map.getSource<GeoJSONSource>('sections')
    if (!source) return

    const data: FeatureCollection<Polygon> = {
      type: 'FeatureCollection',
      features: sections
        .map((section, i) => {
          const coords = MAPZION_SECTION_POLYGONS[section.id] ?? section.overviewPolygonCoords
          if (coords.length < 3) return null
          return {
            type: 'Feature' as const,
            id: i + 1,
            geometry: simplePolygon(coords),
            properties: {
              sid: section.id,
              name: section.name,
              pageRef: section.pageRef,
              digitized: section.isDigitized,
            },
          }
        })
        .filter((f): f is NonNullable<typeof f> => f !== null),
    }
    source.setData(data)

    for (const m of sectionMarkersRef.current) {
      m.remove()
      markersOnMapRef.current.delete(m)
    }
    sectionMarkersRef.current = sections.map((section) =>
      new maplibregl.Marker({
        element: markerElement(sectionLabelHtml(section, availableCountBySection.get(section.id) ?? 0)),
        anchor: 'center',
        rotationAlignment: 'viewport',
      }).setLngLat(simpleToLngLat(MAPZION_SECTION_LABELS[section.id] ?? section.labelPosition)),
    )

    // Page entrance: lawns fade in one after another, then their labels rise into place.
    if (!enteredRef.current && data.features.length > 0) {
      enteredRef.current = true
      const order = [...data.features].sort(
        (a, b) => (a.geometry.coordinates[0][0][0] as number) - (b.geometry.coordinates[0][0][0] as number),
      )
      const reveal = revealFeatures(map, 'sections', order.map((f) => [Number(f.id)]), { duration: 520, gap: 45 })
      return () => reveal.cancel()
    }
  }, [mapInstance, sections, availableCountBySection])

  // Show section labels only on the overview; landmarks everywhere except the plot level.
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const showLabels = !activeSectionId
    const elements: Element[] = []
    const onMap = markersOnMapRef.current
    const show = (marker: maplibregl.Marker, visible: boolean) => {
      if (visible && !onMap.has(marker)) {
        marker.addTo(map)
        onMap.add(marker)
        elements.push(marker.getElement().firstElementChild ?? marker.getElement())
      } else if (!visible && onMap.has(marker)) {
        marker.remove()
        onMap.delete(marker)
      }
    }
    for (const marker of sectionMarkersRef.current) show(marker, showLabels)

    if (landmarkMarkersRef.current.length === 0) {
      landmarkMarkersRef.current = MAPZION_LANDMARKS.map((landmark) =>
        new maplibregl.Marker({
          element: markerElement(
            `<div class="mhz-ov-landmark" style="display:inline-flex;align-items:center;justify-content:center;padding:2px 8px;border-radius:9999px;background:rgba(255,255,255,0.95);border:1px solid #C5A059;color:#1A1D20;font-family:var(--font-sans);font-size:10px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.14);white-space:nowrap;pointer-events:none;">${landmark.label}</div>`,
          ),
          anchor: 'center',
        }).setLngLat(simpleToLngLat(landmark.position)),
      )
    }
    for (const marker of landmarkMarkersRef.current) show(marker, !isPlotLevel)

    const entrance = enterElements(elements, { delay: elements.length > 8 ? 380 : 120 })
    return () => entrance.cancel()
  }, [mapInstance, activeSectionId, isPlotLevel, sections, availableCountBySection])

  // Section feature-states: the active lawn becomes a frame, the others fade to context.
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    sections.forEach((section, i) => {
      map.setFeatureState(
        { source: 'sections', id: i + 1 },
        { active: section.id === activeSectionId, context: Boolean(activeSectionId) && section.id !== activeSectionId },
      )
    })
  }, [mapInstance, sections, activeSectionId])

  // Level 2 blocks and Level 3 plots of the active section.
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const blocks = map.getSource<GeoJSONSource>('blocks')
    const labels = map.getSource<GeoJSONSource>('block-labels')
    const lots = map.getSource<GeoJSONSource>('lots')
    if (!blocks || !labels || !lots) return

    // Feature ids are reused between sections: clear old hover / selection / reveal states first.
    for (const source of ['blocks', 'block-labels', 'lots', 'lot-points']) map.removeFeatureState({ source })
    hoverRef.current = null
    blocks.setData({
      type: 'FeatureCollection',
      features: blockSummaries.map(
        (block): Feature<Polygon> => ({
          type: 'Feature',
          id: block.featureId,
          geometry: simplePolygon(block.footprintCoords),
          properties: { code: block.blockCode, ...lotFeatureProps(block.representativeLot, mode) },
        }),
      ),
    })
    labels.setData({
      type: 'FeatureCollection',
      features: blockSummaries.map(
        (block): Feature<Point> => ({
          type: 'Feature',
          id: block.featureId,
          geometry: { type: 'Point', coordinates: simpleToLngLat(block.center) },
          properties: { code: block.blockCode, count: `${block.availableCount}/${block.totalCount}` },
        }),
      ),
    })
    lots.setData({
      type: 'FeatureCollection',
      features: lotPlacements.map(
        ({ lot, featureId }): Feature<Polygon> => ({
          type: 'Feature',
          id: featureId,
          geometry: simplePolygon(lot.polygonCoords),
          properties: { block: lot.blockCode, ...lotFeatureProps(lot, mode) },
        }),
      ),
    })
  }, [mapInstance, blockSummaries, lotPlacements, mode])

  // Plot letters and tree dots (letters only on the plots that are in play).
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const points = map.getSource<GeoJSONSource>('lot-points')
    if (!points) return
    points.setData({
      type: 'FeatureCollection',
      features: lotPlacements.map(
        ({ lot, featureId, center }): Feature<Point> => ({
          type: 'Feature',
          id: featureId,
          geometry: { type: 'Point', coordinates: simpleToLngLat(center) },
          properties: {
            slot: lot.slotLetter,
            hasTree: lot.hasTree,
            labelled: matchingIds.has(lot.id) && (!focusedBlockCode || lot.blockCode === focusedBlockCode),
          },
        }),
      ),
    })
  }, [mapInstance, lotPlacements, matchingIds, focusedBlockCode])

  // Which level is drawn, with a staggered reveal whenever a level appears.
  const levelKey = !activeSectionId ? 'overview' : isPlotLevel ? `plots:${activeSectionId}` : `blocks:${activeSectionId}`
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const showBlocks = levelKey.startsWith('blocks')
    const showLots = levelKey.startsWith('plots')
    const setVisible = (prefix: string, visible: boolean) => {
      for (const layer of map.getStyle().layers) {
        if (layer.id.startsWith(prefix)) map.setLayoutProperty(layer.id, 'visibility', visible ? 'visible' : 'none')
      }
    }
    setVisible('blocks-', showBlocks)
    setVisible('block-labels', showBlocks)
    setVisible('lots-', showLots)
    setVisible('lot-', showLots)

    const { blockSummaries: blocks, lotPlacements: lots } = lookupRef.current
    if (showBlocks && blocks.length > 0) {
      const reveal = revealFeatures(map, 'blocks', blocks.map((b) => [b.featureId]), { duration: 360, gap: 12 })
      const revealLabels = revealFeatures(map, 'block-labels', blocks.map((b) => [b.featureId]), {
        duration: 360,
        gap: 12,
      })
      return () => {
        reveal.cancel()
        revealLabels.cancel()
      }
    }
    if (showLots && lots.length > 0) {
      const byBlock = new Map<string, number[]>()
      for (const { lot, featureId } of lots) {
        const ids = byBlock.get(lot.blockCode) ?? []
        ids.push(featureId)
        byBlock.set(lot.blockCode, ids)
      }
      // The focused block appears first, then the rest of the lawn.
      const focus = focusedBlockCodeRef.current
      const groups = [...byBlock.entries()]
        .sort(([a], [b]) => (a === focus ? -1 : b === focus ? 1 : 0))
        .map(([, ids]) => ids)
      const reveal = revealFeatures(map, 'lots', groups, { duration: 300, gap: 10, from: 0.15 })
      return () => reveal.cancel()
    }
  }, [mapInstance, levelKey, blockSummaries, lotPlacements])

  // Block and plot styling: filters, focus, selection.
  useEffect(() => {
    const map = mapInstance
    if (!map || !activeSectionId) return
    for (const block of blockSummaries) {
      map.setFeatureState(
        { source: 'blocks', id: block.featureId },
        { dimmed: !block.lots.some((lot) => matchingIds.has(lot.id)) },
      )
    }
    for (const { lot, featureId } of lotPlacements) {
      const isSelected = lot.id === selectedLotId || lot.id === highlightedLotId
      const st = {
        dimmed: !matchingIds.has(lot.id) && !isSelected,
        neighbor: Boolean(focusedBlockCode) && lot.blockCode !== focusedBlockCode && !isSelected,
        selected: isSelected,
      }
      map.setFeatureState({ source: 'lots', id: featureId }, st)
      map.setFeatureState({ source: 'lot-points', id: featureId }, st)
    }
  }, [mapInstance, activeSectionId, blockSummaries, lotPlacements, matchingIds, selectedLotId, highlightedLotId, focusedBlockCode])

  // Breathing outline on the selected / searched-for plot.
  const pulseLotId = highlightedLotId && dismissedHighlightId !== highlightedLotId ? highlightedLotId : selectedLotId
  useEffect(() => {
    const map = mapInstance
    if (!map) return
    const source = map.getSource<GeoJSONSource>('pulse')
    if (!source) return
    const placement = pulseLotId ? lotById.get(pulseLotId) : undefined
    if (!placement || !isPlotLevel) {
      source.setData({ type: 'FeatureCollection', features: [] })
      return
    }
    source.setData({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: simplePolygon(placement.lot.polygonCoords), properties: {} }],
    })
    const pulse = pulseLine(map, 'pulse-line')
    return () => pulse.cancel()
  }, [mapInstance, pulseLotId, lotById, isPlotLevel])

  // Camera when entering / leaving a section (the locator deep-link handles its own flight).
  useEffect(() => {
    const map = mapInstance
    if (!map) return

    if (!activeSectionId) {
      if (lastFlownSectionRef.current !== null) {
        lastFlownSectionRef.current = null
        lastFlownBlockRef.current = null
        flyTo(overviewCamera(map), 800)
      }
      return
    }

    if (highlightedLotId) return

    if (controlledFocusedBlockCode && blockByCode.has(controlledFocusedBlockCode)) {
      const key = `${activeSectionId}:${controlledFocusedBlockCode}`
      if (lastFlownBlockRef.current !== key) {
        lastFlownBlockRef.current = key
        lastFlownSectionRef.current = activeSectionId
        const block = blockByCode.get(controlledFocusedBlockCode)!
        flyTo(
          fitCamera(map, block.points, {
            bearing: activeBearing,
            padding: BLOCK_PADDING,
            maxZoom: sectionFitZoom + BLOCK_ZOOM_GAIN,
          }),
          850,
        )
      }
      return
    }

    if (activeSectionPoints && lastFlownSectionRef.current !== activeSectionId) {
      lastFlownSectionRef.current = activeSectionId
      lastFlownBlockRef.current = null
      flyTo(fitCamera(map, activeSectionPoints, { bearing: activeBearing, padding: SECTION_PADDING }), 1000)
    }
  }, [
    activeSectionId,
    activeSectionPoints,
    activeBearing,
    highlightedLotId,
    controlledFocusedBlockCode,
    blockByCode,
    sectionFitZoom,
    mapInstance,
  ])

  // Locator deep-link: glide straight to the target plot's block.
  useEffect(() => {
    const map = mapInstance
    if (!map || !highlightedLotId || !highlightedLot) {
      if (!highlightedLotId) lastFlownHighlightRef.current = null
      return
    }
    if (lastFlownHighlightRef.current === highlightedLotId) return
    lastFlownHighlightRef.current = highlightedLotId
    lastFlownSectionRef.current = highlightedLot.sectionId
    const block = blockByCode.get(highlightedLot.blockCode)
    const points = block?.points ?? highlightedLot.polygonCoords.map(simpleToLngLat)
    flyTo(
      fitCamera(map, points, { bearing: activeBearing, padding: BLOCK_PADDING, maxZoom: sectionFitZoom + BLOCK_ZOOM_GAIN }),
      1100,
    )
  }, [highlightedLotId, highlightedLot, blockByCode, activeBearing, sectionFitZoom, mapInstance])

  function handleBackToOverview() {
    setHoveredBlock(null)
    setHoveredLot(null)
    setFocusedState({ sectionId: null, blockCode: null })
    setSelectedState({ sectionId: null, lotId: null })
    onFocusBlockRef.current?.(null)
    onSelectSection(null)
  }

  function handleBackToSection() {
    setHoveredLot(null)
    setHoveredBlock(null)
    setFocusedState({ sectionId: activeSectionId, blockCode: null })
    setSelectedState({ sectionId: activeSectionId, lotId: null })
    onFocusBlockRef.current?.(null)
    if (highlightedLotId) {
      setDismissedHighlightId(highlightedLotId)
    }
    const map = mapRef.current
    if (map && activeSectionPoints) {
      flyTo(fitCamera(map, activeSectionPoints, { bearing: activeBearing, padding: SECTION_PADDING }), 700)
    }
  }

  function handleCloseDrawer() {
    setSelectedState({ sectionId: activeSectionId, lotId: null })
    if (highlightedLotId) {
      setDismissedHighlightId(highlightedLotId)
    }
  }

  function handleZoomIn() {
    mapRef.current?.zoomIn({ duration: prefersReducedMotion() ? 0 : 300 })
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut({ duration: prefersReducedMotion() ? 0 : 300 })
  }

  function handleResetNorth() {
    mapRef.current?.resetNorth({ duration: prefersReducedMotion() ? 0 : 400 })
  }

  function handleResetView() {
    if (activeSectionId) {
      handleBackToSection()
    } else if (mapRef.current) {
      flyTo(overviewCamera(mapRef.current), 700)
    }
  }

  function handleResetFilters() {
    setFilters(DEFAULT_MAP_FILTERS)
  }

  const sectionAvailableCount = useMemo(
    () => projectedSectionLots.filter((l) => l.status === 'Available' && matchingIds.has(l.id)).length,
    [projectedSectionLots, matchingIds],
  )
  const focusedBlock = focusedBlockCode ? blockByCode.get(focusedBlockCode) ?? null : null
  const headerAvailableCount = focusedBlock ? focusedBlock.availableCount : sectionAvailableCount

  const isLoading = sectionsQuery.isLoading || lotsQuery.isLoading
  const isError = sectionsQuery.isError || lotsQuery.isError
  const showEmptyFilteredBanner =
    Boolean(activeSectionId) && !isLoading && projectedSectionLots.length > 0 && matchingIds.size === 0

  return (
    <>
      <div className={fullBleed ? 'relative flex h-full w-full flex-col' : 'space-y-2'}>
        {activeSectionId && !fullBleed && (
          <SectionalHeaderBar
            section={activeSection}
            availableLots={headerAvailableCount}
            focusedBlockCode={focusedBlockCode}
            onBackToOverview={handleBackToOverview}
            onBackToSection={handleBackToSection}
            headerBadge={headerBadge}
            rightSlot={
              hideBuiltInFilterBar ? undefined : (
                <MapFilterBar
                  filters={filters}
                  mode={mode}
                  totalCount={projectedSectionLots.length}
                  matchedCount={matchingIds.size}
                  onChange={setFilters}
                  onReset={handleResetFilters}
                />
              )
            }
          />
        )}

        <div
          className={
            fullBleed
              ? 'relative isolate h-full w-full overflow-hidden'
              : 'relative isolate w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border overflow-hidden shadow-xs'
          }
          style={{
            borderColor: fullBleed ? undefined : 'var(--color-border-subtle)',
            backgroundColor: '#F4F7F5',
          }}
        >
          <div
            ref={containerRef}
            className="h-full w-full"
            aria-label="Mt. Zion Memorial Park Rosales interactive map"
          />

          {/* Floating Sectional Breadcrumb in Full-Bleed Slide Mode */}
          {activeSectionId && fullBleed && (
            <div
              className={`pointer-events-auto absolute top-3 z-[410] right-3 ${
                panelLeftInset ? 'left-3 lg:left-[444px] lg:right-14' : 'left-3'
              }`}
            >
              <SectionalHeaderBar
                section={activeSection}
                availableLots={headerAvailableCount}
                focusedBlockCode={focusedBlockCode}
                onBackToOverview={handleBackToOverview}
                onBackToSection={handleBackToSection}
                headerBadge={headerBadge}
                rightSlot={
                  hideBuiltInFilterBar ? undefined : (
                    <MapFilterBar
                      filters={filters}
                      mode={mode}
                      totalCount={projectedSectionLots.length}
                      matchedCount={matchingIds.size}
                      onChange={setFilters}
                      onReset={handleResetFilters}
                    />
                  )
                }
              />
            </div>
          )}

          {/* Level 1 Instruction Banner & Coming Soon Toast */}
          {(!activeSectionId || comingSoonNotice || showEmptyFilteredBanner) && (
            <div
              className={`pointer-events-none absolute top-3 z-[400] flex flex-wrap items-start justify-between gap-2 right-3 ${
                panelLeftInset ? 'left-3 lg:left-[444px] lg:right-14' : 'left-3'
              }`}
            >
              {!activeSectionId && (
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
                    {' · '}Select any lawn to zoom directly into its blocks and plots.
                  </p>
                </div>
              )}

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
          )}

          {/* Single Controlled Hover Status Pill (Level 2 Block or Level 3 Plot) */}
          {activeSectionId && !isPlotLevel && hoveredBlock && (
            <div
              role="status"
              aria-live="polite"
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-[410] flex items-center gap-2 rounded-full border px-3.5 py-1.5 shadow-md backdrop-blur-sm whitespace-nowrap ${
                fullBleed ? 'bottom-3 sm:bottom-14' : 'bottom-3'
              }`}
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
                Block {hoveredBlock.blockCode}
              </span>
              <span className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                · {hoveredBlock.representativeLot.tier}
              </span>
              <span
                className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: hoveredBlock.availableCount > 0 ? '#E8F4EE' : '#F1F5F9',
                  borderColor: hoveredBlock.availableCount > 0 ? '#B8DEC9' : '#CBD5E1',
                  color:
                    hoveredBlock.availableCount > 0
                      ? 'var(--color-status-available)'
                      : 'var(--color-ink-secondary)',
                }}
              >
                {hoveredBlock.availableCount}/{hoveredBlock.totalCount} Available
              </span>
              <span className="text-[10px] font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                · Click to open plots
              </span>
            </div>
          )}

          {activeSectionId && isPlotLevel && hoveredLot && (
            <div
              role="status"
              aria-live="polite"
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-[410] flex items-center gap-2 rounded-full border px-3.5 py-1.5 shadow-md backdrop-blur-sm whitespace-nowrap ${
                fullBleed ? 'bottom-3 sm:bottom-14' : 'bottom-3'
              }`}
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
              {hoveredLot.status === 'Not for Sale' ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: '#DCFCE7',
                    borderColor: '#166534',
                    color: '#14532D',
                  }}
                >
                  <Trees className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Protected Tree</span>
                </span>
              ) : hoveredLot.hasTree ? (
                <Trees
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: '#14532D' }}
                  aria-label="Protected Tree"
                />
              ) : null}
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
                {isError
                  ? 'Unable to load park inventory.'
                  : 'Loading Mt. Zion Rosales park map…'}
              </div>
            </div>
          )}

          {/* Bottom-Left Legend */}
          {!activeSectionId ? (
            <div
              className={`pointer-events-auto absolute bottom-3 z-[400] rounded-xl border px-2.5 py-2 shadow-sm backdrop-blur-sm space-y-1 ${
                panelLeftInset ? 'left-3 lg:left-[444px]' : 'left-3'
              }`}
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
          ) : (
            <div
              className={`pointer-events-none absolute bottom-3 z-[400] max-w-[230px] ${
                panelLeftInset ? 'left-3 lg:left-[444px]' : 'left-3'
              }`}
            >
              <MapLegend mode={mode} />
            </div>
          )}

          {/* Accessible Zoom & Reset Controls (44x44px min touch targets) */}
          <div
            className="absolute bottom-3 right-3 z-[400] flex flex-col gap-1.5"
            role="group"
            aria-label="Map zoom and view controls"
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
              onClick={handleResetNorth}
              aria-label="Point the map north"
              title="Point the map north"
              className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              <Compass
                className="h-5 w-5"
                aria-hidden="true"
                style={{ transform: `rotate(${-bearing - 45}deg)`, transition: 'transform 120ms linear' }}
              />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset map view"
              title="Reset map view"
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
      </div>

      {/* Lot Inspector Drawer (rendered outside isolated map via portal) */}
      <LotInspectorDrawer
        lot={selectedLot}
        mode={mode}
        onClose={handleCloseDrawer}
        footerSlot={
          selectedLot && renderInspectorFooter ? renderInspectorFooter(selectedLot) : undefined
        }
      />
    </>
  )
}
