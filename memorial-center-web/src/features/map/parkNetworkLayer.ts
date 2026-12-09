import L from 'leaflet'
import {
  PARK_HIGHWAY_DASHES,
  PARK_PATHWALK_SURFACE,
  PARK_ROADS,
  PARK_STREET_OUTLINE,
  type ParkRoad,
  type SitePoint,
  type SitePolygon,
} from '../../data/parkNetwork'
import { svgToLeaflet } from '../../data/sections'

/** Leaflet panes for the Level 1 site plan, stacked under the interactive sections (overlayPane, z 400). */
export const SITE_PLAN_PANES = {
  base: 'mhzSiteBase',
  roads: 'mhzSiteRoads',
  labels: 'mhzSiteLabels',
} as const

const ROAD_FILL = '#8C979E'
const ROAD_HOVER_FILL = '#7A868E'
const HIGHWAY_FILL = '#5D6A77'
const HIGHWAY_HOVER_FILL = '#4F5B67'

function toLatLngLine(points: SitePoint[]): L.LatLngExpression[] {
  return points.map(([x, y]) => svgToLeaflet(x, y))
}

function toLatLngPolygons(polygons: SitePolygon[]): L.LatLngExpression[][][] {
  return polygons.map((rings) => rings.map(toLatLngLine))
}

function roadTooltip(road: ParkRoad): string {
  return road.rowMeters ? `${road.name} · ${road.rowMeters} m ROW` : road.name
}

export function createSitePlanPanes(map: L.Map): void {
  const zIndex: Record<string, string> = {
    [SITE_PLAN_PANES.base]: '210',
    [SITE_PLAN_PANES.roads]: '220',
    [SITE_PLAN_PANES.labels]: '230',
  }
  for (const [name, z] of Object.entries(zIndex)) {
    const pane = map.getPane(name) ?? map.createPane(name)
    pane.style.zIndex = z
  }
  // Road names and the roundabout ring are decoration: let pointer events reach the roads below.
  const labels = map.getPane(SITE_PLAN_PANES.labels)
  if (labels) labels.style.pointerEvents = 'none'
}

/**
 * Snapped, non-overlapping road + pathwalk network as crisp vector layers.
 * Each road owns its own slice of asphalt, so hover/tooltips identify exactly one road.
 */
export function createParkNetworkLayer(): L.LayerGroup {
  const renderer = L.svg({ pane: SITE_PLAN_PANES.roads, padding: 0.5 })
  const group = L.layerGroup()
  const pane = SITE_PLAN_PANES.roads

  for (const road of PARK_ROADS) {
    const isHighway = road.kind === 'highway'
    const baseStyle: L.PathOptions = {
      renderer,
      pane,
      stroke: false,
      fill: true,
      fillColor: isHighway ? HIGHWAY_FILL : ROAD_FILL,
      fillOpacity: 1,
    }
    const surface = L.polygon(toLatLngPolygons(road.surface), baseStyle)
    surface.bindTooltip(roadTooltip(road), { sticky: true, direction: 'top', opacity: 0.95 })
    surface.on('mouseover', () => surface.setStyle({ fillColor: isHighway ? HIGHWAY_HOVER_FILL : ROAD_HOVER_FILL }))
    surface.on('mouseout', () => surface.setStyle({ fillColor: baseStyle.fillColor }))
    surface.addTo(group)
  }

  // One outline around the merged asphalt: clean edges, no seams where roads meet.
  L.polygon(toLatLngPolygons(PARK_STREET_OUTLINE), {
    renderer,
    pane,
    interactive: false,
    fill: false,
    color: '#5F6B73',
    weight: 0.9,
  }).addTo(group)

  L.polygon(toLatLngPolygons(PARK_PATHWALK_SURFACE), {
    renderer,
    pane,
    interactive: false,
    fillColor: '#FBFCFB',
    fillOpacity: 1,
    color: '#AFBDB5',
    weight: 0.6,
  }).addTo(group)

  for (const road of PARK_ROADS) {
    for (const segment of road.centerlines) {
      L.polyline(toLatLngLine(segment), {
        renderer,
        pane,
        interactive: false,
        color: '#E9EEF1',
        weight: 0.6,
        opacity: 0.85,
        dashArray: '7 2.5 1.2 2.5',
      }).addTo(group)
    }
  }

  for (const segment of PARK_HIGHWAY_DASHES) {
    L.polyline(toLatLngLine(segment), {
      renderer,
      pane,
      interactive: false,
      color: '#E2E8F0',
      weight: 1,
      dashArray: '9 7',
    }).addTo(group)
  }

  return group
}
