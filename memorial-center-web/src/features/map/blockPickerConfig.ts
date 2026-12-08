import type {
  CoordinatePair,
  LotBlock,
  LotTier,
  LotType,
} from '../../types/schemas'

export type GridPresetId = 'lawn-2x10' | 'estate-2x6' | 'estate-3x6'

export interface GridPreset {
  id: GridPresetId
  label: string
  gridRows: number
  gridCols: number
  defaultType: LotType
  defaultPrice: number
  dimensions: string
}

export const GRID_PRESETS: GridPreset[] = [
  {
    id: 'lawn-2x10',
    label: 'Lawn (2×10 · A–T)',
    gridRows: 2,
    gridCols: 10,
    defaultType: 'Lawn Lot',
    defaultPrice: 95000,
    dimensions: '1.0m × 2.5m',
  },
  {
    id: 'estate-2x6',
    label: 'Estate 12 (2×6 · A–L)',
    gridRows: 2,
    gridCols: 6,
    defaultType: 'Family Estate',
    defaultPrice: 360000,
    dimensions: '4.0m × 4.0m',
  },
  {
    id: 'estate-3x6',
    label: 'Estate 18 (3×6 · A–R)',
    gridRows: 3,
    gridCols: 6,
    defaultType: 'Family Estate',
    defaultPrice: 420000,
    dimensions: '4.0m × 4.0m',
  },
]

export interface BlockPickerDraft {
  presetId: GridPresetId
  blockCode: string
  gridRows: number
  gridCols: number
  activeSlots: string[]
  defaultType: LotType
  defaultTier: LotTier
  defaultPrice: number
  dimensions: string
}

export function getSlotsForGrid(rows: number, cols: number): string[] {
  const total = rows * cols
  return Array.from({ length: total }, (_, idx) => String.fromCharCode(65 + idx))
}

export function createDefaultBlockDraft(sectionId: string): BlockPickerDraft {
  const isEstateSection = sectionId.includes('estate') || sectionId.includes('plaza')
  const preset = isEstateSection ? GRID_PRESETS[1] : GRID_PRESETS[0]

  return {
    presetId: preset.id,
    blockCode: isEstateSection ? 'E0004' : 'L0005',
    gridRows: preset.gridRows,
    gridCols: preset.gridCols,
    activeSlots: getSlotsForGrid(preset.gridRows, preset.gridCols),
    defaultType: preset.defaultType,
    defaultTier: 'Regular',
    defaultPrice: preset.defaultPrice,
    dimensions: preset.dimensions,
  }
}

export function buildLotBlockFromDraft(
  sectionId: string,
  corners: CoordinatePair[],
  draft: BlockPickerDraft,
): LotBlock | null {
  if (corners.length !== 4 || draft.activeSlots.length === 0) {
    return null
  }

  const normalizedCode = draft.blockCode.trim().toUpperCase() || 'B0001'

  return {
    id: `blk-${sectionId}-${normalizedCode.toLowerCase()}`,
    sectionId,
    blockCode: normalizedCode,
    gridRows: draft.gridRows,
    gridCols: draft.gridCols,
    cornerCoords: [corners[0], corners[1], corners[2], corners[3]],
    activeSlots: [...draft.activeSlots],
    defaultType: draft.defaultType,
    defaultTier: draft.defaultTier,
    defaultPrice: Math.max(0, Number(draft.defaultPrice) || 0),
    dimensions: draft.dimensions.trim() || '1.0m × 2.5m',
  }
}
