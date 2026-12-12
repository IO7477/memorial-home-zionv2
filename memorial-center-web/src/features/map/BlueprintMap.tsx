import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, RotateCcw, Trees, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { StatusBadge } from '../../components/StatusBadge'
import { lotService } from '../../services/lotService'
import type { CoordinatePair, Lot, LotTier, ParkSection } from '../../types/schemas'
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

/**
 * Andrew's monotone chain convex hull on [y, x] points so each block's unified Level 2
 * polygon hugs its active lot grid tightly without protruding onto curved roads.
 */
function computeConvexHull(points: CoordinatePair[]): CoordinatePair[] {
  if (points.length <= 3) return points

  const sorted = [...points].sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0] - b[0]))
  const cross = (o: CoordinatePair, a: CoordinatePair, b: CoordinatePair) =>
    (a[1] - o[1]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[1] - o[1])

  const lower: CoordinatePair[] = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop()
    }
    lower.push(p)
  }

  const upper: CoordinatePair[] = []
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const p = sorted[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop()
    }
    upper.push(p)
  }

  lower.pop()
  upper.pop()
  return [...lower, ...upper]
}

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
  const blocksLayerRef = useRef<L.LayerGroup | null>(null)
  const blockLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const lotsLayerRef = useRef<L.LayerGroup | null>(null)
  const treeMarkersLayerRef = useRef<L.LayerGroup | null>(null)
  const slotLabelsLayerRef = useRef<L.LayerGroup | null>(null)
  const blockPolygonsByCodeRef = useRef<Map<string, L.Polygon>>(new Map())
  const polygonsByIdRef = useRef<Map<string, L.Polygon>>(new Map())
  const treeMarkersByIdRef = useRef<Map<string, L.CircleMarker>>(new Map())
  const isBlockPickerOpenRef = useRef(isBlockPickerOpen)
  const modeRef = useRef(mode)
  const focusedBlockCodeRef = useRef<string | null>(null)
  const lastAppliedHighlightRef = useRef<string | null>(null)
  const neighborToastRef = useRef<HTMLDivElement | null>(null)

  const [mapInstance, setMapInstance] = useState<L.Map | null>(null)
  const [baseFitZoom, setBaseFitZoom] = useState(0)
  const [zoomLevel, setZoomLevel] = useState(0)
  const [viewportTick, setViewportTick] = useState(0)
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_MAP_FILTERS)
  const [focusedBlockCode, setFocusedBlockCode] = useState<string | null>(null)
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null)
  const [hoveredLot, setHoveredLot] = useState<Lot | null>(null)
  const [hoveredBlock, setHoveredBlock] = useState<BlockSummary | null>(null)
  const [neighborNotice, setNeighborNotice] = useState<string | null>(null)

  useEffect(() => {
    isBlockPickerOpenRef.current = isBlockPickerOpen
  }, [isBlockPickerOpen])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    focusedBlockCodeRef.current = focusedBlockCode
  }, [focusedBlockCode])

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

  const { lotCenters, blockSummaries, blockByCode } = useMemo(() => {
    const centers: Array<{
      lot: Lot
      center: CoordinatePair
      treeCorner: CoordinatePair
    }> = []
    const grouped = new Map<string, { lots: Lot[]; allPoints: CoordinatePair[] }>()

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
  }, [lots])

  const plotZoomThreshold = useMemo(
    () => Math.min(1.5, Math.max(0.75, baseFitZoom + 1.25)),
    [baseFitZoom],
  )

  const isPlotLevel =
    Boolean(focusedBlockCode) || zoomLevel >= plotZoomThreshold || isBlockPickerOpen

  const isPlotLevelRef = useRef(isPlotLevel)
  useEffect(() => {
    isPlotLevelRef.current = isPlotLevel
  }, [isPlotLevel])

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

    const blocksLayer = L.layerGroup().addTo(map)
    const blockLabelsLayer = L.layerGroup().addTo(map)
    const lotsLayer = L.layerGroup().addTo(map)
    const treeMarkersLayer = L.layerGroup().addTo(map)
    const slotLabelsLayer = L.layerGroup().addTo(map)

    const blockPolygonsMap = blockPolygonsByCodeRef.current
    const polygonsMap = polygonsByIdRef.current
    const treeMarkersMap = treeMarkersByIdRef.current

    map.fitBounds(activeBounds, { padding: [24, 24] })
    const initialZoom = map.getZoom()
    setBaseFitZoom(initialZoom)
    setZoomLevel(initialZoom)

    function handleZoomEnd() {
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
      blocksLayerRef.current = null
      blockLabelsLayerRef.current = null
      lotsLayerRef.current = null
      treeMarkersLayerRef.current = null
      slotLabelsLayerRef.current = null
      mapRef.current = null
      setMapInstance(null)
      setHoveredLot(null)
      setHoveredBlock(null)
      map.remove()
    }
  }, [sectionId, sectionTitle, activeBounds])

  // Effect 1: Render Level 2 unified block polygons OR Level 3 individual plot polygons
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
          if (isBlockPickerOpenRef.current) return
          setHoveredBlock(block)
        })

        polygon.on('mouseout', () => {
          setHoveredBlock((current) =>
            current?.blockCode === block.blockCode ? null : current,
          )
        })

        polygon.on('click', () => {
          if (isBlockPickerOpenRef.current) return
          setHoveredBlock(null)
          setSelectedLotId(null)
          setFocusedBlockCode(block.blockCode)
          mapRef.current?.flyToBounds(block.bounds, {
            padding: [60, 60],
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
            html: `<div style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;transform:translate(-50%,-50%);padding:1.5px 4.5px;border-radius:4px;background:rgba(255,255,255,0.92);border:1px solid rgba(46,94,78,0.28);box-shadow:0 1px 2px rgba(0,0,0,0.08);pointer-events:none;user-select:none;white-space:nowrap;">
              <span style="color:#1A1D20;font-family:var(--font-mono);font-size:8.5px;font-weight:700;line-height:1.15;">${block.blockCode}</span>
              <span style="color:${block.availableCount > 0 ? '#2E7D5B' : '#64748B'};font-family:var(--font-mono);font-size:7.5px;font-weight:600;line-height:1.1;">${block.availableCount}/${block.totalCount}</span>
            </div>`,
          }),
        }).addTo(blockLabelsLayer)
      }
      return
    }

    // Level 3: Individual Plot Polygons + Tree Corner Cues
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
        if (isBlockPickerOpenRef.current) return
        setHoveredLot(lot)
      })

      polygon.on('mouseout', () => {
        setHoveredLot((current) => (current?.id === lot.id ? null : current))
      })

      polygon.on('click', () => {
        if (isBlockPickerOpenRef.current) return
        if (focusedBlockCodeRef.current && lot.blockCode !== focusedBlockCodeRef.current) {
          setFocusedBlockCode(lot.blockCode)
        }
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
  }, [isPlotLevel, blockSummaries, lotCenters, mapInstance])

  // Effect 2: Update Level 2 block styles or Level 3 plot styles in-place
  useEffect(() => {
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

    for (const lot of lots) {
      const polygon = polygonsMap.get(lot.id)
      if (!polygon) continue

      const isFilterMatch = matchingIds.has(lot.id)
      const isSelected = !isBlockPickerOpen && lot.id === selectedLotId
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
          weight: 1.1,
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
    isPlotLevel,
    lots,
    blockSummaries,
    matchingIds,
    selectedLotId,
    highlightedLotId,
    focusedBlockCode,
    hoveredBlock,
    mode,
    isBlockPickerOpen,
    mapInstance,
  ])

  // Effect 3: Render centered single-letter plot labels (A-T / A-L / A-R) in Level 3
  useEffect(() => {
    const slotLabelsLayer = slotLabelsLayerRef.current
    const map = mapRef.current
    if (!slotLabelsLayer || !map) return

    slotLabelsLayer.clearLayers()

    if (!isPlotLevel || isBlockPickerOpen) {
      return
    }

    const visibleBounds = map.getBounds()
    for (const { lot, center } of lotCenters) {
      if (!matchingIds.has(lot.id)) continue
      if (focusedBlockCode && lot.blockCode !== focusedBlockCode) continue
      if (!visibleBounds.contains(center)) continue

      L.marker(center, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [16, 14],
          iconAnchor: [8, 7],
          html: `<span style="display:flex;align-items:center;justify-content:center;width:16px;height:14px;color:rgba(26,29,32,0.84);font-family:var(--font-mono);font-size:9px;font-weight:700;text-shadow:0 0 2px rgba(255,255,255,0.85);pointer-events:none;user-select:none;">${lot.slotLetter}</span>`,
        }),
      }).addTo(slotLabelsLayer)
    }
  }, [isPlotLevel, lotCenters, matchingIds, focusedBlockCode, zoomLevel, viewportTick, isBlockPickerOpen])

  // Adjacent sections are listed in an overlay so they never overlap small sheets.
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

  // Locator deep-linking: jump directly to target lot's Level 3 block, highlight gold, and open drawer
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
      setFocusedBlockCode(targetLot.blockCode)
      setSelectedLotId(targetLot.id)

      const blockSummary = blockByCode.get(targetLot.blockCode)
      const flyBounds = blockSummary?.bounds ?? L.latLngBounds(targetLot.polygonCoords)
      map.flyToBounds(flyBounds, {
        padding: [60, 60],
        duration: prefersReducedMotion() ? 0 : 0.6,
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
  }, [highlightedLotId, lots, blockByCode])

  function handleBackToSection() {
    setFocusedBlockCode(null)
    setSelectedLotId(null)
    setHoveredLot(null)
    mapRef.current?.flyToBounds(activeBounds, {
      padding: [24, 24],
      duration: prefersReducedMotion() ? 0 : 0.45,
    })
  }

  function handleZoomIn() {
    mapRef.current?.zoomIn(0.5)
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut(0.5)
  }

  function handleResetView() {
    handleBackToSection()
  }

  function handleResetFilters() {
    setFilters(DEFAULT_MAP_FILTERS)
  }

  const focusedBlock = focusedBlockCode ? blockByCode.get(focusedBlockCode) ?? null : null
  const headerAvailableCount = focusedBlock ? focusedBlock.availableCount : availableLotsCount
  const showEmptyFilteredBanner = !isLoading && lots.length > 0 && matchingIds.size === 0
  const showTopNotices = showEmptyFilteredBanner || Boolean(neighborNotice)

  return (
    <>
      <div className="space-y-2">
        <SectionalHeaderBar
          section={section}
          availableLots={headerAvailableCount}
          focusedBlockCode={focusedBlockCode}
          onBackToOverview={onBackToOverview}
          onBackToSection={handleBackToSection}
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

          {/* Single Controlled Hover Status Pill (Level 2 Block or Level 3 Plot) */}
          {!isBlockPickerOpen && !isPlotLevel && hoveredBlock && (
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

          {!isBlockPickerOpen && isPlotLevel && hoveredLot && (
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
