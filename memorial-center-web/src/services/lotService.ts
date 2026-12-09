import type { Lot, LotPatch } from '../types/schemas'
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorage } from './storage'

const EMPTY_LOTS: Lot[] = []
let cachedLotsRef: Lot[] | null = null
let cachedLotsBySection = new Map<string, Lot[]>()

function getLotsBySectionIndex(lots: Lot[]): Map<string, Lot[]> {
  if (cachedLotsRef === lots) {
    return cachedLotsBySection
  }
  const index = new Map<string, Lot[]>()
  for (const lot of lots) {
    const bucket = index.get(lot.sectionId)
    if (bucket) {
      bucket.push(lot)
    } else {
      index.set(lot.sectionId, [lot])
    }
  }
  cachedLotsRef = lots
  cachedLotsBySection = index
  return index
}

export const lotService = {
  async getAll(): Promise<Lot[]> {
    await simulateLatency()
    return readStorage<Lot[]>(STORAGE_KEYS.lots)
  },

  async getBySection(sectionId: string): Promise<Lot[]> {
    await simulateLatency()
    const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
    return getLotsBySectionIndex(lots).get(sectionId) ?? EMPTY_LOTS
  },

  async getById(id: string): Promise<Lot | undefined> {
    await simulateLatency()
    const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
    return lots.find((lot) => lot.id === id)
  },

  async update(id: string, patch: LotPatch): Promise<Lot> {
    await simulateLatency()
    const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
    const index = lots.findIndex((lot) => lot.id === id)
    if (index === -1) {
      throw new Error(`Lot with id "${id}" not found.`)
    }

    const updated: Lot = {
      ...lots[index],
      ...patch,
      id: lots[index].id,
    }
    const nextLots = [...lots]
    nextLots[index] = updated
    writeStorage(STORAGE_KEYS.lots, nextLots)
    return updated
  },
}
