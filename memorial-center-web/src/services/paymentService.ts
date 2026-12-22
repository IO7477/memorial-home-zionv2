import type {
  InstallmentAccount,
  Inquiry,
  Lot,
  PaymentRecord,
  RecordPaymentInput,
} from '../types/schemas'
import {
  generateId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage'

const INSTALLMENT_TERM_MONTHS = 36
const DAY_MS = 24 * 60 * 60 * 1000

function addMonths(date: Date, months: number): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

/**
 * Mock of GET /installment-accounts: every lot bought on a down payment, with how many monthly
 * installments are due by `asOf` versus paid. A real backend returns this from its plan table;
 * here it is derived from the receipts so the cashier screens stay consistent with Payments.
 */
function deriveInstallmentAccounts(payments: PaymentRecord[], asOf: Date): InstallmentAccount[] {
  const byLot = new Map<string, PaymentRecord[]>()
  for (const p of payments) {
    const list = byLot.get(p.lotId) ?? []
    list.push(p)
    byLot.set(p.lotId, list)
  }

  const accounts: InstallmentAccount[] = []
  for (const records of byLot.values()) {
    const down = records.find((p) => p.purpose === 'Down payment')
    if (!down || records.some((p) => p.purpose === 'Full payment')) continue
    const installments = records.filter((p) => p.purpose?.startsWith('Installment'))
    // 20% down; the other 80% is spread over the term.
    const monthly = Math.round(((down.amount * 4) / INSTALLMENT_TERM_MONTHS) * 100) / 100

    const start = new Date(down.createdAt)
    let dueCount = 0
    while (dueCount < INSTALLMENT_TERM_MONTHS && addMonths(start, dueCount + 1) <= asOf) dueCount++
    // A receipt can cover several months (e.g. paying two overdue months at once).
    const paidCount = Math.min(
      INSTALLMENT_TERM_MONTHS,
      installments.reduce((sum, p) => sum + Math.max(1, Math.round(p.amount / monthly)), 0),
    )
    const overdueCount = Math.max(0, dueCount - paidCount)
    const firstUnpaidDue = addMonths(start, paidCount + 1)

    accounts.push({
      lotId: down.lotId,
      lotCode: down.lotCode,
      customerName: down.customerName ?? 'Lot owner',
      monthlyAmount: monthly,
      termMonths: INSTALLMENT_TERM_MONTHS,
      paidCount,
      overdueCount,
      overdueAmount: Math.round(overdueCount * monthly * 100) / 100,
      daysOverdue: overdueCount > 0 ? Math.floor((asOf.getTime() - firstUnpaidDue.getTime()) / DAY_MS) : 0,
      nextDueDate: firstUnpaidDue.toISOString().slice(0, 10),
    })
  }
  return accounts.sort((a, b) => b.daysOverdue - a.daysOverdue || a.nextDueDate.localeCompare(b.nextDueDate))
}

export const paymentService = {
  async getInstallmentAccounts(asOf: Date = new Date()): Promise<InstallmentAccount[]> {
    await simulateLatency()
    return deriveInstallmentAccounts(readStorage<PaymentRecord[]>(STORAGE_KEYS.payments), asOf)
  },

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
    // A first payment sells an available or reserved lot. Installments on a lot that is
    // already Sold or Occupied must not change it (an occupied lot stays Occupied).
    const nextLots = lots.map((lot) =>
      lot.id === data.lotId && (lot.status === 'Available' || lot.status === 'Reserved')
        ? { ...lot, status: 'Sold' as const }
        : lot,
    )
    writeStorage(STORAGE_KEYS.lots, nextLots)

    return created
  },
}
