import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const IMG_W = 2016
const IMG_H = 1224
const SCALE = 1000 / IMG_W

function pxToLeaflet(pxX: number, pxY: number): CoordinatePair {
  return [
    Math.round((IMG_H - pxY) * SCALE * 100) / 100,
    Math.round(pxX * SCALE * 100) / 100,
  ]
}

const SLOTS_12 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']

// Measured vertical column boundaries across the 7 estate columns (left -> right)
const COL_EDGES = [
  [414.0, 537.0], // E0014 / E0013
  [537.0, 659.0], // E0012 / E0011
  [659.0, 782.0], // E0010 / E0009
  [782.0, 904.0], // E0008 / E0007
  [904.0, 1024.5], // E0006 / E0005
  [1024.5, 1145.0], // E0004 / E0003
  [1145.0, 1267.0], // E0002 / E0001
] as const

const TOP_ROW_CODES = ['E0014', 'E0012', 'E0010', 'E0008', 'E0006', 'E0004', 'E0002'] as const
const BOT_ROW_CODES = ['E0013', 'E0011', 'E0009', 'E0007', 'E0005', 'E0003', 'E0001'] as const

const TOP_OVERRIDES: Partial<Record<(typeof TOP_ROW_CODES)[number], Record<string, LotSlotOverride>>> = {
  E0002: {
    B: { status: 'Occupied' },
    G: { hasTree: true },
    K: { status: 'Maintenance' },
  },
  E0008: {
    D: { hasTree: true },
  },
}

const BOT_OVERRIDES: Partial<Record<(typeof BOT_ROW_CODES)[number], Record<string, LotSlotOverride>>> = {
  E0001: {
    A: { status: 'Occupied' },
    C: { status: 'Reserved' },
    E: { hasTree: true },
    H: { status: 'Sold' },
  },
  E0003: {
    J: { status: 'Reserved' },
  },
  E0007: {
    F: { hasTree: true },
  },
}

// Top row (E0014..E0002): A..F printed along y=580 (center), G..L along y=480 (pathwalk)
const topRowBlocks: LotBlock[] = TOP_ROW_CODES.map((blockCode, colIdx) => {
  const [x1, x2] = COL_EDGES[colIdx]
  const isCornerSpecial = blockCode === 'E0002'
  const tier: LotTier = isCornerSpecial ? 'Special Premium' : 'Premium'
  const overrides = TOP_OVERRIDES[blockCode]

  return {
    id: `blk-estate-of-peace-1-${blockCode.toLowerCase()}`,
    sectionId: 'estate-of-peace-1',
    blockCode,
    gridRows: 2,
    gridCols: 6,
    cornerCoords: [
      pxToLeaflet(x1, 580.0),
      pxToLeaflet(x2, 580.0),
      pxToLeaflet(x2, 480.0),
      pxToLeaflet(x1, 480.0),
    ],
    activeSlots: SLOTS_12,
    defaultType: 'Family Estate',
    defaultTier: tier,
    defaultPrice: isCornerSpecial ? 420000 : 360000,
    dimensions: '4.0m × 4.0m',
    ...(overrides ? { slotOverrides: overrides } : {}),
  }
})

// Bottom row (E0013..E0001): A..F printed along y=580 (center), G..L along y=680 (Tulip Drive)
const botRowBlocks: LotBlock[] = BOT_ROW_CODES.map((blockCode, colIdx) => {
  const [x1, x2] = COL_EDGES[colIdx]
  const overrides = BOT_OVERRIDES[blockCode]

  return {
    id: `blk-estate-of-peace-1-${blockCode.toLowerCase()}`,
    sectionId: 'estate-of-peace-1',
    blockCode,
    gridRows: 2,
    gridCols: 6,
    cornerCoords: [
      pxToLeaflet(x1, 580.0),
      pxToLeaflet(x2, 580.0),
      pxToLeaflet(x2, 680.0),
      pxToLeaflet(x1, 680.0),
    ],
    activeSlots: SLOTS_12,
    defaultType: 'Family Estate',
    defaultTier: 'Special Premium',
    defaultPrice: 420000,
    dimensions: '4.0m × 4.0m',
    ...(overrides ? { slotOverrides: overrides } : {}),
  }
})

export const ESTATE_OF_PEACE_1_BLOCKS: LotBlock[] = [...botRowBlocks, ...topRowBlocks]
