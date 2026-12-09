import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const SVG_H = 840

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

// 8 vertical block rows (top pathwalk -> bottom outer arc)
const ROW_Y = [180, 240, 300, 360, 420, 480, 540, 600, 660] as const

// 4 columns left -> right; Col 1 trims left 2 columns (A,B / K,L) to leave 2.00m Pathwalk clear
const COL_X = {
  1: [236, 376] as const, // L0453–L0460
  2: [376, 516] as const, // L0445–L0452
  3: [516, 656] as const, // L0438–L0444
  4: [656, 796] as const, // L0433–L0437
} as const

interface BlockSpec {
  blockCode: string
  col: keyof typeof COL_X
  row: number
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
  // Column 1 (Along 2.00m Pathwalk facing Page 11, clearing Roundabout at top-left: L0453–L0460)
  {
    blockCode: 'L0453',
    col: 1,
    row: 0,
    activeSlots: ['I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { I: { hasTree: true }, O: { hasTree: true } },
  },
  {
    blockCode: 'L0454',
    col: 1,
    row: 1,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { C: { hasTree: true } },
  },
  {
    blockCode: 'L0455',
    col: 1,
    row: 2,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0456',
    col: 1,
    row: 3,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { M: { hasTree: true } },
  },
  {
    blockCode: 'L0457',
    col: 1,
    row: 4,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0458',
    col: 1,
    row: 5,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { C: { hasTree: true } },
  },
  {
    blockCode: 'L0459',
    col: 1,
    row: 6,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0460',
    col: 1,
    row: 7,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, J: { hasTree: true } },
  },

  // Column 2 (L0445–L0452)
  { blockCode: 'L0445', col: 2, row: 0, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true }, H: { hasTree: true } } },
  { blockCode: 'L0446', col: 2, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0447', col: 2, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0448', col: 2, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0449', col: 2, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0450', col: 2, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0451',
    col: 2,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'T'),
    defaultTier: 'Special Premium',
    slotOverrides: { S: { hasTree: true } },
  },
  {
    blockCode: 'L0452',
    col: 2,
    row: 7,
    activeSlots: ['A', 'B', 'C'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true } },
  },

  // Column 3 (L0438–L0444)
  { blockCode: 'L0438', col: 3, row: 0, defaultTier: 'Premium', slotOverrides: { B: { hasTree: true }, G: { hasTree: true } } },
  { blockCode: 'L0439', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0440', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0441', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0442', col: 3, row: 4, defaultTier: 'Regular', slotOverrides: { F: { hasTree: true } } },
  {
    blockCode: 'L0443',
    col: 3,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true }, O: { hasTree: true } },
  },
  {
    blockCode: 'L0444',
    col: 3,
    row: 6,
    activeSlots: ['A', 'B', 'C'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true } },
  },

  // Column 4 (Outer East Arc along Orchid Road & Calla Lily Road: L0433–L0437)
  {
    blockCode: 'L0433',
    col: 4,
    row: 0,
    defaultTier: 'Premium',
    slotOverrides: { I: { hasTree: true }, T: { hasTree: true } },
  },
  {
    blockCode: 'L0434',
    col: 4,
    row: 1,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'S' && slot !== 'T'),
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true }, R: { hasTree: true } },
  },
  {
    blockCode: 'L0435',
    col: 4,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true }, Q: { hasTree: true } },
  },
  {
    blockCode: 'L0436',
    col: 4,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0437',
    col: 4,
    row: 4,
    activeSlots: ['A', 'B', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, L: { hasTree: true } },
  },
]

export const ETERNAL_LAWNS_3_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-eternal-lawns-3-${spec.blockCode.toLowerCase()}`,
    sectionId: 'eternal-lawns-3',
    blockCode: spec.blockCode,
    gridRows: 2,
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
