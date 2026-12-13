/**
 * Fit all 17 sections' sheet lot grids inside their Mapzion.svg overview parcel polygons.
 *
 * Mirrors scripts/site-plan/fit_sections.py in pure Node/JS (no Python shapely dependency)
 * using rolldown to load src/data/sections.ts, src/data/seed.ts, and src/features/map/mapzionGeometry.ts.
 *
 * Writes: src/features/map/mapzionSectionFits.ts
 * Usage:  node scripts/site-plan/fit_mapzion_sections.mjs
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

process.env.MHZ_TEST_MODE = '1'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const srcDir = path.join(rootDir, 'src')

const START = {
  'memory-lawns-1': [270, -21],
  'memory-lawns-2': [270, -20.5],
  'memory-lawns-3': [0, -20.5],
  'memory-lawns-4': [270, -19],
  'memory-lawns-5': [270, -21.5],
  'memory-lawns-6': [180, -19],
  'memory-lawns-6b': [180, -19],
  'eternal-lawns-2-west': [270, 10],
  'eternal-lawns-2-east': [270, 10],
  'eternal-lawns-3': [270, 10],
  'eternal-lawns-4': [270, 10],
  'emerald-lawns-1': [180, -19.5],
  'emerald-lawns-4': [90, -19.5],
  'gentle-acres-lawns-1': [0, -19],
  'estate-of-peace-1': [0, -20.5],
  'plaza-of-dignity-1': [0, -16.5],
  'plaza-of-hope-1': [0, -18],
}

const SEARCH_DEG = 14
const ASPECTS = [0.84, 0.88, 0.92, 0.96, 1.0, 1.04, 1.08, 1.12, 1.18]
const OVERVIEW_SVG_HEIGHT = 800

async function loadData() {
  const entrySource = `
    export { SEED_SECTIONS } from ${JSON.stringify(path.join(srcDir, 'data/sections.ts'))};
    export { SEED_LOTS } from ${JSON.stringify(path.join(srcDir, 'data/seed.ts'))};
    export { MAPZION_SECTION_POLYGONS } from ${JSON.stringify(path.join(srcDir, 'features/map/mapzionGeometry.ts'))};
  `
  const bundle = await rolldown({
    input: 'virtual:fit-entry',
    external: (id) =>
      !id.startsWith('.') &&
      !id.startsWith('/') &&
      !id.includes(':\\') &&
      !id.includes(':/') &&
      id !== 'virtual:fit-entry',
    plugins: [
      {
        name: 'virtual-fit-entry',
        resolveId(id) {
          if (id === 'virtual:fit-entry') return id
        },
        load(id) {
          if (id === 'virtual:fit-entry') return entrySource
        },
      },
    ],
  })
  const { output } = await bundle.generate({ format: 'esm' })
  const codeBase64 = Buffer.from(output[0].code).toString('base64')
  return import(`data:text/javascript;base64,${codeBase64}`)
}

function rot90(x, y, deg) {
  switch (deg) {
    case 90:
      return [-y, x]
    case 180:
      return [-x, -y]
    case 270:
      return [y, -x]
    default:
      return [x, y]
  }
}

function convexHull(pts) {
  if (pts.length <= 3) return pts
  const sorted = [...pts].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]))
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop()
    }
    lower.push(p)
  }
  const upper = []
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

function polygonArea(ring) {
  let sum = 0
  for (let i = 0; i < ring.length; i += 1) {
    const [x0, y0] = ring[i]
    const [x1, y1] = ring[(i + 1) % ring.length]
    sum += x0 * y1 - x1 * y0
  }
  return Math.abs(sum) * 0.5
}

function polygonCentroid(ring) {
  let twiceArea = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < ring.length; i += 1) {
    const [x0, y0] = ring[i]
    const [x1, y1] = ring[(i + 1) % ring.length]
    const cross = x0 * y1 - x1 * y0
    twiceArea += cross
    cx += (x0 + x1) * cross
    cy += (y0 + y1) * cross
  }
  if (Math.abs(twiceArea) < 1e-8) {
    return [
      ring.reduce((s, p) => s + p[0], 0) / ring.length,
      ring.reduce((s, p) => s + p[1], 0) / ring.length,
    ]
  }
  return [cx / (3 * twiceArea), cy / (3 * twiceArea)]
}

function pointInPoly([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function distToBoundary([px, py], ring) {
  let bestSq = Infinity
  for (let i = 0; i < ring.length; i += 1) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[(i + 1) % ring.length]
    const dx = bx - ax
    const dy = by - ay
    const lenSq = dx * dx + dy * dy
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0
    const ex = ax + t * dx - px
    const ey = ay + t * dy - py
    const dSq = ex * ex + ey * ey
    if (dSq < bestSq) bestSq = dSq
  }
  return Math.sqrt(bestSq)
}

function sampleEdges(hull, perEdge = 4) {
  const out = []
  for (let i = 0; i < hull.length; i += 1) {
    const [x0, y0] = hull[i]
    const [x1, y1] = hull[(i + 1) % hull.length]
    for (let s = 0; s < perEdge; s += 1) {
      const t = s / perEdge
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t])
    }
  }
  return out
}

function signedMarginAtOffset(lawn, basePts, tx, ty) {
  let minMargin = Infinity
  for (let i = 0; i < basePts.length; i += 1) {
    const pt = [basePts[i][0] + tx, basePts[i][1] + ty]
    const inside = pointInPoly(pt, lawn)
    const d = distToBoundary(pt, lawn)
    const signed = inside ? d : -d
    if (signed < minMargin) minMargin = signed
  }
  return minMargin
}

function fitSection(sectionId, lawnSvg, lotPtsSvg, clearance) {
  const [rot0, base] = START[sectionId]
  const rotatedPts = lotPtsSvg.map(([sx, sy]) => rot90(sx, sy, rot0))
  const rawHull = convexHull(rotatedPts)
  const [hx, hy] = polygonCentroid(rawHull)
  const centeredHull = rawHull.map(([x, y]) => [x - hx, y - hy])
  const probeUnit = sampleEdges(centeredHull, 4)
  const hullArea = polygonArea(centeredHull)

  const lawnArea = polygonArea(lawnSvg)
  const lawnCent = polygonCentroid(lawnSvg)
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const [x, y] of lawnSvg) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const bboxCent = [(minX + maxX) / 2, (minY + maxY) / 2]
  const lawnW = maxX - minX
  const lawnH = maxY - minY
  const sHi0 = Math.sqrt(lawnArea / Math.max(hullArea, 1e-6)) * 1.45

  const seedPoints = [
    ...(sectionId === 'plaza-of-hope-1' ? [[465, 200], [500, 186]] : []),
    lawnCent,
    bboxCent,
    [(lawnCent[0] + bboxCent[0]) / 2, (lawnCent[1] + bboxCent[1]) / 2],
    [minX + lawnW * 0.35, minY + lawnH * 0.5],
    [minX + lawnW * 0.65, minY + lawnH * 0.5],
  ].filter((pt) => pointInPoly(pt, lawnSvg))
  if (seedPoints.length === 0) seedPoints.push(lawnCent)

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.707, 0.707],
    [-0.707, 0.707],
    [0.707, -0.707],
    [-0.707, -0.707],
  ]
  const initStep = Math.max(lawnW, lawnH) * 0.14
  const steps = [initStep, initStep * 0.5, initStep * 0.25, initStep * 0.1, initStep * 0.04, 0.12]

  function findPlacement(theta, aspect, s) {
    const rad = (theta * Math.PI) / 180
    const cr = Math.cos(rad)
    const sr = Math.sin(rad)
    const ax = s * Math.sqrt(aspect)
    const ay = s / Math.sqrt(aspect)
    const basePts = probeUnit.map(([ux, uy]) => {
      const sx = ux * ax
      const sy = uy * ay
      return [cr * sx - sr * sy, sr * sx + cr * sy]
    })

    // Evaluate all seeds quickly, pick best starting point, then pattern search
    let bestTx = seedPoints[0][0]
    let bestTy = seedPoints[0][1]
    let bestMargin = -Infinity
    for (const [sx, sy] of seedPoints) {
      const m = signedMarginAtOffset(lawnSvg, basePts, sx, sy)
      if (m > bestMargin) {
        bestMargin = m
        bestTx = sx
        bestTy = sy
      }
    }

    for (const step of steps) {
      let improved = true
      let guard = 0
      while (improved && guard < 12) {
        improved = false
        guard += 1
        for (const [dx, dy] of dirs) {
          const ntx = bestTx + dx * step
          const nty = bestTy + dy * step
          const m = signedMarginAtOffset(lawnSvg, basePts, ntx, nty)
          if (m > bestMargin + 1e-4) {
            bestMargin = m
            bestTx = ntx
            bestTy = nty
            improved = true
          }
        }
      }
      if (bestMargin >= clearance) break
    }

    return bestMargin >= clearance ? [bestTx, bestTy, bestMargin] : null
  }

  let best = null // { s, theta, aspect, score, tx, ty }

  function testAngleAspect(theta, aspect) {
    let lo = best ? best.s : 0.0
    if (best && !findPlacement(theta, aspect, lo + 1e-6)) return
    let hi = sHi0
    let bestPlace = findPlacement(theta, aspect, lo)
    for (let iter = 0; iter < 18; iter += 1) {
      const mid = (lo + hi) / 2
      const p = findPlacement(theta, aspect, mid)
      if (p) {
        lo = mid
        bestPlace = p
      } else {
        hi = mid
      }
    }
    if (lo > 0 && bestPlace) {
      const score = lo * (1 - 0.02 * Math.abs(Math.log(aspect))) * (1 - 0.0005 * Math.abs(theta - base))
      if (!best || score > best.score) {
        best = { s: lo, theta, aspect, score, tx: bestPlace[0], ty: bestPlace[1] }
      }
    }
  }

  // Coarse 1 deg sweep across base +/- SEARCH_DEG
  for (let dTheta = -SEARCH_DEG; dTheta <= SEARCH_DEG; dTheta += 1) {
    for (const aspect of ASPECTS) {
      testAngleAspect(base + dTheta, aspect)
    }
  }
  // Fine 0.25 deg sweep around best coarse angle
  if (best) {
    const centerTheta = best.theta
    for (let d = -1.25; d <= 1.25; d += 0.25) {
      for (const aspect of ASPECTS) {
        testAngleAspect(centerTheta + d, aspect)
      }
    }
  }

  if (!best) return null

  const { s, theta, aspect, tx, ty } = best
  const rad = (theta * Math.PI) / 180
  const cr = Math.cos(rad)
  const sr = Math.sin(rad)
  const ax = s * Math.sqrt(aspect)
  const ay = s / Math.sqrt(aspect)
  const rMap = {
    0: [1, 0, 0, 1],
    90: [0, -1, 1, 0],
    180: [-1, 0, 0, -1],
    270: [0, 1, -1, 0],
  }
  const r = rMap[rot0]
  const m00 = cr * ax
  const m01 = -sr * ay
  const m10 = sr * ax
  const m11 = cr * ay

  const a = m00 * r[0] + m01 * r[2]
  const b = m00 * r[1] + m01 * r[3]
  const d = m10 * r[0] + m11 * r[2]
  const e = m10 * r[1] + m11 * r[3]
  const c = tx - (m00 * hx + m01 * hy)
  const f = ty - (m10 * hx + m11 * hy)

  const fill = (hullArea * s * s) / lawnArea
  return { matrix: [a, b, c, d, e, f], theta, aspect, fill }
}

async function main() {
  const { SEED_SECTIONS, SEED_LOTS, MAPZION_SECTION_POLYGONS } = await loadData()
  const lines = [
    '/**',
    ' * Placement of each section\'s sheet lots inside its parcel on public/assets/Mapzion.svg.',
    ' *',
    ' * GENERATED by scripts/site-plan/fit_mapzion_sections.mjs — do not edit by hand.',
    ' * overview (x, y) = (a*sx + b*sy + c, d*sx + e*sy + f) for sheet point (sx, sy), both in SVG space (y down).',
    ' */',
    'export const MAPZION_SECTION_FITS: Record<string, [number, number, number, number, number, number]> = {',
  ]

  let anyFailed = false
  for (const section of SEED_SECTIONS) {
    const sid = section.id
    const polyLeaflet = MAPZION_SECTION_POLYGONS[sid]
    if (!polyLeaflet) {
      throw new Error(`Missing MAPZION_SECTION_POLYGONS entry for ${sid}`)
    }
    const lawnSvg = polyLeaflet.map(([lat, lng]) => [lng, OVERVIEW_SVG_HEIGHT - lat])
    const sectionLots = SEED_LOTS.filter((l) => l.sectionId === sid)
    const sheetH = section.bounds[1][0]
    const lotPtsSvg = []
    for (const lot of sectionLots) {
      for (const [lat, lng] of lot.polygonCoords) {
        lotPtsSvg.push([lng, sheetH - lat])
      }
    }

    const usedClearance = sid === 'plaza-of-hope-1' ? 0.7 : 1.4
    const result = fitSection(sid, lawnSvg, lotPtsSvg, usedClearance)
    if (!result) {
      throw new Error(`Could not fit ${sid} inside its Mapzion.svg parcel`)
    }

    const [a, b, c, d, e, f] = result.matrix
    // Verify every vertex of every lot in SEED_LOTS projects inside lawnSvg / polyLeaflet
    let outsideCount = 0
    for (const lot of sectionLots) {
      const hasOutside = lot.polygonCoords.some(([lat, lng]) => {
        const sy = sheetH - lat
        const ox = a * lng + b * sy + c
        const oy = d * lng + e * sy + f
        const ovLat = OVERVIEW_SVG_HEIGHT - oy
        return !pointInPoly([ovLat, ox], polyLeaflet)
      })
      if (hasOutside) outsideCount += 1
    }

    const minFill = sid === 'plaza-of-hope-1' ? 0.15 : 0.5
    console.log(
      `${sid.padEnd(24)} angle ${result.theta.toFixed(2).padStart(6)}  aspect ${result.aspect.toFixed(2)}  clr ${usedClearance.toFixed(1)}  fills ${(result.fill * 100).toFixed(1).padStart(5)}%  outside=${outsideCount}`,
    )
    if (outsideCount > 0 || result.fill < minFill) {
      anyFailed = true
    }

    lines.push(`  '${sid}': [${result.matrix.map((v) => v.toFixed(6)).join(', ')}],`)
  }

  lines.push('}')
  lines.push('')

  writeFileSync(path.join(srcDir, 'features/map/mapzionSectionFits.ts'), lines.join('\n'), 'utf8')
  if (anyFailed) {
    process.exitCode = 1
    console.error('WARNING: one or more sections had outside > 0 or fill < 30%.')
  }
}

main()
