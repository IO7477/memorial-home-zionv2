import type {
  CoordinatePair,
  LotBlock,
  LotSlotOverride,
} from '../../types/schemas'

const SVG_H = 620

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

const BLOCK_CODES = [
  'P0031',
  'P0032',
  'P0033',
  'P0034',
  'P0035',
  'P0036',
  'P0037',
  'P0038',
] as const

const START_X = 188
const BLOCK_W = 84
const Y_TOP = 176
const Y_BOT = 320

const TREE_OVERRIDES: Partial<Record<string, Record<string, LotSlotOverride>>> = {
  P0031: { A: { hasTree: true }, M: { hasTree: true } },
  P0034: { R: { hasTree: true } },
  P0038: { F: { hasTree: true }, R: { hasTree: true } },
}

export const PLAZA_OF_HOPE_1_BLOCKS: LotBlock[] = BLOCK_CODES.map((blockCode, idx) => {
  const x1 = START_X + idx * BLOCK_W
  const x2 = x1 + BLOCK_W
  const overrides = TREE_OVERRIDES[blockCode]

  return {
    id: `blk-plaza-of-hope-1-${blockCode.toLowerCase()}`,
    sectionId: 'plaza-of-hope-1',
    blockCode,
    gridRows: 3,
    gridCols: 6,
    cornerCoords: [
      svgToLeaflet(x1, Y_TOP),
      svgToLeaflet(x2, Y_TOP),
      svgToLeaflet(x2, Y_BOT),
      svgToLeaflet(x1, Y_BOT),
    ],
    activeSlots: SLOTS_18,
    defaultType: 'Family Estate',
    defaultTier: 'Special Premium',
    defaultPrice: 420000,
    dimensions: '4.0m × 4.0m',
    ...(overrides ? { slotOverrides: overrides } : {}),
  }
})
