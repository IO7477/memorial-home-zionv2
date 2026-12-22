import type { InstallmentAccount, PaymentRecord } from '../../../types/schemas'

/** The next Official Receipt number after the highest one issued (OR-0004829 onward). */
export function nextReceiptNumber(payments: PaymentRecord[]): string {
  const highest = payments.reduce((max, p) => {
    const n = Number(/^OR-(\d+)$/.exec(p.receiptNumber)?.[1] ?? 0)
    return n > max ? n : max
  }, 4828)
  return `OR-${String(highest + 1).padStart(7, '0')}`
}

/** "Installment 14" or, when the amount covers several months, "Installments 14–16". */
export function installmentPurpose(account: InstallmentAccount, amount: number): string {
  const months = Math.max(1, Math.round(amount / account.monthlyAmount))
  const first = account.paidCount + 1
  const last = Math.min(account.termMonths, account.paidCount + months)
  return last > first ? `Installments ${first}–${last}` : `Installment ${first}`
}

/** What a cashier is recording a receipt for. */
export type PaymentTarget =
  | {
      kind: 'hold'
      inquiryId: string
      lotId: string
      lotCode: string
      customerName: string
      lotPrice: number
    }
  | { kind: 'installment'; account: InstallmentAccount }
