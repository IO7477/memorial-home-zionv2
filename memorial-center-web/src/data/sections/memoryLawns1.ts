import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const IMG_W = 1224
const IMG_H = 2016
const SCALE = 1000 / IMG_W

function pxToLeaflet(pxX: number, pxY: number): CoordinatePair {
  return [
    Math.round((IMG_H - pxY) * SCALE * 100) / 100,
    Math.round(pxX * SCALE * 100) / 100,
  ]
}

const ALL_20_SLOTS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
]

const ALL_10_SLOTS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

// Measured horizontal row Y edges (in px, top to bottom across 12 block rows)
const ROW_Y = [
  505.0, // top of row 1
  581.5, // row 2
  657.5, // row 3
  733.0, // row 4
  808.5, // row 5
  885.5, // row 6
  959.5, // row 7
  1034.0, // row 8
  1109.5, // row 9
  1186.0, // row 10
  1259.5, // row 11
  1335.5, // row 12 (1x10 pathwalk blocks)
  1366.0, // bottom of row 12
] as const

// Measured column X intervals [xLeft, xRight] for Columns 1..5 (right -> left)
const COL_X = {
  1: [963.5, 1138.0] as const, // L0001..L0012
  2: [789.5, 963.5] as const, // L0013..L0024
  3: [630.0, 789.5] as const, // L0025..L0035
  4: [471.0, 630.0] as const, // L0036..L0041
  5: [312.0, 471.0] as const, // L0042..L0044 (10-col reference frame)
} as const

interface BlockSpec {
  blockCode: string
  col: keyof typeof COL_X
  row: number // 0-based index into ROW_Y (0..11)
  gridRows?: number
  activeSlots?: string[]
  defaultTier?: LotTier
  defaultPrice?: number
  slotOverrides?: Record<string, LotSlotOverride>
}

const PRICE_BY_TIER: Record<LotTier, number> = {
  Regular: 95000,
  Premium: 120000,
  'Special Premium': 145000,
}

