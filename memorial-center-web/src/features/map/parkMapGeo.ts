/**
 * Geometry for the MapLibre park map.
 *
 * The site plan lives in a 1000x800 SVG space (x right, y down); the app's lots use Leaflet
 * CRS.Simple [lat, lng] = [800 - y, x]. MapLibre needs longitude/latitude, so the plan is laid
 * on a small patch near 0°/0°, where Web Mercator distortion is negligible (< 0.01%). The patch sits
 * inside a single zoom-9 tile, so long road-name lines can be laid out whole (see parkMapStyle).
 */
import type { Feature, FeatureCollection, LineString, MultiPolygon, Point, Polygon } from 'geojson'
import {
  PARK_PATHWALK_SURFACE,
  PARK_ROADS,
  PARK_STREET_OUTLINE,
  type SitePoint,
  type SitePolygon,
} from '../../data/parkNetwork'
import {
  SITE_BUILDING_OUTLINES,
  SITE_BUILDINGS,
  SITE_CONTEXT_LAWNS,
  SITE_GATE,
  SITE_GROUND,
  SITE_PADS,
  SITE_PROPERTY_LINE,
  SITE_RESERVE,
  SITE_ROAD_LABELS,
  SITE_ROUNDABOUT,
  SITE_TREES,
  SITE_UTILITY,
  SITE_UTILITY_LABEL,
} from '../../data/parkSiteGeo'
import type { CoordinatePair } from '../../types/schemas'

/** Degrees per site-plan unit. */
const DEG = 0.0005
const PLAN_W = 1000
const PLAN_H = 800
/** Where the plan centre sits: the middle of zoom-9 tile (256, 255), clear of tile edges. */
const LNG0 = 0.3515
const LAT0 = 0.3515

export type LngLat = [number, number]

export function svgToLngLat([x, y]: SitePoint): LngLat {
  return [LNG0 + (x - PLAN_W / 2) * DEG, LAT0 + (PLAN_H / 2 - y) * DEG]
}

/** Leaflet CRS.Simple [lat, lng] (lat = 800 - y) to MapLibre [lng, lat]. */
export function simpleToLngLat([lat, lng]: CoordinatePair): LngLat {
  return [LNG0 + (lng - PLAN_W / 2) * DEG, LAT0 + (lat - PLAN_H / 2) * DEG]
}

export type LngLatBox = [LngLat, LngLat]

export function boundsOf(points: LngLat[]): LngLatBox {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of points) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return [
    [minX, minY],
    [maxX, maxY],
  ]
}

/** Default overview framing (the park footprint on the sheet), as in the Leaflet map. */
export const OVERVIEW_BOX: LngLatBox = [simpleToLngLat([95, 0]), simpleToLngLat([705, 1000])]
/** Panning limit: a margin around the 1000x800 plan. */
export const MAX_BOX: LngLatBox = [simpleToLngLat([-120, -150]), simpleToLngLat([920, 1150])]

function closed(ring: LngLat[]): LngLat[] {
  const [fx, fy] = ring[0]
  const [lx, ly] = ring[ring.length - 1]
  return fx === lx && fy === ly ? ring : [...ring, ring[0]]
}

function sitePolygon(poly: SitePolygon): LngLat[][] {
  return poly.map((ring) => closed(ring.map(svgToLngLat)))
}

function multi(polys: SitePolygon[]): MultiPolygon {
  return { type: 'MultiPolygon', coordinates: polys.map(sitePolygon) }
}

export function simplePolygon(coords: CoordinatePair[]): Polygon {
  return { type: 'Polygon', coordinates: [closed(coords.map(simpleToLngLat))] }
}

function feature<G extends Polygon | MultiPolygon | LineString | Point>(
  geometry: G,
  properties: Record<string, unknown>,
  id?: number,
): Feature<G> {
  return id === undefined ? { type: 'Feature', geometry, properties } : { type: 'Feature', id, geometry, properties }
}

function circle([cx, cy]: SitePoint, r: number, steps = 20): Polygon {
  const ring: LngLat[] = []
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2
    ring.push(svgToLngLat([cx + Math.cos(a) * r, cy + Math.sin(a) * r]))
  }
  return { type: 'Polygon', coordinates: [closed(ring)] }
}

/** Drafting grid (10-unit minor, 50-unit major), as on the printed site plan. */
export function buildGrid(): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = []
  for (let x = 0; x <= PLAN_W; x += 10) {
    features.push(
      feature({ type: 'LineString', coordinates: [svgToLngLat([x, 0]), svgToLngLat([x, PLAN_H])] }, { major: x % 50 === 0 }),
    )
  }
  for (let y = 0; y <= PLAN_H; y += 10) {
    features.push(
      feature({ type: 'LineString', coordinates: [svgToLngLat([0, y]), svgToLngLat([PLAN_W, y])] }, { major: y % 50 === 0 }),
    )
  }
  return { type: 'FeatureCollection', features }
}

