import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const SVG_H = 760

function svgToLeaflet(svgX: number, svgY: number): CoordinatePair {
  return [
    Math.round((SVG_H - svgY) * 100) / 100,
    Math.round(svgX * 100) / 100,
  ]
}

const ALL_20_SLOTS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
]

const ALL_10_SLOTS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

// Vertical row boundaries (Row 0 is 1x10 half-row; Rows 1..9 are 2x10 typical rows)
const ROW_Y = [182, 208, 258, 308, 358, 408, 458, 508, 558, 608, 658] as const

// Horizontal column boundaries [xLeft, xRight] (left -> right)
const COL_X = {
  1: [92, 206] as const, // L0090–L0099
  2: [206, 320] as const, // L0080–L0089
  3: [320, 434] as const, // L0070–L0079
  4: [434, 548] as const, // L0060–L0069
  5: [548, 662] as const, // L0050–L0059
  6: [662, 776] as const, // L0045–L0049
} as const

interface BlockSpec {
  blockCode: string
  col: keyof typeof COL_X
  row: number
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
  // Column 1 (Leftmost along 2.00m Pathwalk: L0090–L0099)
  {
    blockCode: 'L0090',
    col: 1,
    row: 0,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, F: { hasTree: true } },
  },
  { blockCode: 'L0091', col: 1, row: 1, defaultTier: 'Premium', slotOverrides: { K: { hasTree: true } } },
  { blockCode: 'L0092', col: 1, row: 2, defaultTier: 'Premium' },
  { blockCode: 'L0093', col: 1, row: 3, defaultTier: 'Premium', slotOverrides: { A: { hasTree: true } } },
  { blockCode: 'L0094', col: 1, row: 4, defaultTier: 'Premium', slotOverrides: { K: { hasTree: true } } },
  { blockCode: 'L0095', col: 1, row: 5, defaultTier: 'Premium' },
  { blockCode: 'L0096', col: 1, row: 6, defaultTier: 'Premium', slotOverrides: { A: { hasTree: true } } },
  { blockCode: 'L0097', col: 1, row: 7, defaultTier: 'Premium' },
  { blockCode: 'L0098', col: 1, row: 8, defaultTier: 'Premium', slotOverrides: { K: { hasTree: true } } },
  { blockCode: 'L0099', col: 1, row: 9, defaultTier: 'Premium', slotOverrides: { L: { hasTree: true }, P: { hasTree: true } } },

  // Column 2 (L0080–L0089)
  {
    blockCode: 'L0080',
    col: 2,
    row: 0,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true } },
  },
  { blockCode: 'L0081', col: 2, row: 1, defaultTier: 'Regular', slotOverrides: { C: { hasTree: true } } },
  { blockCode: 'L0082', col: 2, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0083', col: 2, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0084', col: 2, row: 4, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0085', col: 2, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0086', col: 2, row: 6, defaultTier: 'Premium', slotOverrides: { G: { hasTree: true } } },
  { blockCode: 'L0087', col: 2, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0088', col: 2, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0089', col: 2, row: 9, defaultTier: 'Premium', slotOverrides: { O: { hasTree: true }, S: { hasTree: true } } },

  // Column 3 (L0070–L0079)
  {
    blockCode: 'L0070',
    col: 3,
    row: 0,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, H: { hasTree: true } },
  },
  { blockCode: 'L0071', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0072', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0073', col: 3, row: 3, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0074', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0075', col: 3, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0076', col: 3, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0077', col: 3, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0078', col: 3, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0079', col: 3, row: 9, defaultTier: 'Premium', slotOverrides: { N: { hasTree: true }, R: { hasTree: true } } },

  // Column 4 (L0060–L0069)
  {
    blockCode: 'L0060',
    col: 4,
    row: 0,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  { blockCode: 'L0061', col: 4, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0062', col: 4, row: 2, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0063', col: 4, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0064', col: 4, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0065', col: 4, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0066', col: 4, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0067', col: 4, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0068', col: 4, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0069', col: 4, row: 9, defaultTier: 'Premium', slotOverrides: { M: { hasTree: true }, T: { hasTree: true } } },

  // Column 5 (L0050–L0059, curving along Carnation Avenue from L0056 down)
  {
    blockCode: 'L0050',
    col: 5,
    row: 0,
    gridRows: 1,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, J: { hasTree: true } },
  },
  { blockCode: 'L0051', col: 5, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0052', col: 5, row: 2, defaultTier: 'Premium', slotOverrides: { H: { hasTree: true } } },
  { blockCode: 'L0053', col: 5, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0054', col: 5, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0055', col: 5, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0056',
    col: 5,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'T'),
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true }, S: { hasTree: true } },
  },
  {
    blockCode: 'L0057',
    col: 5,
    row: 7,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0058',
    col: 5,
    row: 8,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0059',
    col: 5,
    row: 9,
    activeSlots: ['A', 'B'],
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true } },
  },

  // Column 6 (Rightmost along upper Carnation Avenue: L0045–L0049)
  {
    blockCode: 'L0045',
    col: 6,
    row: 1,
    activeSlots: ['A', 'B', 'C', 'K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true } },
  },
  {
    blockCode: 'L0046',
    col: 6,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { M: { hasTree: true } },
  },
  {
    blockCode: 'L0047',
    col: 6,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'K', 'L', 'M'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0048',
    col: 6,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { L: { hasTree: true } },
  },
  {
    blockCode: 'L0049',
    col: 6,
    row: 5,
    activeSlots: ['A', 'B', 'K'],
    defaultTier: 'Special Premium',
    slotOverrides: { K: { hasTree: true } },
  },
]

export const MEMORY_LAWNS_2_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-memory-lawns-2-${spec.blockCode.toLowerCase()}`,
    sectionId: 'memory-lawns-2',
    blockCode: spec.blockCode,
    gridRows: spec.gridRows ?? 2,
    gridCols: 10,
    cornerCoords: [
      svgToLeaflet(x1, yTop),
      svgToLeaflet(x2, yTop),
      svgToLeaflet(x2, yBot),
      svgToLeaflet(x1, yBot),
    ],
    activeSlots: spec.activeSlots ?? ALL_20_SLOTS,
    defaultType: 'Lawn Lot',
    defaultTier: tier,
    defaultPrice: spec.defaultPrice ?? PRICE_BY_TIER[tier],
    dimensions: '1.0m × 2.5m',
    ...(spec.slotOverrides ? { slotOverrides: spec.slotOverrides } : {}),
  }
})