const SPECS: BlockSpec[] = [
  // Column 1 (Rightmost: L0001–L0012)
  {
    blockCode: 'L0001',
    col: 1,
    row: 0,
    defaultTier: 'Premium',
    slotOverrides: {
      A: { status: 'Occupied' },
      B: { status: 'Occupied' },
      D: { status: 'Reserved' },
      E: { hasTree: true, tier: 'Special Premium', price: 145000 },
      F: { status: 'Sold' },
      H: { status: 'Occupied', hasTree: true },
      J: { status: 'Maintenance' },
      L: { status: 'Reserved' },
      O: { status: 'Sold' },
    },
  },
  {
    blockCode: 'L0002',
    col: 1,
    row: 1,
    defaultTier: 'Regular',
    slotOverrides: {
      C: { status: 'Occupied' },
      E: { hasTree: true, tier: 'Premium', price: 120000 },
      G: { status: 'Occupied' },
      I: { status: 'Reserved' },
    },
  },
  {
    blockCode: 'L0003',
    col: 1,
    row: 2,
    defaultTier: 'Regular',
    slotOverrides: {
      B: { status: 'Occupied' },
      F: { status: 'Reserved' },
      P: { status: 'Occupied' },
    },
  },
  { blockCode: 'L0004', col: 1, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0005', col: 1, row: 4, defaultTier: 'Regular' },
  {
    blockCode: 'L0006',
    col: 1,
    row: 5,
    defaultTier: 'Premium',
    slotOverrides: {
      D: { hasTree: true },
      N: { hasTree: true },
    },
  },
  {
    blockCode: 'L0007',
    col: 1,
    row: 6,
    defaultTier: 'Premium',
    slotOverrides: {
      F: { hasTree: true },
    },
  },
  { blockCode: 'L0008', col: 1, row: 7, defaultTier: 'Regular' },
  {
    blockCode: 'L0009',
    col: 1,
    row: 8,
    defaultTier: 'Premium',
    slotOverrides: {
      A: { hasTree: true },
    },
  },
  { blockCode: 'L0010', col: 1, row: 9, defaultTier: 'Regular' },
  {
    blockCode: 'L0011',
    col: 1,
    row: 10,
    defaultTier: 'Premium',
    slotOverrides: {
      E: { hasTree: true },
      O: { hasTree: true },
    },
  },
  {
    blockCode: 'L0012',
    col: 1,
    row: 11,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
  },

  // Column 2 (L0013–L0024)
  {
    blockCode: 'L0013',
    col: 2,
    row: 0,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: {
      E: { hasTree: true },
    },
  },
  {
    blockCode: 'L0014',
    col: 2,
    row: 1,
    defaultTier: 'Premium',
    slotOverrides: {
      B: { hasTree: true },
    },
  },
  { blockCode: 'L0015', col: 2, row: 2, defaultTier: 'Regular' },
  {
    blockCode: 'L0016',
    col: 2,
    row: 3,
    defaultTier: 'Premium',
    slotOverrides: {
      G: { hasTree: true },
    },
  },
  { blockCode: 'L0017', col: 2, row: 4, defaultTier: 'Regular' },
  {
    blockCode: 'L0018',
    col: 2,
    row: 5,
    defaultTier: 'Premium',
    slotOverrides: {
      A: { hasTree: true },
    },
  },
  { blockCode: 'L0019', col: 2, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0020', col: 2, row: 7, defaultTier: 'Premium' },
  {
    blockCode: 'L0021',
    col: 2,
    row: 8,
    defaultTier: 'Premium',
    slotOverrides: {
      I: { hasTree: true },
    },
  },
  { blockCode: 'L0022', col: 2, row: 9, defaultTier: 'Regular' },
  {
    blockCode: 'L0023',
    col: 2,
    row: 10,
    defaultTier: 'Premium',
    slotOverrides: {
      L: { hasTree: true },
    },
  },
  {
    blockCode: 'L0024',
    col: 2,
    row: 11,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
  },

  // Column 3 (L0025–L0035)
  {
    blockCode: 'L0025',
    col: 3,
    row: 1,
    activeSlots: ['J', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: {
      J: { hasTree: true },
    },
  },
  {
    blockCode: 'L0026',
    col: 3,
    row: 2,
    activeSlots: ['J', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0027',
    col: 3,
    row: 3,
    activeSlots: ['I', 'J', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0028',
    col: 3,
    row: 4,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: {
      F: { hasTree: true },
    },
  },
  {
    blockCode: 'L0029',
    col: 3,
    row: 5,
    activeSlots: [
      'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
      'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
    ],
    defaultTier: 'Special Premium',
  },
  { blockCode: 'L0030', col: 3, row: 6, defaultTier: 'Premium' },
  { blockCode: 'L0031', col: 3, row: 7, defaultTier: 'Regular' },
  {
    blockCode: 'L0032',
    col: 3,
    row: 8,
    defaultTier: 'Premium',
    slotOverrides: {
      D: { hasTree: true },
    },
  },
  { blockCode: 'L0033', col: 3, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0034', col: 3, row: 10, defaultTier: 'Regular' },
  {
    blockCode: 'L0035',
    col: 3,
    row: 11,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
  },

  // Column 4 (L0036–L0041)
  {
    blockCode: 'L0036',
    col: 4,
    row: 5,
    activeSlots: ['J', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0037',
    col: 4,
    row: 7,
    activeSlots: ['G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: {
      G: { hasTree: true },
    },
  },
  {
    blockCode: 'L0038',
    col: 4,
    row: 8,
    activeSlots: [
      'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
      'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
    ],
    defaultTier: 'Special Premium',
  },
  { blockCode: 'L0039', col: 4, row: 9, defaultTier: 'Premium' },
  {
    blockCode: 'L0040',
    col: 4,
    row: 10,
    defaultTier: 'Premium',
    slotOverrides: {
      C: { hasTree: true },
    },
  },
  {
    blockCode: 'L0041',
    col: 4,
    row: 11,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
  },

  // Column 5 (Leftmost along Carnation Ave: L0042–L0044)
  {
    blockCode: 'L0042',
    col: 5,
    row: 9,
    activeSlots: ['J', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0043',
    col: 5,
    row: 10,
    activeSlots: ['G', 'H', 'I', 'J', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0044',
    col: 5,
    row: 11,
    gridRows: 1,
    activeSlots: ['D', 'E', 'F', 'G', 'H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: {
      D: { hasTree: true },
    },
  },
]

export const MEMORY_LAWNS_1_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-memory-lawns-1-${spec.blockCode.toLowerCase()}`,
    sectionId: 'memory-lawns-1',
    blockCode: spec.blockCode,
    gridRows: spec.gridRows ?? 2,
    gridCols: 10,
    cornerCoords: [
      pxToLeaflet(x1, yTop),
      pxToLeaflet(x2, yTop),
      pxToLeaflet(x2, yBot),
      pxToLeaflet(x1, yBot),
    ],
    activeSlots: spec.activeSlots ?? ALL_20_SLOTS,
    defaultType: 'Lawn Lot',
    defaultTier: tier,
    defaultPrice: spec.defaultPrice ?? PRICE_BY_TIER[tier],
    dimensions: '1.0m × 2.5m',
    ...(spec.slotOverrides ? { slotOverrides: spec.slotOverrides } : {}),
  }
})
