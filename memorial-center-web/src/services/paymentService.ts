import type { Inquiry, Lot, PaymentRecord, RecordPaymentInput } from '../types/schemas'
import {
  generateId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage'

export const paymentService = {
  async getAll(): Promise<PaymentRecord[]> {
    await simulateLatency()
    return readStorage<PaymentRecord[]>(STORAGE_KEYS.payments)
  },

  async recordPayment(data: RecordPaymentInput): Promise<PaymentRecord> {
    await simulateLatency()
    const payments = readStorage<PaymentRecord[]>(STORAGE_KEYS.payments)
    const nextReceiptNum = String(payments.length + 1).padStart(4, '0')
    const created: PaymentRecord = {
      ...data,
      id: generateId('pay'),
      receiptNumber: data.receiptNumber?.trim() || `MHZ-2026-${nextReceiptNum}`,
      createdAt: new Date().toISOString(),
    }
    writeStorage(STORAGE_KEYS.payments, [created, ...payments])

    const inquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
    const nextInquiries = inquiries.map((inq) =>
      inq.id === data.inquiryId ? { ...inq, status: 'Completed' as const } : inq,
    )
    writeStorage(STORAGE_KEYS.inquiries, nextInquiries)

    const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
    const nextLots = lots.map((lot) =>
      lot.id === data.lotId ? { ...lot, status: 'Sold' as const } : lot,
    )
    writeStorage(STORAGE_KEYS.lots, nextLots)

    return created
  },
}
