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

// 4 columns left -> right; Col 4 trims right 2 columns (I,J / S,T) to leave 2.00m Pathwalk clear
const COL_X = {
  1: [204, 344] as const, // L0484–L0488
  2: [344, 484] as const, // L0477–L0483
  3: [484, 624] as const, // L0469–L0476
  4: [624, 764] as const, // L0461–L0468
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
  // Column 1 (Outer West Arc along Orchid Road & Gardenia Drive: L0484–L0488)
  {
    blockCode: 'L0484',
    col: 1,
    row: 0,
    defaultTier: 'Premium',
    slotOverrides: { A: { hasTree: true }, K: { hasTree: true } },
  },
  {
    blockCode: 'L0485',
    col: 1,
    row: 1,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K' && slot !== 'L'),
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, M: { hasTree: true } },
  },
  {
    blockCode: 'L0486',
    col: 1,
    row: 2,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, N: { hasTree: true } },
  },
  {
    blockCode: 'L0487',
    col: 1,
    row: 3,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { F: { hasTree: true } },
  },
  {
    blockCode: 'L0488',
    col: 1,
    row: 4,
    activeSlots: ['I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { I: { hasTree: true }, S: { hasTree: true } },
  },

  // Column 2 (L0477–L0483)
  { blockCode: 'L0477', col: 2, row: 0, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true }, I: { hasTree: true } } },
  { blockCode: 'L0478', col: 2, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0479', col: 2, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0480', col: 2, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0481', col: 2, row: 4, defaultTier: 'Regular', slotOverrides: { D: { hasTree: true } } },
  {
    blockCode: 'L0482',
    col: 2,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0483',
    col: 2,
    row: 6,
    activeSlots: ['H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },

  // Column 3 (L0469–L0476)
  { blockCode: 'L0469', col: 3, row: 0, defaultTier: 'Premium', slotOverrides: { C: { hasTree: true }, H: { hasTree: true } } },
  { blockCode: 'L0470', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0471', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0472', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0473', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0474', col: 3, row: 5, defaultTier: 'Regular' },
  {
    blockCode: 'L0475',
    col: 3,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K'),
    defaultTier: 'Special Premium',
    slotOverrides: { L: { hasTree: true }, T: { hasTree: true } },
  },
  {
    blockCode: 'L0476',
    col: 3,
    row: 7,
    activeSlots: ['H', 'I', 'J'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },

  // Column 4 (Along 2.00m Pathwalk facing Page 10, clearing Roundabout at top-right: L0461–L0468)
  {
    blockCode: 'L0461',
    col: 4,
    row: 0,
    activeSlots: ['A', 'B', 'K', 'L', 'M', 'N', 'O', 'P'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, P: { hasTree: true } },
  },
  {
    blockCode: 'L0462',
    col: 4,
    row: 1,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { R: { hasTree: true } },
  },
  {
    blockCode: 'L0463',
    col: 4,
    row: 2,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0464',
    col: 4,
    row: 3,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0465',
    col: 4,
    row: 4,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0466',
    col: 4,
    row: 5,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
    slotOverrides: { R: { hasTree: true } },
  },
  {
    blockCode: 'L0467',
    col: 4,
    row: 6,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
    defaultTier: 'Premium',
  },
  {
    blockCode: 'L0468',
    col: 4,
    row: 7,
    activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, H: { hasTree: true } },
  },
]

export const ETERNAL_LAWNS_4_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-eternal-lawns-4-${spec.blockCode.toLowerCase()}`,
    sectionId: 'eternal-lawns-4',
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
