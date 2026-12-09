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

// Vertical row boundaries (rows 0..7, top -> bottom)
const ROW_Y = [122, 172, 222, 272, 322, 372, 422, 472, 522] as const

// Horizontal column boundaries [xLeft, xRight] across 9 columns (left -> right)
const COL_X = {
  9: [68, 164] as const, // L0203–L0205
  8: [164, 260] as const, // L0195–L0202
  7: [260, 356] as const, // L0187–L0194
  6: [356, 452] as const, // L0180–L0186
  5: [452, 548] as const, // L0173–L0179
  4: [548, 644] as const, // L0166–L0172
  3: [644, 740] as const, // L0159–L0165
  2: [740, 836] as const, // L0153–L0158
  1: [836, 932] as const, // L0150–L0152
} as const

interface BlockSpec {
  blockCode: string
  col: keyof typeof COL_X
  row: number
  gridRows?: number
  customBotY?: number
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
  // Column 9 (Top-left along angled 2.00m Pathwalk: L0203–L0205)
  {
    blockCode: 'L0203',
    col: 9,
    row: 0,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0204',
    col: 9,
    row: 1,
    activeSlots: ['H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0205',
    col: 9,
    row: 2,
    activeSlots: ['J'],
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true } },
  },

  // Column 8 (L0195–L0202)
  { blockCode: 'L0195', col: 8, row: 0, defaultTier: 'Premium', slotOverrides: { A: { hasTree: true } } },
  { blockCode: 'L0196', col: 8, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0197', col: 8, row: 2, defaultTier: 'Regular' },
  {
    blockCode: 'L0198',
    col: 8,
    row: 3,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K'),
    defaultTier: 'Premium',
    slotOverrides: { A: { hasTree: true } },
  },
  {
    blockCode: 'L0199',
    col: 8,
    row: 4,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, N: { hasTree: true } },
  },
  {
    blockCode: 'L0200',
    col: 8,
    row: 5,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { Q: { hasTree: true } },
  },
  {
    blockCode: 'L0201',
    col: 8,
    row: 6,
    activeSlots: ['H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { S: { hasTree: true } },
  },
  {
    blockCode: 'L0202',
    col: 8,
    row: 7,
    activeSlots: ['J'],
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true } },
  },

  // Column 7 (L0187–L0194)
  { blockCode: 'L0187', col: 7, row: 0, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0188', col: 7, row: 1, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0189', col: 7, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0190', col: 7, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0191', col: 7, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0192', col: 7, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0193',
    col: 7,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Special Premium',
    slotOverrides: { K: { hasTree: true }, R: { hasTree: true } },
  },
  {
    blockCode: 'L0194',
    col: 7,
    row: 7,
    activeSlots: ['A', 'B'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true } },
  },

  // Column 6 (L0180–L0186)
  { blockCode: 'L0180', col: 6, row: 0, defaultTier: 'Premium', slotOverrides: { C: { hasTree: true } } },
  { blockCode: 'L0181', col: 6, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0182', col: 6, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0183', col: 6, row: 3, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0184', col: 6, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0185', col: 6, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0186',
    col: 6,
    row: 6,
    gridRows: 1,
    customBotY: 447,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, G: { hasTree: true } },
  },

  // Column 5 (L0173–L0179)
  { blockCode: 'L0173', col: 5, row: 0, defaultTier: 'Premium', slotOverrides: { H: { hasTree: true } } },
  { blockCode: 'L0174', col: 5, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0175', col: 5, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0176', col: 5, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0177', col: 5, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0178', col: 5, row: 5, defaultTier: 'Premium', slotOverrides: { I: { hasTree: true } } },
  {
    blockCode: 'L0179',
    col: 5,
    row: 6,
    gridRows: 1,
    customBotY: 447,
    activeSlots: ALL_10_SLOTS,
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true }, I: { hasTree: true } },
  },

  // Column 4 (L0166–L0172)
  { blockCode: 'L0166', col: 4, row: 0, defaultTier: 'Premium', slotOverrides: { B: { hasTree: true } } },
  { blockCode: 'L0167', col: 4, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0168', col: 4, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0169', col: 4, row: 3, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0170', col: 4, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0171', col: 4, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0172',
    col: 4,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, T: { hasTree: true } },
  },

  // Column 3 (L0159–L0165)
  { blockCode: 'L0159', col: 3, row: 0, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0160', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0161', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0162', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0163', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0164', col: 3, row: 5, defaultTier: 'Premium', slotOverrides: { R: { hasTree: true } } },
  {
    blockCode: 'L0165',
    col: 3,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true }, P: { hasTree: true } },
  },

  // Column 2 (L0153–L0158)
  { blockCode: 'L0153', col: 2, row: 0, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0154', col: 2, row: 1, defaultTier: 'Regular' },
  {
    blockCode: 'L0155',
    col: 2,
    row: 2,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'T'),
    defaultTier: 'Special Premium',
    slotOverrides: { S: { hasTree: true } },
  },
  {
    blockCode: 'L0156',
    col: 2,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0157',
    col: 2,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0158',
    col: 2,
    row: 5,
    activeSlots: ['A'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true } },
  },

  // Column 1 (Rightmost along Carnation Avenue: L0150–L0152)
  {
    blockCode: 'L0150',
    col: 1,
    row: 0,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'K', 'L', 'M', 'N', 'O', 'P'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0151',
    col: 1,
    row: 1,
    activeSlots: ['A', 'B', 'C', 'D', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true } },
  },
  {
    blockCode: 'L0152',
    col: 1,
    row: 2,
    activeSlots: ['A'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true } },
  },
]

export const MEMORY_LAWNS_4_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = spec.customBotY ?? ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-memory-lawns-4-${spec.blockCode.toLowerCase()}`,
    sectionId: 'memory-lawns-4',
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
