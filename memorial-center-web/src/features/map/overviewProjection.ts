import { SECTION_FITS } from '../../data/sectionFits'
import type { CoordinatePair, Lot, ParkSection } from '../../types/schemas'

export interface SectionAlignmentSpec {
  /** Park-axis orientation angle in overview SVG coordinates (degrees). */
  baseDeg: number
  /** Clockwise sheet-to-park-axis rotation (degrees) before fitting to the section polygon. */
  rotDeg: 0 | 90 | 180 | 270
  /** Uniform inset factor inside the overview section bounding box (default 0.94). */
  inset?: number
}

export const SECTION_ALIGNMENT: Record<string, SectionAlignmentSpec> = {
  'memory-lawns-1': { baseDeg: -21, rotDeg: 270 },
  'memory-lawns-2': { baseDeg: -20.5, rotDeg: 270 },
  'memory-lawns-3': { baseDeg: -20.5, rotDeg: 0 },
  'memory-lawns-4': { baseDeg: -19, rotDeg: 270 },
  'memory-lawns-5': { baseDeg: -21.5, rotDeg: 270 },
  'memory-lawns-6': { baseDeg: -19, rotDeg: 180 },
  'memory-lawns-6b': { baseDeg: -19, rotDeg: 180 },
  'eternal-lawns-2-west': { baseDeg: 10, rotDeg: 270 },
  'eternal-lawns-2-east': { baseDeg: 10, rotDeg: 270 },
  'eternal-lawns-3': { baseDeg: 10, rotDeg: 270 },
  'eternal-lawns-4': { baseDeg: 10, rotDeg: 270 },
  'emerald-lawns-1': { baseDeg: -19.5, rotDeg: 180 },
  'emerald-lawns-4': { baseDeg: -19.5, rotDeg: 90 },
  'gentle-acres-lawns-1': { baseDeg: -19, rotDeg: 0 },
  'estate-of-peace-1': { baseDeg: -20.5, rotDeg: 0 },
  'plaza-of-dignity-1': { baseDeg: -16.5, rotDeg: 0, inset: 0.9 },
  'plaza-of-hope-1': { baseDeg: -18, rotDeg: 0, inset: 0.9 },
}

const OVERVIEW_SVG_HEIGHT = 800

function rotateSvgPoint(x: number, y: number, rotDeg: 0 | 90 | 180 | 270): [number, number] {
  switch (rotDeg) {
    case 90:
      return [-y, x]
    case 180:
      return [-x, -y]
    case 270:
      return [y, -x]
    case 0:
    default:
      return [x, y]
  }
}

/**
 * Andrew's monotone chain convex hull on [y, x] Leaflet CRS.Simple coordinates.
 * Used to render each Level 2 block as a clean unified footprint matching active plots.
 */
export function computeConvexHull(points: CoordinatePair[]): CoordinatePair[] {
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

/**
 * Places a section's digitized sheet lots on the Park Overview (1000x800 CRS.Simple space).
 * Uses the fitted placement from SECTION_FITS when there is one; otherwise rigidly rotates and uniformly scales a section's digitized sheet lots into that
 * section's true Park Overview footprint (1000x800 Leaflet CRS.Simple space) so zooming
 * into any lawn reveals its blocks and plots aligned in place with real park roads.
 */
export function projectSectionLotsToOverview(
  section: ParkSection,
  sectionLots: Lot[],
  fitsOverride?: Record<string, [number, number, number, number, number, number]>,
): Lot[] {
  if (sectionLots.length === 0 || section.overviewPolygonCoords.length < 3) {
    return sectionLots
  }

  // Fitted placement (scripts/site-plan/fit_sections.py): every lot inside its lawn.
  const fit = fitsOverride?.[section.id] ?? SECTION_FITS[section.id]
  if (fit) {
    const [a, b, c, d, e, f] = fit
    const sheetH = section.bounds[1][0]
    return sectionLots.map((lot) => ({
      ...lot,
      polygonCoords: lot.polygonCoords.map(([lat, lng]) => {
        const sy = sheetH - lat
        return [OVERVIEW_SVG_HEIGHT - (d * lng + e * sy + f), a * lng + b * sy + c] as CoordinatePair
      }),
    }))
  }

  const alignment = SECTION_ALIGNMENT[section.id] ?? { baseDeg: -20, rotDeg: 0 as const }
  const inset = alignment.inset ?? 0.94
  const sheetHeight = section.bounds[1][0]

  let rMinX = Infinity
  let rMaxX = -Infinity
  let rMinY = Infinity
  let rMaxY = -Infinity

  const rotatedPolys = sectionLots.map((lot) =>
    lot.polygonCoords.map(([lat, lng]) => {
      const sx = lng
      const sy = sheetHeight - lat
      const [rx, ry] = rotateSvgPoint(sx, sy, alignment.rotDeg)
      if (rx < rMinX) rMinX = rx
      if (rx > rMaxX) rMaxX = rx
      if (ry < rMinY) rMinY = ry
      if (ry > rMaxY) rMaxY = ry
      return [rx, ry] as [number, number]
    }),
  )

  const rW = rMaxX - rMinX
  const rH = rMaxY - rMinY
  if (rW <= 0 || rH <= 0) return sectionLots

  const rad = (alignment.baseDeg * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)
  const vx = -uy
  const vy = ux

  let uMin = Infinity
  let uMax = -Infinity
  let vMin = Infinity
  let vMax = -Infinity

  for (const [lat, lng] of section.overviewPolygonCoords) {
    const ox = lng
    const oy = OVERVIEW_SVG_HEIGHT - lat
    const u = ox * ux + oy * uy
    const v = ox * vx + oy * vy
    if (u < uMin) uMin = u
    if (u > uMax) uMax = u
    if (v < vMin) vMin = v
    if (v > vMax) vMax = v
  }

  const oW = uMax - uMin
  const oH = vMax - vMin
  if (oW <= 0 || oH <= 0) return sectionLots

  const scale = Math.min((oW * inset) / rW, (oH * inset) / rH)
  const u0 = (uMin + uMax) / 2
  const v0 = (vMin + vMax) / 2
  const rcx = (rMinX + rMaxX) / 2
  const rcy = (rMinY + rMaxY) / 2

  return sectionLots.map((lot, idx) => ({
    ...lot,
    polygonCoords: rotatedPolys[idx].map(([rx, ry]) => {
      const u = u0 + (rx - rcx) * scale
      const v = v0 + (ry - rcy) * scale
      const ovX = u * ux + v * vx
      const ovY = u * uy + v * vy
      return [OVERVIEW_SVG_HEIGHT - ovY, ovX] as CoordinatePair
    }),
  }))
}
