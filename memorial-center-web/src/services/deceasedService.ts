import type {
  CreateDeceasedInput,
  DeceasedPatch,
  DeceasedRecord,
} from '../types/schemas'
import {
  generateId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage'

export const deceasedService = {
  async getAll(): Promise<DeceasedRecord[]> {
    await simulateLatency()
    return readStorage<DeceasedRecord[]>(STORAGE_KEYS.deceased)
  },

  async create(data: CreateDeceasedInput): Promise<DeceasedRecord> {
    await simulateLatency()
    const records = readStorage<DeceasedRecord[]>(STORAGE_KEYS.deceased)
    const created: DeceasedRecord = {
      ...data,
      id: generateId('dec'),
    }
    writeStorage(STORAGE_KEYS.deceased, [created, ...records])
    return created
  },

  async update(id: string, patch: DeceasedPatch): Promise<DeceasedRecord> {
    await simulateLatency()
    const records = readStorage<DeceasedRecord[]>(STORAGE_KEYS.deceased)
    const index = records.findIndex((record) => record.id === id)
    if (index === -1) {
      throw new Error(`Deceased record with id "${id}" not found.`)
    }

    const updated: DeceasedRecord = {
      ...records[index],
      ...patch,
      id: records[index].id,
    }
    const nextRecords = [...records]
    nextRecords[index] = updated
    writeStorage(STORAGE_KEYS.deceased, nextRecords)
    return updated
  },

  async remove(id: string): Promise<void> {
    await simulateLatency()
    const records = readStorage<DeceasedRecord[]>(STORAGE_KEYS.deceased)
    const nextRecords = records.filter((record) => record.id !== id)
    if (nextRecords.length === records.length) {
      throw new Error(`Deceased record with id "${id}" not found.`)
    }
    writeStorage(STORAGE_KEYS.deceased, nextRecords)
  },
}