export type SiteKind = 'paper' | 'ground' | 'lawn' | 'utility' | 'reserve' | 'pad' | 'building' | 'tree'

/** Static site plan surfaces, drawn under the roads. */
export function buildSite(): FeatureCollection<Polygon | MultiPolygon> {
  const paper: Polygon = {
    type: 'Polygon',
    coordinates: [closed([svgToLngLat([0, 0]), svgToLngLat([PLAN_W, 0]), svgToLngLat([PLAN_W, PLAN_H]), svgToLngLat([0, PLAN_H])])],
  }
  const features: Feature<Polygon | MultiPolygon>[] = [
    feature(paper, { kind: 'paper' }),
    ...SITE_TREES.map(([x, y, r]) => feature(circle([x, y], r), { kind: 'tree' })),
    feature(multi(SITE_GROUND), { kind: 'ground' }),
    feature(multi(SITE_CONTEXT_LAWNS), { kind: 'lawn' }),
    feature(multi(SITE_UTILITY), { kind: 'utility' }),
    feature(multi(SITE_RESERVE), { kind: 'reserve' }),
    feature(multi(SITE_PADS), { kind: 'pad' }),
    feature(multi(SITE_BUILDINGS), { kind: 'building' }),
  ]
  return { type: 'FeatureCollection', features }
}

export function buildPropertyLine(): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: [feature({ type: 'LineString', coordinates: SITE_PROPERTY_LINE.map(svgToLngLat) }, {})],
  }
}

/** Road surfaces (one feature per road, for hover/names), the merged outline, and pathwalks. */
export function buildRoads(): FeatureCollection<MultiPolygon> {
  return {
    type: 'FeatureCollection',
    features: PARK_ROADS.map((road, i) =>
      feature(multi(road.surface), {
        name: road.rowMeters ? `${road.name} · ${road.rowMeters} m ROW` : road.name,
        highway: road.kind === 'highway',
      }, i + 1),
    ),
  }
}

export function buildStreetOutline(): FeatureCollection<MultiPolygon> {
  return { type: 'FeatureCollection', features: [feature(multi(PARK_STREET_OUTLINE), {})] }
}

export function buildPathwalks(): FeatureCollection<MultiPolygon> {
  return { type: 'FeatureCollection', features: [feature(multi(PARK_PATHWALK_SURFACE), {})] }
}

export function buildCenterlines(): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: PARK_ROADS.flatMap((road) =>
      road.centerlines.map((line) => feature({ type: 'LineString', coordinates: line.map(svgToLngLat) }, {})),
    ),
  }
}

/** Building outlines as drawn on the park board (open strokes where the board leaves doorways). */
export function buildBuildingOutlines(): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: SITE_BUILDING_OUTLINES.map((line) => feature({ type: 'LineString', coordinates: line.map(svgToLngLat) }, {})),
  }
}

/** The gate marker at the mouth of Carnation Avenue; drawn above the road surfaces. */
export function buildGate(): FeatureCollection<MultiPolygon> {
  return { type: 'FeatureCollection', features: [feature(multi(SITE_GATE), {})] }
}

export function buildRoadLabels(): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: SITE_ROAD_LABELS.map((label) =>
      feature({ type: 'LineString', coordinates: label.line.map(svgToLngLat) }, { text: label.text, highway: label.kind === 'highway' }),
    ),
  }
}

export function buildRoundabout(): FeatureCollection<LineString | Point> {
  const ring = circle(SITE_ROUNDABOUT.center, SITE_ROUNDABOUT.ringRadius, 96).coordinates[0]
  return {
    type: 'FeatureCollection',
    features: [
      feature({ type: 'LineString', coordinates: ring }, { kind: 'ring' }),
      feature({ type: 'Point', coordinates: svgToLngLat(SITE_ROUNDABOUT.hub) }, { kind: 'hub' }),
    ],
  }
}

export function buildSiteLabels(): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: [
      feature(
        { type: 'Point', coordinates: svgToLngLat(SITE_UTILITY_LABEL.at) },
        { text: SITE_UTILITY_LABEL.text, rotate: SITE_UTILITY_LABEL.rotate },
      ),
    ],
  }
}

export const EMPTY_COLLECTION: FeatureCollection = { type: 'FeatureCollection', features: [] }
