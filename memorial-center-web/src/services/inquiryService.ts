import type { CreateInquiryInput, Inquiry, InquiryStatus, Lot } from '../types/schemas'
import {
  generateId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage'

export const inquiryService = {
  async getAll(): Promise<Inquiry[]> {
    await simulateLatency()
    return readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
  },

  async create(data: CreateInquiryInput): Promise<Inquiry> {
    await simulateLatency()
    const inquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
    const prefix = data.type === 'Hold Request' ? 'HR' : 'IQ'
    const year = new Date().getFullYear()
    const sequence = String(inquiries.length + 1).padStart(5, '0')
    const id = `${prefix}-${year}-${sequence}`
    const uniqueId = inquiries.some((inq) => inq.id === id)
      ? generateId(`${prefix.toLowerCase()}-${year}`)
      : id
    const created: Inquiry = {
      ...data,
      id: uniqueId,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    }
    writeStorage(STORAGE_KEYS.inquiries, [created, ...inquiries])

    if (data.type === 'Hold Request') {
      const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
      const nextLots = lots.map((lot) =>
        lot.id === data.lotId && lot.status === 'Available'
          ? { ...lot, status: 'Reserved' as const }
          : lot,
      )
      writeStorage(STORAGE_KEYS.lots, nextLots)
    }

    return created
  },

  async updateStatus(id: string, status: InquiryStatus): Promise<Inquiry> {
    await simulateLatency()
    const inquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
    const index = inquiries.findIndex((inq) => inq.id === id)
    if (index === -1) {
      throw new Error(`Inquiry with id "${id}" not found.`)
    }

    const updated: Inquiry = {
      ...inquiries[index],
      status,
    }
    const nextInquiries = [...inquiries]
    nextInquiries[index] = updated
    writeStorage(STORAGE_KEYS.inquiries, nextInquiries)

    if (status === 'Released') {
      const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
      const nextLots = lots.map((lot) =>
        lot.id === updated.lotId ? { ...lot, status: 'Available' as const } : lot,
      )
      writeStorage(STORAGE_KEYS.lots, nextLots)
    }

    return updated
  },
}
