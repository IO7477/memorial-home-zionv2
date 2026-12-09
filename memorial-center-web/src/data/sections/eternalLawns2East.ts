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

// 8 vertical block rows (top -> bottom)
const ROW_Y = [180, 240, 300, 360, 420, 480, 540, 600, 660] as const

// 4 columns left -> right; Col 1 trims left 2 columns (A,B / K,L) to leave 2.00m Pathwalk clear
const COL_X = {
  1: [236, 376] as const, // L0405–L0412
  2: [376, 516] as const, // L0413–L0420
  3: [516, 656] as const, // L0421–L0427
  4: [656, 796] as const, // L0428–L0432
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
  // Column 1 (Along 2.00m Pathwalk facing Page 08, clearing Roundabout at bottom-left: L0405–L0412)
  {
    blockCode: 'L0405',
    col: 1,
    row: 0,
    activeSlots: ['M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { M: { hasTree: true }, T: { hasTree: true } },
  },
  {
    blockCode: 'L0406',
    col: 1,
    row: 1,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { C: { hasTree: true } },
  },
  {
    blockCode: 'L0407',
    col: 1,
    row: 2,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0408',
    col: 1,
    row: 3,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { M: { hasTree: true } },
  },
  {
    blockCode: 'L0409',
    col: 1,
    row: 4,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0410',
    col: 1,
    row: 5,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
    slotOverrides: { C: { hasTree: true } },
  },
  {
    blockCode: 'L0411',
    col: 1,
    row: 6,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0412',
    col: 1,
    row: 7,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true }, S: { hasTree: true } },
  },

  // Column 2 (L0413–L0420)
  {
    blockCode: 'L0413',
    col: 2,
    row: 0,
    activeSlots: ['K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { M: { hasTree: true } },
  },
  {
    blockCode: 'L0414',
    col: 2,
    row: 1,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'J'),
    defaultTier: 'Special Premium',
    slotOverrides: { I: { hasTree: true }, T: { hasTree: true } },
  },
  { blockCode: 'L0415', col: 2, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0416', col: 2, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0417', col: 2, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0418', col: 2, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0419', col: 2, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0420', col: 2, row: 7, defaultTier: 'Premium', slotOverrides: { L: { hasTree: true }, Q: { hasTree: true } } },

  // Column 3 (L0421–L0427)
  {
    blockCode: 'L0421',
    col: 3,
    row: 1,
    activeSlots: ['K', 'L', 'M'],
    defaultTier: 'Special Premium',
    slotOverrides: { M: { hasTree: true } },
  },
  {
    blockCode: 'L0422',
    col: 3,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true }, T: { hasTree: true } },
  },
  { blockCode: 'L0423', col: 3, row: 3, defaultTier: 'Regular', slotOverrides: { G: { hasTree: true } } },
  { blockCode: 'L0424', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0425', col: 3, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0426', col: 3, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0427', col: 3, row: 7, defaultTier: 'Premium', slotOverrides: { M: { hasTree: true }, R: { hasTree: true } } },

  // Column 4 (Outer East Arc along Orchid Road: L0428–L0432)
  {
    blockCode: 'L0428',
    col: 4,
    row: 3,
    activeSlots: ['A', 'B', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, L: { hasTree: true } },
  },
  {
    blockCode: 'L0429',
    col: 4,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'K', 'L', 'M', 'N', 'O'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0430',
    col: 4,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Special Premium',
    slotOverrides: { G: { hasTree: true }, R: { hasTree: true } },
  },
  {
    blockCode: 'L0431',
    col: 4,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'I' && slot !== 'J'),
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true }, T: { hasTree: true } },
  },
  {
    blockCode: 'L0432',
    col: 4,
    row: 7,
    defaultTier: 'Premium',
    slotOverrides: { J: { hasTree: true }, T: { hasTree: true } },
  },
]

export const ETERNAL_LAWNS_2_EAST_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-eternal-lawns-2-east-${spec.blockCode.toLowerCase()}`,
    sectionId: 'eternal-lawns-2-east',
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
