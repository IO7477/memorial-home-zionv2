import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
  LotTier,
} from '../../types/schemas'

const SVG_H = 640

function svgToLeaflet(svgX: number, svgY: number): CoordinatePair {
  return [
    Math.round((SVG_H - svgY) * 100) / 100,
    Math.round(svgX * 100) / 100,
  ]
}

const SLOTS_18 = [
  'A', 'B', 'C', 'D', 'E', 'F',
  'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R',
]

// Upper row (even P0002..P0030): y=200..280; Lower row (odd P0001..P0029): y=280..360
const UPPER_CODES = [
  'P0002', 'P0004', 'P0006', 'P0008', 'P0010',
  'P0012', 'P0014', 'P0016', 'P0018', 'P0020',
  'P0022', 'P0024', 'P0026', 'P0028', 'P0030',
] as const

const LOWER_CODES = [
  'P0001', 'P0003', 'P0005', 'P0007', 'P0009',
  'P0011', 'P0013', 'P0015', 'P0017', 'P0019',
  'P0021', 'P0023', 'P0025', 'P0027', 'P0029',
] as const

const COL_WIDTH = 50
const START_X = 128

const SPECIAL_PREMIUM_SET = new Set<string>([
  'P0001', 'P0002', 'P0003', 'P0005', 'P0007', 'P0009',
  'P0011', 'P0013', 'P0015', 'P0017', 'P0019', 'P0021',
  'P0023', 'P0025', 'P0027', 'P0029', 'P0030',
])

const TREE_OVERRIDES: Partial<Record<string, Record<string, LotSlotOverride>>> = {
  P0001: { M: { hasTree: true } },
  P0002: { A: { hasTree: true } },
  P0008: { B: { hasTree: true } },
  P0015: { R: { hasTree: true } },
  P0022: { F: { hasTree: true } },
  P0029: { N: { hasTree: true } },
  P0030: { F: { hasTree: true } },
}

function buildEstateBlock(
  blockCode: string,
  colIndex: number,
  yTop: number,
  yBot: number,
): LotBlock {
  const x1 = START_X + colIndex * COL_WIDTH
  const x2 = x1 + COL_WIDTH
  const tier: LotTier = SPECIAL_PREMIUM_SET.has(blockCode)
    ? 'Special Premium'
    : 'Premium'
  const overrides = TREE_OVERRIDES[blockCode]

  return {
    id: `blk-plaza-of-dignity-1-${blockCode.toLowerCase()}`,
    sectionId: 'plaza-of-dignity-1',
    blockCode,
    gridRows: 3,
    gridCols: 6,
    cornerCoords: [
      svgToLeaflet(x1, yTop),
      svgToLeaflet(x2, yTop),
      svgToLeaflet(x2, yBot),
      svgToLeaflet(x1, yBot),
    ],
    activeSlots: SLOTS_18,
    defaultType: 'Family Estate',
    defaultTier: tier,
    defaultPrice: tier === 'Special Premium' ? 420000 : 360000,
    dimensions: '4.0m × 4.0m',
    ...(overrides ? { slotOverrides: overrides } : {}),
  }
}

export const PLAZA_OF_DIGNITY_1_BLOCKS: LotBlock[] = [
  ...LOWER_CODES.map((code, idx) => buildEstateBlock(code, idx, 280, 360)),
  ...UPPER_CODES.map((code, idx) => buildEstateBlock(code, idx, 200, 280)),
]
