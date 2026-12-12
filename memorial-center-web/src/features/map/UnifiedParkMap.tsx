import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, RotateCcw, Trees, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { StatusBadge } from '../../components/StatusBadge'
import { SITE_PLAN_BASE_URI, SITE_PLAN_LABELS_URI } from '../../data/parkSitePlanArt'
import { OVERVIEW_BOUNDS, svgToLeaflet } from '../../data/sections'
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
import { createParkNetworkLayer, createSitePlanPanes, SITE_PLAN_PANES } from './parkNetworkLayer'
import { SectionalHeaderBar } from './SectionalHeaderBar'

interface UnifiedParkMapProps {
  mode: MapMode
  activeSectionId: string | null
  highlightedLotId?: string | null
  headerBadge?: string
  onSelectSection: (sectionId: string | null) => void
  renderInspectorFooter?: (lot: Lot) => ReactNode
}

interface BlockSummary {
  blockCode: string
  lots: Lot[]
  totalCount: number
  availableCount: number
  bounds: L.LatLngBounds
  center: CoordinatePair
  footprintCoords: CoordinatePair[]
  representativeLot: Lot
}

const EMPTY_SECTIONS: ParkSection[] = []
const EMPTY_LOTS: Lot[] = []

/** Park footprint on the 1000x800 site-plan sheet; the default view frames this. */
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

