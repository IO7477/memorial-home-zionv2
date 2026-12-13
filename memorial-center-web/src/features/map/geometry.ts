import type { CoordinatePair, Lot, LotBlock } from '../../types/schemas'

const CELL_PADDING_RATIO = 0.04

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Bilinear interpolation across 4 block corners [TL, TR, BR, BL].
 * `u` progresses left -> right (0..1); `v` progresses top -> bottom (0..1).
 */
export function bilinearPoint(
  corners: [CoordinatePair, CoordinatePair, CoordinatePair, CoordinatePair],
  u: number,
  v: number,
): CoordinatePair {
  const [tl, tr, br, bl] = corners
  const oneMinusU = 1 - u
  const oneMinusV = 1 - v

  const y =
    oneMinusU * oneMinusV * tl[0] +
    u * oneMinusV * tr[0] +
    u * v * br[0] +
    oneMinusU * v * bl[0]

  const x =
    oneMinusU * oneMinusV * tl[1] +
    u * oneMinusV * tr[1] +
    u * v * br[1] +
    oneMinusU * v * bl[1]

  return [roundCoord(y), roundCoord(x)]
}

/**
 * Subdivides a LotBlock's quad into `gridRows x gridCols` cells, emitting
 * crisp padded Lot polygons only for slot letters present in `block.activeSlots`.
 */
export function generateLotsFromBlock(block: LotBlock, sectionName: string): Lot[] {
  const activeSet = new Set(block.activeSlots)
  const lots: Lot[] = []

  const cellWidth = 1 / block.gridCols
  const cellHeight = 1 / block.gridRows
  const padU = cellWidth * CELL_PADDING_RATIO
  const padV = cellHeight * CELL_PADDING_RATIO

  for (let row = 0; row < block.gridRows; row++) {
    for (let col = 0; col < block.gridCols; col++) {
      const slotIndex = row * block.gridCols + col
      const slotLetter = String.fromCharCode(65 + slotIndex)
      if (!activeSet.has(slotLetter)) {
        continue
      }

      const u0 = col * cellWidth + padU
      const u1 = (col + 1) * cellWidth - padU
      const v0 = row * cellHeight + padV
      const v1 = (row + 1) * cellHeight - padV

      const tl = bilinearPoint(block.cornerCoords, u0, v0)
      const tr = bilinearPoint(block.cornerCoords, u1, v0)
      const br = bilinearPoint(block.cornerCoords, u1, v1)
      const bl = bilinearPoint(block.cornerCoords, u0, v1)

      const override = block.slotOverrides?.[slotLetter]
      const tier = override?.tier ?? block.defaultTier
      const hasTree = override?.hasTree ?? false
      const status = override?.status ?? (hasTree ? 'Not for Sale' : 'Available')
      const notes =
        override?.notes ??
        (hasTree && status === 'Not for Sale'
          ? 'Not for sale — occupied by a protected park tree.'
          : undefined)
      const price = override?.price ?? block.defaultPrice

      lots.push({
        id: `lot-${block.sectionId}-${block.blockCode.toLowerCase()}-${slotLetter.toLowerCase()}`,
        code: `${block.blockCode}-${slotLetter}`,
        sectionId: block.sectionId,
        section: sectionName,
        block: `Block ${block.blockCode}`,
        blockCode: block.blockCode,
        slotLetter,
        type: block.defaultType,
        tier,
        hasTree,
        status,
        price,
        dimensions: block.dimensions,
        polygonCoords: [tl, tr, br, bl],
        ...(notes ? { notes } : {}),
      })
    }
  }

  return lots
}

/**
 * Shoelace area check to guarantee every generated lot polygon is non-degenerate.
 */
export function computePolygonArea(coords: CoordinatePair[]): number {
  if (coords.length < 3) return 0
  let sum = 0
  for (let i = 0; i < coords.length; i++) {
    const [y1, x1] = coords[i]
    const [y2, x2] = coords[(i + 1) % coords.length]
    sum += x1 * y2 - x2 * y1
  }
  return Math.abs(sum) / 2
}

export function validateGeneratedLots(lots: Lot[]): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []
  const seenIds = new Set<string>()
  const seenCodes = new Set<string>()

  for (const lot of lots) {
    if (seenIds.has(lot.id)) {
      errors.push(`Duplicate lot id: ${lot.id}`)
    }
    seenIds.add(lot.id)

    if (seenCodes.has(lot.code)) {
      errors.push(`Duplicate lot code: ${lot.code}`)
    }
    seenCodes.add(lot.code)

    if (lot.polygonCoords.length !== 4) {
      errors.push(`Lot ${lot.code} expected 4 polygon points, got ${lot.polygonCoords.length}`)
      continue
    }

    for (const [y, x] of lot.polygonCoords) {
      if (!Number.isFinite(y) || !Number.isFinite(x)) {
        errors.push(`Lot ${lot.code} has non-finite coordinates`)
      }
    }

    const area = computePolygonArea(lot.polygonCoords)
    if (area <= 0) {
      errors.push(`Lot ${lot.code} has degenerate polygon area (${area})`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
