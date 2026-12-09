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

// 4 columns left -> right; Col 4 trims right 2 columns (I,J / S,T) to leave 2.00m Pathwalk clear
const COL_X = {
  1: [204, 344] as const, // L0377–L0381
  2: [344, 484] as const, // L0382–L0388
  3: [484, 624] as const, // L0389–L0396
  4: [624, 764] as const, // L0397–L0404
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
  // Column 1 (Outer West Arc along Orchid Road: L0377–L0381)
  {
    blockCode: 'L0377',
    col: 1,
    row: 3,
    activeSlots: ['I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { I: { hasTree: true }, S: { hasTree: true } },
  },
  {
    blockCode: 'L0378',
    col: 1,
    row: 4,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true } },
  },
  {
    blockCode: 'L0379',
    col: 1,
    row: 5,
    activeSlots: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true }, M: { hasTree: true } },
  },
  {
    blockCode: 'L0380',
    col: 1,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'A' && slot !== 'B'),
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, K: { hasTree: true } },
  },
  {
    blockCode: 'L0381',
    col: 1,
    row: 7,
    defaultTier: 'Premium',
    slotOverrides: { L: { hasTree: true }, Q: { hasTree: true } },
  },

  // Column 2 (L0382–L0388)
  {
    blockCode: 'L0382',
    col: 2,
    row: 1,
    activeSlots: ['R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { R: { hasTree: true } },
  },
  {
    blockCode: 'L0383',
    col: 2,
    row: 2,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true }, K: { hasTree: true } },
  },
  { blockCode: 'L0384', col: 2, row: 3, defaultTier: 'Regular', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0385', col: 2, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0386', col: 2, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0387', col: 2, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0388', col: 2, row: 7, defaultTier: 'Premium', slotOverrides: { O: { hasTree: true }, S: { hasTree: true } } },

  // Column 3 (L0389–L0396)
  {
    blockCode: 'L0389',
    col: 3,
    row: 0,
    activeSlots: ['R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { R: { hasTree: true } },
  },
  {
    blockCode: 'L0390',
    col: 3,
    row: 1,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'A'),
    defaultTier: 'Special Premium',
    slotOverrides: { B: { hasTree: true }, K: { hasTree: true } },
  },
  { blockCode: 'L0391', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0392', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0393', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0394', col: 3, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0395', col: 3, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0396', col: 3, row: 7, defaultTier: 'Premium', slotOverrides: { N: { hasTree: true }, R: { hasTree: true } } },

  // Column 4 (Along 2.00m Pathwalk facing Page 09, clearing Roundabout at bottom-right: L0397–L0404)
  {
    blockCode: 'L0397',
    col: 4,
    row: 0,
    activeSlots: ['K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Special Premium',
    slotOverrides: { K: { hasTree: true }, R: { hasTree: true } },
  },
  {
    blockCode: 'L0398',
    col: 4,
    row: 1,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0399',
    col: 4,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0400',
    col: 4,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { R: { hasTree: true } },
  },
  {
    blockCode: 'L0401',
    col: 4,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0402',
    col: 4,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0403',
    col: 4,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0404',
    col: 4,
    row: 7,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'K', 'L'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true }, L: { hasTree: true } },
  },
]

export const ETERNAL_LAWNS_2_WEST_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-eternal-lawns-2-west-${spec.blockCode.toLowerCase()}`,
    sectionId: 'eternal-lawns-2-west',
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