export function UnifiedParkMap({
  mode,
  activeSectionId,
  highlightedLotId = null,
  headerBadge,
  onSelectSection,
  renderInspectorFooter,
}: UnifiedParkMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const landmarksLayerRef = useRef<L.LayerGroup | null>(null)
  const sectionsLayerRef = useRef<L.LayerGroup | null>(null)
  const blocksLayerRef = useRef<L.LayerGroup | null>(null)
  const blockLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const lotsLayerRef = useRef<L.LayerGroup | null>(null)
  const treeMarkersLayerRef = useRef<L.LayerGroup | null>(null)
  const slotLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const blockPolygonsByCodeRef = useRef<Map<string, L.Polygon>>(new Map())
  const polygonsByIdRef = useRef<Map<string, L.Polygon>>(new Map())
  const treeMarkersByIdRef = useRef<Map<string, L.CircleMarker>>(new Map())
  const noticeRef = useRef<HTMLDivElement | null>(null)
  const onSelectSectionRef = useRef(onSelectSection)
  const modeRef = useRef(mode)
  const activeSectionIdRef = useRef(activeSectionId)
  const lastFlownSectionRef = useRef<string | null>(null)
  const lastFlownHighlightRef = useRef<string | null>(null)

  const [mapInstance, setMapInstance] = useState<L.Map | null>(null)
  const [zoomLevel, setZoomLevel] = useState(0)
  const [viewportTick, setViewportTick] = useState(0)
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const [focusedState, setFocusedState] = useState<{
    sectionId: string | null
    blockCode: string | null
  }>({ sectionId: null, blockCode: null })
  const [selectedState, setSelectedState] = useState<{
    sectionId: string | null
    lotId: string | null
  }>({ sectionId: null, lotId: null })
  const [dismissedHighlightId, setDismissedHighlightId] = useState<string | null>(null)
  const [hoveredLot, setHoveredLot] = useState<Lot | null>(null)
  const [hoveredBlock, setHoveredBlock] = useState<BlockSummary | null>(null)
  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null)

  useEffect(() => {
    onSelectSectionRef.current = onSelectSection
  }, [onSelectSection])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    activeSectionIdRef.current = activeSectionId
  }, [activeSectionId])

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

  const availableCountBySection = useMemo(() => {
    const counts = new Map<string, number>()
    for (const lot of allLots) {
      if (lot.status === 'Available') {
        counts.set(lot.sectionId, (counts.get(lot.sectionId) ?? 0) + 1)
      }
    }
    return counts
  }, [allLots])

  // Project only the active section's lots into overview CRS.Simple coordinates.
  const projectedSectionLots = useMemo(() => {
    if (!activeSection) return EMPTY_LOTS
    const sectionLots = allLots.filter((l) => l.sectionId === activeSection.id)
    return projectSectionLotsToOverview(activeSection, sectionLots)
  }, [activeSection, allLots])

  const matchingIds = useMemo(
    () => filterLots(projectedSectionLots, filters, mode),
    [projectedSectionLots, filters, mode],
  )

  const { lotCenters, blockSummaries, blockByCode } = useMemo(() => {
    const centers: Array<{
      lot: Lot
      center: CoordinatePair
      treeCorner: CoordinatePair
    }> = []
    const grouped = new Map<string, { lots: Lot[]; allPoints: CoordinatePair[] }>()

    for (const lot of projectedSectionLots) {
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
      centers.push({
        lot,
        center: [(minY + maxY) / 2, (minX + maxX) / 2],
        treeCorner: [minY + (maxY - minY) * 0.76, minX + (maxX - minX) * 0.76],
      })

      let entry = grouped.get(lot.blockCode)
      if (!entry) {
        entry = { lots: [], allPoints: [] }
        grouped.set(lot.blockCode, entry)
      }
      entry.lots.push(lot)
      for (const pt of lot.polygonCoords) {
        entry.allPoints.push(pt)
      }
    }

    const summaries: BlockSummary[] = []
    const byCode = new Map<string, BlockSummary>()

    for (const [blockCode, { lots: blockLots, allPoints }] of grouped) {
      const bounds = L.latLngBounds(allPoints)
      const c = bounds.getCenter()
      const availableInBlock = blockLots.filter((l) => l.status === 'Available')
      const dominantTier = getDominantTier(blockLots)
      const firstAvailable = availableInBlock[0] ?? blockLots[0]
      const representativeLot: Lot = {
        ...firstAvailable,
        tier: dominantTier,
        status: availableInBlock.length > 0 ? 'Available' : firstAvailable.status,
      }

      const summary: BlockSummary = {
        blockCode,
        lots: blockLots,
        totalCount: blockLots.length,
        availableCount: availableInBlock.length,
        bounds,
        center: [c.lat, c.lng],
        footprintCoords: computeConvexHull(allPoints),
        representativeLot,
      }
      summaries.push(summary)
      byCode.set(blockCode, summary)
    }

    return { lotCenters: centers, blockSummaries: summaries, blockByCode: byCode }
  }, [projectedSectionLots])

  const highlightedLot = useMemo(() => {
    if (!highlightedLotId) return null
    return projectedSectionLots.find((l) => l.id === highlightedLotId) ?? null
  }, [highlightedLotId, projectedSectionLots])

  const focusedBlockCode =
    focusedState.sectionId === activeSectionId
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

  const activeSectionBounds = useMemo(() => {
    if (!activeSection || activeSection.overviewPolygonCoords.length < 3) return null
    return L.latLngBounds(activeSection.overviewPolygonCoords)
  }, [activeSection])

  const sectionFitZoom = useMemo(() => {
    if (!mapInstance || !activeSectionBounds) return 2.25
    return Math.min(3.5, mapInstance.getBoundsZoom(activeSectionBounds, false, L.point(72, 72)))
  }, [mapInstance, activeSectionBounds])

  const plotZoomThreshold = useMemo(
    () => Math.min(4.25, sectionFitZoom + 1.15),
    [sectionFitZoom],
  )

  const isPlotLevel =
    Boolean(activeSectionId) && (Boolean(focusedBlockCode) || zoomLevel >= plotZoomThreshold)

  const isPlotLevelRef = useRef(isPlotLevel)
  useEffect(() => {
    isPlotLevelRef.current = isPlotLevel
  }, [isPlotLevel])

  const focusedBlockCodeRef = useRef(focusedBlockCode)
  useEffect(() => {
    focusedBlockCodeRef.current = focusedBlockCode
  }, [focusedBlockCode])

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

  // Initialize ONE persistent Leaflet CRS.Simple map for all 3 zoom levels
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      crs: L.CRS.Simple,
      preferCanvas: true,
      zoomControl: false,
      attributionControl: false,
      minZoom: -1.5,
      maxZoom: 6,
      zoomSnap: 0.25,
      maxBounds: [
        [-80, -100],
        [880, 1100],
      ],
      maxBoundsViscosity: 0.85,
    })

    createSitePlanPanes(map)
    L.imageOverlay(SITE_PLAN_BASE_URI, OVERVIEW_BOUNDS, { pane: SITE_PLAN_PANES.base }).addTo(map)
    createParkNetworkLayer().addTo(map)
    L.imageOverlay(SITE_PLAN_LABELS_URI, OVERVIEW_BOUNDS, { pane: SITE_PLAN_PANES.labels }).addTo(map)

    const landmarksLayer = L.layerGroup().addTo(map)
    const sectionsLayer = L.layerGroup().addTo(map)
    const blocksLayer = L.layerGroup().addTo(map)
    const blockLabelsLayer = L.layerGroup().addTo(map)
    const lotsLayer = L.layerGroup().addTo(map)
    const treeMarkersLayer = L.layerGroup().addTo(map)
    const slotLabelsLayer = L.layerGroup().addTo(map)

    const blockPolygonsMap = blockPolygonsByCodeRef.current
    const polygonsMap = polygonsByIdRef.current
    const treeMarkersMap = treeMarkersByIdRef.current

    map.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })
    setZoomLevel(map.getZoom())

    const syncLabelDensity = () => {
      const zoom = map.getZoom()
      container.dataset.density = zoom < -1.1 ? 'minimal' : zoom < -0.6 ? 'names' : 'full'
    }
    syncLabelDensity()

    function handleZoomEnd() {
      syncLabelDensity()
      setZoomLevel(map.getZoom())
      setViewportTick((t) => t + 1)
    }

    function handleMoveEnd() {
      if (isPlotLevelRef.current) {
        setViewportTick((t) => t + 1)
      }
    }

    function handleMapMouseOut() {
      setHoveredLot(null)
      setHoveredBlock(null)
    }

    map.on('zoomend', handleZoomEnd)
    map.on('moveend', handleMoveEnd)
    map.on('mouseout', handleMapMouseOut)

    mapRef.current = map
    landmarksLayerRef.current = landmarksLayer
    sectionsLayerRef.current = sectionsLayer
    blocksLayerRef.current = blocksLayer
    blockLabelsLayerRef.current = blockLabelsLayer
    lotsLayerRef.current = lotsLayer
    treeMarkersLayerRef.current = treeMarkersLayer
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
      blockPolygonsMap.clear()
      polygonsMap.clear()
      treeMarkersMap.clear()
      landmarksLayerRef.current = null
      sectionsLayerRef.current = null
      blocksLayerRef.current = null
      blockLabelsLayerRef.current = null
      lotsLayerRef.current = null
      treeMarkersLayerRef.current = null
      slotLabelsLayerRef.current = null
      mapRef.current = null
      setMapInstance(null)
      map.remove()
    }
  }, [])

  // Hide overview landmark pills while inspecting Level 3 plots so they never obscure lots
  useEffect(() => {
    const landmarksLayer = landmarksLayerRef.current
    if (!landmarksLayer) return

    landmarksLayer.clearLayers()
    if (isPlotLevel) return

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
  }, [isPlotLevel, mapInstance])

  // Camera fly-to synchronization when entering/leaving a section (skip if highlightedLotId handles fly)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!activeSectionId) {
      if (lastFlownSectionRef.current !== null) {
        lastFlownSectionRef.current = null
        map.flyToBounds(OVERVIEW_FIT_BOUNDS, {
          padding: [16, 16],
          duration: prefersReducedMotion() ? 0 : 0.5,
        })
      }
      return
    }

    if (highlightedLotId) return

    if (activeSectionBounds && lastFlownSectionRef.current !== activeSectionId) {
      lastFlownSectionRef.current = activeSectionId
      map.flyToBounds(activeSectionBounds, {
        padding: [36, 36],
        maxZoom: 3.5,
        duration: prefersReducedMotion() ? 0 : 0.6,
      })
    }
  }, [activeSectionId, activeSectionBounds, highlightedLotId, mapInstance])

  // Locator deep-linking: jump directly to target lot's Level 3 block on the overview canvas
  useEffect(() => {
    const map = mapRef.current
    if (!map || !highlightedLotId || !highlightedLot) {
      if (!highlightedLotId) {
        lastFlownHighlightRef.current = null
      }
      return
    }

    if (lastFlownHighlightRef.current !== highlightedLotId) {
      lastFlownHighlightRef.current = highlightedLotId
      lastFlownSectionRef.current = highlightedLot.sectionId

      const blockSummary = blockByCode.get(highlightedLot.blockCode)
      const flyBounds = blockSummary?.bounds ?? L.latLngBounds(highlightedLot.polygonCoords)
      map.flyToBounds(flyBounds, {
        padding: [70, 70],
        maxZoom: 5.5,
        duration: prefersReducedMotion() ? 0 : 0.65,
      })
    }

    const pulsePolygon = L.polygon(highlightedLot.polygonCoords, {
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
  }, [highlightedLotId, highlightedLot, blockByCode, mapInstance])

  // Render Level 1 section polygons (or subtle neighboring context polygons in Levels 2 & 3)
  useEffect(() => {
    const layer = sectionsLayerRef.current
    if (!layer) return

    layer.clearLayers()

    for (const section of sections) {
      const isFocusedSection = section.id === activeSectionId

      if (activeSectionId && isFocusedSection) {
        // Subtle perimeter frame for the active lawn; lots/blocks sit directly inside
        L.polygon(section.overviewPolygonCoords, {
          interactive: false,
          color: '#2E5E4E',
          fill: false,
          weight: 2.2,
          opacity: 0.85,
        }).addTo(layer)
        continue
      }

      const availableCount = availableCountBySection.get(section.id) ?? 0
      const baseStyle: L.PathOptions = activeSectionId
        ? {
            color: section.isDigitized ? '#527366' : '#94A3B8',
            fillColor: section.isDigitized ? '#2E7D5B' : '#64748B',
            dashArray: section.isDigitized ? undefined : '4, 4',
            weight: 1.2,
            opacity: 0.45,
            fillOpacity: 0.08,
          }
        : section.isDigitized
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
            weight: activeSectionId ? 2.4 : 3.5,
            fillOpacity: activeSectionId ? 0.22 : 0.42,
          })
        } else {
          polygon.setStyle({
            color: '#2E5E4E',
            fillOpacity: 0.18,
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
        setHoveredBlock(null)
        setHoveredLot(null)
        setFocusedState({ sectionId: section.id, blockCode: null })
        setSelectedState({ sectionId: section.id, lotId: null })
        setFilters(DEFAULT_MAP_FILTERS)
        onSelectSectionRef.current(section.id)
      })

      polygon.bindTooltip(
        section.isDigitized
          ? `<strong>${section.name}</strong> · ${availableCount} Available (${section.pageRef})`
          : `<strong>${section.name}</strong> · Coming Soon (${section.pageRef})`,
        { direction: 'top', sticky: true },
      )

      polygon.addTo(layer)

      // Show section label pills only in Level 1 Overview
      if (!activeSectionId) {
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
    }
  }, [sections, availableCountBySection, activeSectionId, mapInstance])

  // Build Level 2 unified block polygons OR Level 3 individual projected plot polygons
  useEffect(() => {
    const blocksLayer = blocksLayerRef.current
    const blockLabelsLayer = blockLabelsLayerRef.current
    const lotsLayer = lotsLayerRef.current
    const treeMarkersLayer = treeMarkersLayerRef.current
    const slotLabelsLayer = slotLabelsLayerRef.current
    if (!blocksLayer || !blockLabelsLayer || !lotsLayer || !treeMarkersLayer || !slotLabelsLayer) {
      return
    }

    blocksLayer.clearLayers()
    blockLabelsLayer.clearLayers()
    lotsLayer.clearLayers()
    treeMarkersLayer.clearLayers()
    slotLabelsLayer.clearLayers()
    blockPolygonsByCodeRef.current.clear()
    polygonsByIdRef.current.clear()
    treeMarkersByIdRef.current.clear()

    if (!activeSectionId) return

    if (!isPlotLevel) {
      for (const block of blockSummaries) {
        const polygon = L.polygon(
          block.footprintCoords,
          getLotPolygonStyle(block.representativeLot, modeRef.current, {
            isDimmed: false,
            isSelected: false,
            isHighlighted: false,
          }),
        )

        polygon.on('mouseover', () => {
          setHoveredBlock(block)
        })

        polygon.on('mouseout', () => {
          setHoveredBlock((current) =>
            current?.blockCode === block.blockCode ? null : current,
          )
        })

        polygon.on('click', () => {
          const currentSec = activeSectionIdRef.current
          setHoveredBlock(null)
          setHoveredLot(null)
          setSelectedState({ sectionId: currentSec, lotId: null })
          setFocusedState({ sectionId: currentSec, blockCode: block.blockCode })
          mapRef.current?.flyToBounds(block.bounds, {
            padding: [70, 70],
            maxZoom: 5.5,
            duration: prefersReducedMotion() ? 0 : 0.45,
          })
        })

        polygon.addTo(blocksLayer)
        blockPolygonsByCodeRef.current.set(block.blockCode, polygon)

        L.marker(block.center, {
          interactive: false,
          icon: L.divIcon({
            className: 'mhz-div-icon',
            iconSize: [0, 0],
            iconAnchor: [0, 0],
            html: `<div style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;transform:translate(-50%,-50%);padding:1px 3.5px;border-radius:3.5px;background:rgba(255,255,255,0.92);border:1px solid rgba(46,94,78,0.28);box-shadow:0 1px 2px rgba(0,0,0,0.08);pointer-events:none;user-select:none;white-space:nowrap;">
              <span style="color:#1A1D20;font-family:var(--font-mono);font-size:8px;font-weight:700;line-height:1.1;">${block.blockCode}</span>
              <span style="color:${block.availableCount > 0 ? '#2E7D5B' : '#64748B'};font-family:var(--font-mono);font-size:7px;font-weight:600;line-height:1.05;">${block.availableCount}/${block.totalCount}</span>
            </div>`,
          }),
        }).addTo(blockLabelsLayer)
      }
      return
    }

    // Level 3: Individual projected plot polygons + Canvas tree cues
    for (const { lot, treeCorner } of lotCenters) {
      const polygon = L.polygon(
        lot.polygonCoords,
        getLotPolygonStyle(lot, modeRef.current, {
          isDimmed: false,
          isSelected: false,
          isHighlighted: false,
        }),
      )

      polygon.on('mouseover', () => {
        setHoveredLot(lot)
      })

      polygon.on('mouseout', () => {
        setHoveredLot((current) => (current?.id === lot.id ? null : current))
      })

      polygon.on('click', () => {
        const currentSec = activeSectionIdRef.current
        if (focusedBlockCodeRef.current && lot.blockCode !== focusedBlockCodeRef.current) {
          setFocusedState({ sectionId: currentSec, blockCode: lot.blockCode })
        }
        setSelectedState({ sectionId: currentSec, lotId: lot.id })
      })

      polygon.addTo(lotsLayer)
      polygonsByIdRef.current.set(lot.id, polygon)

      if (lot.hasTree) {
        const treeMarker = L.circleMarker(treeCorner, {
          radius: 2,
          fillColor: '#1B4332',
          color: '#FFFFFF',
          weight: 0.75,
          fillOpacity: 0.92,
          opacity: 0.95,
          interactive: false,
        }).addTo(treeMarkersLayer)
        treeMarkersByIdRef.current.set(lot.id, treeMarker)
      }
    }
  }, [activeSectionId, isPlotLevel, blockSummaries, lotCenters, mapInstance])

  // Restyle Level 2 block polygons or Level 3 plot polygons in-place
  useEffect(() => {
    if (!activeSectionId) return

    if (!isPlotLevel) {
      const blockPolygons = blockPolygonsByCodeRef.current
      if (blockPolygons.size === 0) return

      for (const block of blockSummaries) {
        const polygon = blockPolygons.get(block.blockCode)
        if (!polygon) continue

        const hasMatch = block.lots.some((lot) => matchingIds.has(lot.id))
        const isHovered = hoveredBlock?.blockCode === block.blockCode

        polygon.setStyle(
          getLotPolygonStyle(block.representativeLot, mode, {
            isDimmed: !hasMatch,
            isSelected: isHovered,
            isHighlighted: false,
          }),
        )
      }
      return
    }

    const polygonsMap = polygonsByIdRef.current
    const treeMarkersMap = treeMarkersByIdRef.current
    if (polygonsMap.size === 0) return

    for (const lot of projectedSectionLots) {
      const polygon = polygonsMap.get(lot.id)
      if (!polygon) continue

      const isFilterMatch = matchingIds.has(lot.id)
      const isSelected = lot.id === selectedLotId
      const isHighlighted = lot.id === highlightedLotId
      const isNeighborDimmed =
        Boolean(focusedBlockCode) &&
        lot.blockCode !== focusedBlockCode &&
        !isSelected &&
        !isHighlighted

      const baseStyle = getLotPolygonStyle(lot, mode, {
        isDimmed: !isFilterMatch,
        isSelected,
        isHighlighted,
      })

      if (isFilterMatch && isNeighborDimmed) {
        polygon.setStyle({
          ...baseStyle,
          weight: 1,
          opacity: 0.42,
          fillOpacity: 0.14,
        })
      } else {
        polygon.setStyle(baseStyle)
      }

      const treeMarker = treeMarkersMap.get(lot.id)
      if (treeMarker) {
        const dimmedTree = !isFilterMatch || isNeighborDimmed
        treeMarker.setStyle({
          fillOpacity: dimmedTree ? 0.16 : 0.92,
          opacity: dimmedTree ? 0.2 : 0.95,
        })
      }
    }
  }, [
    activeSectionId,
    isPlotLevel,
    projectedSectionLots,
    blockSummaries,
    matchingIds,
    selectedLotId,
    highlightedLotId,
    focusedBlockCode,
    hoveredBlock,
    mode,
    mapInstance,
  ])

  // Render centered single-letter plot labels (A-T / A-L / A-R) inside visible Level 3 plots
  useEffect(() => {
    const slotLabelsLayer = slotLabelsLayerRef.current
    const map = mapRef.current
    if (!slotLabelsLayer || !map) return

    slotLabelsLayer.clearLayers()
    if (!activeSectionId || !isPlotLevel) return

    const visibleBounds = map.getBounds()
    for (const { lot, center } of lotCenters) {
      if (!matchingIds.has(lot.id)) continue
      if (focusedBlockCode && lot.blockCode !== focusedBlockCode) continue
      if (!visibleBounds.contains(center)) continue

      L.marker(center, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
          html: `<span style="display:flex;align-items:center;justify-content:center;width:14px;height:14px;color:rgba(26,29,32,0.88);font-family:var(--font-mono);font-size:8.5px;font-weight:700;text-shadow:0 0 2px rgba(255,255,255,0.9);pointer-events:none;user-select:none;">${lot.slotLetter}</span>`,
        }),
      }).addTo(slotLabelsLayer)
    }
  }, [activeSectionId, isPlotLevel, lotCenters, matchingIds, focusedBlockCode, zoomLevel, viewportTick])

  function handleBackToOverview() {
    setHoveredBlock(null)
    setHoveredLot(null)
    setFocusedState({ sectionId: null, blockCode: null })
    setSelectedState({ sectionId: null, lotId: null })
    setFilters(DEFAULT_MAP_FILTERS)
    onSelectSection(null)
  }

  function handleBackToSection() {
    setHoveredLot(null)
    setHoveredBlock(null)
    setFocusedState({ sectionId: activeSectionId, blockCode: null })
    setSelectedState({ sectionId: activeSectionId, lotId: null })
    if (highlightedLotId) {
      setDismissedHighlightId(highlightedLotId)
    }
    if (activeSectionBounds) {
      mapRef.current?.flyToBounds(activeSectionBounds, {
        padding: [36, 36],
        maxZoom: 3.5,
        duration: prefersReducedMotion() ? 0 : 0.45,
      })
    }
  }

  function handleCloseDrawer() {
    setSelectedState({ sectionId: activeSectionId, lotId: null })
    if (highlightedLotId) {
      setDismissedHighlightId(highlightedLotId)
    }
  }

  function handleZoomIn() {
    mapRef.current?.zoomIn(0.5)
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut(0.5)
  }

  function handleResetView() {
    if (activeSectionId) {
      handleBackToSection()
    } else {
      mapRef.current?.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })
    }
  }

  function handleResetFilters() {
    setFilters(DEFAULT_MAP_FILTERS)
  }

  const sectionAvailableCount = useMemo(
    () => projectedSectionLots.filter((l) => l.status === 'Available').length,
    [projectedSectionLots],
  )
  const focusedBlock = focusedBlockCode ? blockByCode.get(focusedBlockCode) ?? null : null
  const headerAvailableCount = focusedBlock ? focusedBlock.availableCount : sectionAvailableCount

  const isLoading = sectionsQuery.isLoading || lotsQuery.isLoading
  const isError = sectionsQuery.isError || lotsQuery.isError
  const showEmptyFilteredBanner =
    Boolean(activeSectionId) && !isLoading && projectedSectionLots.length > 0 && matchingIds.size === 0

  return (
    <>
      <div className="space-y-2">
        {activeSectionId && (
          <SectionalHeaderBar
            section={activeSection}
            availableLots={headerAvailableCount}
            focusedBlockCode={focusedBlockCode}
            onBackToOverview={handleBackToOverview}
            onBackToSection={handleBackToSection}
            headerBadge={headerBadge}
            rightSlot={
              <MapFilterBar
                filters={filters}
                mode={mode}
                totalCount={projectedSectionLots.length}
                matchedCount={matchingIds.size}
                onChange={setFilters}
                onReset={handleResetFilters}
              />
            }
          />
        )}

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
            aria-label="Mt. Zion Memorial Park Rosales interactive map"
          />

          {/* Level 1 Instruction Banner & Coming Soon Toast */}
          {(!activeSectionId || comingSoonNotice || showEmptyFilteredBanner) && (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-start justify-between gap-2">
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
                {isError
                  ? 'Unable to load park inventory.'
                  : 'Loading Mt. Zion Rosales park map…'}
              </div>
            </div>
          )}

          {/* Bottom-Left Legend */}
          {!activeSectionId ? (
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
          ) : (
            <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[230px]">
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
