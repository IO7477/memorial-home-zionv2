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

// 12 vertical block rows (top 2.00m Pathwalk -> bottom Hydrangea Road)
const ROW_Y = [162, 230, 298, 366, 434, 502, 570, 638, 706, 774, 842, 910, 978] as const

// 7 columns (left -> right)
const COL_X = {
  1: [124, 238] as const, // L0296–L0301
  2: [238, 352] as const, // L0302, L0304..L0307, L0309..L0315
  3: [352, 466] as const, // L0316..L0322, L0324..L0328
  4: [466, 580] as const, // L0329..L0340
  5: [580, 694] as const, // L0341..L0352
  6: [694, 808] as const, // L0353..L0364
  7: [808, 922] as const, // L0365..L0376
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
  // Column 1 (Outer Left Curve along Carnation Ave & Orchid Rd: L0296–L0301)
  {
    blockCode: 'L0296',
    col: 1,
    row: 3,
    activeSlots: ['T'],
    defaultTier: 'Special Premium',
    slotOverrides: { T: { hasTree: true } },
  },
  {
    blockCode: 'L0297',
    col: 1,
    row: 4,
    activeSlots: ['I', 'J', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { I: { hasTree: true } },
  },
  {
    blockCode: 'L0298',
    col: 1,
    row: 5,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true }, N: { hasTree: true } },
  },
  {
    blockCode: 'L0299',
    col: 1,
    row: 6,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K'),
    defaultTier: 'Special Premium',
    slotOverrides: { A: { hasTree: true }, L: { hasTree: true } },
  },
  {
    blockCode: 'L0300',
    col: 1,
    row: 7,
    activeSlots: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { D: { hasTree: true }, O: { hasTree: true } },
  },
  {
    blockCode: 'L0301',
    col: 1,
    row: 8,
    activeSlots: ['H', 'I', 'J', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { S: { hasTree: true } },
  },

  // Column 2 (L0302, L0304..L0307, L0309..L0315 — note L0303 & L0308 omitted in surveyor sequence)
  {
    blockCode: 'L0302',
    col: 2,
    row: 0,
    activeSlots: ['T'],
    defaultTier: 'Special Premium',
    slotOverrides: { T: { hasTree: true } },
  },
  {
    blockCode: 'L0304',
    col: 2,
    row: 1,
    activeSlots: ['H', 'I', 'J', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { H: { hasTree: true } },
  },
  {
    blockCode: 'L0305',
    col: 2,
    row: 2,
    activeSlots: ['E', 'F', 'G', 'H', 'I', 'J', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { E: { hasTree: true } },
  },
  {
    blockCode: 'L0306',
    col: 2,
    row: 3,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'A'),
    defaultTier: 'Special Premium',
    slotOverrides: { K: { hasTree: true } },
  },
  { blockCode: 'L0307', col: 2, row: 4, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0309', col: 2, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0310', col: 2, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0311', col: 2, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0312', col: 2, row: 8, defaultTier: 'Premium', slotOverrides: { A: { hasTree: true } } },
  {
    blockCode: 'L0313',
    col: 2,
    row: 9,
    activeSlots: ALL_20_SLOTS.filter((slot) => slot !== 'K'),
    defaultTier: 'Special Premium',
    slotOverrides: { L: { hasTree: true } },
  },
  {
    blockCode: 'L0314',
    col: 2,
    row: 10,
    activeSlots: ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { C: { hasTree: true }, N: { hasTree: true } },
  },
  {
    blockCode: 'L0315',
    col: 2,
    row: 11,
    activeSlots: ['F', 'G', 'H', 'I', 'J', 'P', 'Q', 'R', 'S', 'T'],
    defaultTier: 'Special Premium',
    slotOverrides: { P: { hasTree: true }, S: { hasTree: true } },
  },

  // Column 3 (L0316..L0322, L0324..L0328 — note L0323 omitted in surveyor sequence)
  { blockCode: 'L0316', col: 3, row: 0, defaultTier: 'Premium', slotOverrides: { C: { hasTree: true } } },
  { blockCode: 'L0317', col: 3, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0318', col: 3, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0319', col: 3, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0320', col: 3, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0321', col: 3, row: 5, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0322', col: 3, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0324', col: 3, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0325', col: 3, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0326', col: 3, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0327', col: 3, row: 10, defaultTier: 'Regular' },
  { blockCode: 'L0328', col: 3, row: 11, defaultTier: 'Special Premium', slotOverrides: { M: { hasTree: true }, R: { hasTree: true } } },

  // Column 4 (L0329..L0340)
  { blockCode: 'L0329', col: 4, row: 0, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0330', col: 4, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0331', col: 4, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0332', col: 4, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0333', col: 4, row: 4, defaultTier: 'Premium', slotOverrides: { G: { hasTree: true } } },
  { blockCode: 'L0334', col: 4, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0335', col: 4, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0336', col: 4, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0337', col: 4, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0338', col: 4, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0339', col: 4, row: 10, defaultTier: 'Regular' },
  { blockCode: 'L0340', col: 4, row: 11, defaultTier: 'Special Premium', slotOverrides: { L: { hasTree: true }, Q: { hasTree: true } } },

  // Column 5 (L0341..L0352)
  { blockCode: 'L0341', col: 5, row: 0, defaultTier: 'Premium', slotOverrides: { D: { hasTree: true } } },
  { blockCode: 'L0342', col: 5, row: 1, defaultTier: 'Premium', slotOverrides: { I: { hasTree: true } } },
  { blockCode: 'L0343', col: 5, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0344', col: 5, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0345', col: 5, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0346', col: 5, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0347', col: 5, row: 6, defaultTier: 'Premium', slotOverrides: { B: { hasTree: true } } },
  { blockCode: 'L0348', col: 5, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0349', col: 5, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0350', col: 5, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0351', col: 5, row: 10, defaultTier: 'Regular' },
  { blockCode: 'L0352', col: 5, row: 11, defaultTier: 'Special Premium', slotOverrides: { N: { hasTree: true }, T: { hasTree: true } } },

  // Column 6 (L0353..L0364)
  { blockCode: 'L0353', col: 6, row: 0, defaultTier: 'Premium', slotOverrides: { H: { hasTree: true } } },
  { blockCode: 'L0354', col: 6, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0355', col: 6, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0356', col: 6, row: 3, defaultTier: 'Regular' },
  { blockCode: 'L0357', col: 6, row: 4, defaultTier: 'Premium', slotOverrides: { E: { hasTree: true } } },
  { blockCode: 'L0358', col: 6, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0359', col: 6, row: 6, defaultTier: 'Regular' },
  { blockCode: 'L0360', col: 6, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0361', col: 6, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0362', col: 6, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0363', col: 6, row: 10, defaultTier: 'Regular' },
  { blockCode: 'L0364', col: 6, row: 11, defaultTier: 'Special Premium', slotOverrides: { M: { hasTree: true }, S: { hasTree: true } } },

  // Column 7 (Rightmost along Eastern Boundary: L0365..L0376)
  { blockCode: 'L0365', col: 7, row: 0, defaultTier: 'Premium', slotOverrides: { B: { hasTree: true } } },
  { blockCode: 'L0366', col: 7, row: 1, defaultTier: 'Regular' },
  { blockCode: 'L0367', col: 7, row: 2, defaultTier: 'Regular' },
  { blockCode: 'L0368', col: 7, row: 3, defaultTier: 'Regular', slotOverrides: { J: { hasTree: true } } },
  { blockCode: 'L0369', col: 7, row: 4, defaultTier: 'Regular' },
  { blockCode: 'L0370', col: 7, row: 5, defaultTier: 'Regular' },
  { blockCode: 'L0371', col: 7, row: 6, defaultTier: 'Premium', slotOverrides: { F: { hasTree: true } } },
  { blockCode: 'L0372', col: 7, row: 7, defaultTier: 'Regular' },
  { blockCode: 'L0373', col: 7, row: 8, defaultTier: 'Regular' },
  { blockCode: 'L0374', col: 7, row: 9, defaultTier: 'Regular' },
  { blockCode: 'L0375', col: 7, row: 10, defaultTier: 'Regular' },
  { blockCode: 'L0376', col: 7, row: 11, defaultTier: 'Special Premium', slotOverrides: { O: { hasTree: true }, T: { hasTree: true } } },
]

export const MEMORY_LAWNS_5_BLOCKS: LotBlock[] = SPECS.map((spec) => {
  const [x1, x2] = COL_X[spec.col]
  const yTop = ROW_Y[spec.row]
  const yBot = ROW_Y[spec.row + 1]
  const tier = spec.defaultTier ?? 'Regular'

  return {
    id: `blk-memory-lawns-5-${spec.blockCode.toLowerCase()}`,
    sectionId: 'memory-lawns-5',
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
