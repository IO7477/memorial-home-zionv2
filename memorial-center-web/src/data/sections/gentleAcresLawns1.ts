import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const SVG_H = 1260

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

// 15 vertical block rows (top Chrysanthemum Lane -> bottom Orchid Rd / Calla Lily Rd)
const ROW_Y = [
  192, 250, 308, 366, 424, 482, 540, 598,
  656, 714, 772, 830, 888, 946, 1004, 1062,
] as const

// 6 columns (left -> right)
const COL_X = {
  1: [176, 292] as const, // L0562–L0569
  2: [292, 408] as const, // L0570–L0577
  3: [408, 524] as const, // L0578–L0586
  4: [524, 640] as const, // L0587–L0597
  5: [640, 756] as const, // L0598–L0611
  6: [756, 872] as const, // L0613–L0626, L0612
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
  // Column 1 (Leftmost along Hydrangea Road: L0562–L0569)
  {
    blockCode: 'L0562',
    col: 1,
    row: 0,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0563',
    col: 1,
    row: 1,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0564',
    col: 1,
    row: 2,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0565',
    col: 1,
    row: 3,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { O: { hasTree: true } },
  },
  {
    blockCode: 'L0566',
    col: 1,
    row: 4,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0567',
    col: 1,
    row: 5,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0568',
    col: 1,
    row: 6,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
  },
  {
    blockCode: 'L0569',
    col: 1,
    row: 7,
    activeSlots: ['F', 'G', 'H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true }, J: { hasTree: true } },
  },

  // Column 2 (L0570–L0577)
  { blockCode: 'L0570', col: 2, row: 0, defaultTier: 'Special Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0571', col: 2, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0572', col: 2, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0573', col: 2, row: 3, defaultTier: 'Premium', slotOverrides: { G: { hasTree: true } } },
  { blockCode: 'L0574', col: 2, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0575', col: 2, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0576', col: 2, row: 6, defaultTier: 'Regular' },
  {
    blockCode: 'L0577',
    col: 2,
    row: 7,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { Q: { hasTree: true }, T: { hasTree: true } },
  },

  // Column 3 (L0578–L0586)
  { blockCode: 'L0578', col: 3, row: 0, defaultTier: 'Special Premium', slotOverrides: { C: { hasTree: true } } },
  { blockCode: 'L0579', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0580', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0581', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0582', col: 3, row: 4, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0583', col: 3, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0584', col: 3, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0585', col: 3, row: 7, defaultTier: 'Premium', slotOverrides: { N: { hasTree: true } } },
  {
    blockCode: 'L0586',
    col: 3,
    row: 8,
    activeSlots: ['D', 'E', 'F', 'G', 'H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true }, J: { hasTree: true } },
  },

  // Column 4 (L0587–L0597)
  { blockCode: 'L0587', col: 4, row: 0, defaultTier: 'Special Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0588', col: 4, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0589', col: 4, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0590', col: 4, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0591', col: 4, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0592', col: 4, row: 5, defaultTier: 'Premium', slotOverrides: { H: { hasTree: true } } },
  { blockCode: 'L0593', col: 4, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0594', col: 4, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0595', col: 4, row: 8, defaultTier: 'Premium', slotOverrides: { M: { hasTree: true } } },
  {
    blockCode: 'L0596',
    col: 4,
    row: 9,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, R: { hasTree: true } },
  },
  {
    blockCode: 'L0597',
    col: 4,
    row: 10,
    activeSlots: ['J'],
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true } },
  },

  // Column 5 (L0598–L0611)
  { blockCode: 'L0598', col: 5, row: 0, defaultTier: 'Special Premium', slotOverrides: { B: { hasTree: true } } },
  { blockCode: 'L0599', col: 5, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0600', col: 5, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0601', col: 5, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0602', col: 5, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0603', col: 5, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0604', col: 5, row: 6, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0605', col: 5, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0606', col: 5, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0607', col: 5, row: 9, defaultTier: 'Premium', slotOverrides: { L: { hasTree: true } } },
  {
    blockCode: 'L0608',
    col: 5,
    row: 10,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K'),
    defaultTier: 'Special Premium',
    slotOverrides: { L: { hasTree: true } },
  },
  {
    blockCode: 'L0609',
    col: 5,
    row: 11,
    activeSlots: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0610',
    col: 5,
    row: 12,
    activeSlots: ['H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0611',
    col: 5,
    row: 13,
    activeSlots: ['J'],
    defaultTier: 'Special Premium',
    slotOverrides: { J: { hasTree: true } },
  },

  // Column 6 (Rightmost along 2.00m Pathwalk: L0613–L0626 & L0612 at bottom tip)
  {
    blockCode: 'L0613',
    col: 6,
    row: 0,
    activeSlots: ['A', 'B', 'C', 'K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, C: { hasTree: true } },
  },
  {
    blockCode: 'L0614',
    col: 6,
    row: 1,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0615',
    col: 6,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0616',
    col: 6,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { O: { hasTree: true } },
  },
  {
    blockCode: 'L0617',
    col: 6,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0618',
    col: 6,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0619',
    col: 6,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0620',
    col: 6,
    row: 7,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { O: { hasTree: true } },
  },
  {
    blockCode: 'L0621',
    col: 6,
    row: 8,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0622',
    col: 6,
    row: 9,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0623',
    col: 6,
    row: 10,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0624',
    col: 6,
    row: 11,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
    slotOverrides: { O: { hasTree: true } },
  },
  {
    blockCode: 'L0625',
    col: 6,
    row: 12,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0626',
    col: 6,
    row: 13,
    activeSlots: ['B', 'C', 'D', 'E', 'M', 'N', 'O'],
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, O: { hasTree: true } },
  },
  {
    blockCode: 'L0612',
    col: 6,
    row: 14,
    activeSlots: ['D', 'E'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true } },
  },
]

export const GENTLE_ACRES_LAWNS_1_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-gentle-acres-lawns-1-${spec.blockCode.toLowerCase()}`,
    sectionId: 'gentle-acres-lawns-1',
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
