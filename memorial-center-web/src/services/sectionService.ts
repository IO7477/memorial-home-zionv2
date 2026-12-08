import type { ParkSection } from '../types/schemas'
import { readStorage, simulateLatency, STORAGE_KEYS } from './storage'

export const sectionService = {
  async getAll(): Promise<ParkSection[]> {
    await simulateLatency()
    return readStorage<ParkSection[]>(STORAGE_KEYS.sections)
  },

  async getById(id: string): Promise<ParkSection | undefined> {
    await simulateLatency()
    const sections = readStorage<ParkSection[]>(STORAGE_KEYS.sections)
    return sections.find((section) => section.id === id)
  },
}
