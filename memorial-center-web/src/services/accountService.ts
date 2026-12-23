import { MOCK_DEFAULT_PASSWORD } from '../data/seed'
import type {
  CustomerHoldItem,
  CustomerOwnedLot,
  CustomerProfile,
  CustomerProfileFormValues,
  CustomerReminders,
  Inquiry,
  Installment,
  InstallmentPlan,
  Lot,
  User,
} from '../types/schemas'
import { parkDateOf } from '../utils/parkClock'
import { releaseInquiry } from './inquiryService'
import {
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  type StoredAccountData,
  type StoredAuthState,
  writeStorage,
} from './storage'

export interface ComputedPlanTotals {
  paidAmount: number
  balance: number
  paidCount: number
  totalCount: number
  percentPaid: number
  nextInstallment: Installment | null
  overdueInstallments: Installment[]
  overdueTotal: number
  recentReceipts: Installment[]
  finalDueDate: string | null
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

export function computePlanTotals(plan: InstallmentPlan): ComputedPlanTotals {
  const paidInstallments = plan.installments.filter((i) => i.status === 'Paid')
  const overdueInstallments = plan.installments.filter((i) => i.status === 'Overdue')
  const nextInstallment =
    overdueInstallments[0] ??
    plan.installments.find((i) => i.status === 'Due' || i.status === 'Upcoming') ??
    null

  const paidMonthlySum = paidInstallments.reduce((sum, i) => sum + i.amount, 0)
  const paidAmount = roundCurrency(Math.min(plan.totalPrice, plan.downPayment + paidMonthlySum))
  const balance = roundCurrency(Math.max(0, plan.totalPrice - paidAmount))
  const percentPaid =
    plan.totalPrice > 0 ? Math.min(100, Math.round((paidAmount / plan.totalPrice) * 100)) : 0
  const overdueTotal = roundCurrency(overdueInstallments.reduce((sum, i) => sum + i.amount, 0))
  const recentReceipts = [...paidInstallments]
    .filter((i) => Boolean(i.receiptNumber))
    .sort((a, b) => (b.paidAt ?? b.dueDate).localeCompare(a.paidAt ?? a.dueDate))
    .slice(0, 5)
  const finalDueDate = plan.installments[plan.installments.length - 1]?.dueDate ?? null

  return {
    paidAmount,
    balance,
    paidCount: paidInstallments.length,
    totalCount: plan.termMonths,
    percentPaid,
    nextInstallment,
    overdueInstallments,
    overdueTotal,
    recentReceipts,
    finalDueDate,
  }
}

function requireSignedInCustomer(): User {
  const current = readStorage<User | null>(STORAGE_KEYS.currentUser)
  if (!current || current.role !== 'Customer') {
    throw new Error('Customer sign-in required.')
  }
  return current
}

function getAccountData(): StoredAccountData {
  const raw = readStorage<StoredAccountData>(STORAGE_KEYS.accountData)
  return {
    profilesByUserId: { ...raw.profilesByUserId },
    ownedLotsByUserId: { ...raw.ownedLotsByUserId },
    plansByUserId: { ...raw.plansByUserId },
    holdsByUserId: { ...raw.holdsByUserId },
  }
}

/** A hold is 20% of the lot price down; the rest goes on the installment plan. */
const HOLD_DOWN_PAYMENT_SHARE = 0.2

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * The customer's holds and inquiries. Each one is the inquiry staff work on: its status, dates,
 * lot, price and section come from the inquiry and the lot, exactly as staff see them. The
 * account adds only what staff records don't keep (expiry, who answered, the reply, why it
 * ended), so the two sides can't drift apart.
 */
function customerHoldsFor(user: User, accountNotes: CustomerHoldItem[]): CustomerHoldItem[] {
  const lotById = new Map(readStorage<Lot[]>(STORAGE_KEYS.lots).map((l) => [l.id, l]))
  const notesById = new Map(accountNotes.map((h) => [h.id, h]))

  const fromInquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
    .filter((inq) => sameEmail(inq.customerEmail, user.email))
    .map((inq): CustomerHoldItem => {
      const lot = lotById.get(inq.lotId)
      const notes = notesById.get(inq.id)
      const price = lot?.price ?? notes?.price ?? 0
      return {
        id: inq.id,
        lotId: inq.lotId,
        lotCode: inq.lotCode,
        sectionId: lot?.sectionId ?? notes?.sectionId ?? 'memory-lawns-1',
        sectionName: lot?.section ?? notes?.sectionName ?? 'Memorial Park',
        type: inq.type,
        status: inq.status,
        price,
        downPayment: Math.round(price * HOLD_DOWN_PAYMENT_SHARE),
        submittedAt: parkDateOf(inq.createdAt),
        releasedAt: inq.releasedAt ? parkDateOf(inq.releasedAt) : undefined,
        expiresAt: notes?.expiresAt,
        handledBy: notes?.handledBy,
        replyNote: notes ? notes.replyNote : inq.notes || undefined,
        releaseReason: notes?.releaseReason,
      }
    })

  // Account records with no inquiry behind them (none in the demo data) are shown as stored.
  const inquiryIds = new Set(fromInquiries.map((h) => h.id))
  const accountOnly = accountNotes.filter((h) => !inquiryIds.has(h.id))
  return [...fromInquiries, ...accountOnly].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

/** The customer's lots, named by their lot's current section (the name the park map uses). */
function ownedLotsWithSectionNames(owned: CustomerOwnedLot[]): CustomerOwnedLot[] {
  const lotById = new Map(readStorage<Lot[]>(STORAGE_KEYS.lots).map((l) => [l.id, l]))
  return owned.map((item) => ({ ...item, sectionName: lotById.get(item.lotId)?.section ?? item.sectionName }))
}

function getOrCreateProfile(data: StoredAccountData, user: User): CustomerProfile {
  return (
    data.profilesByUserId[user.id] ?? {
      userId: user.id,
      accountNumber: `MZ-C-${user.id.slice(-5).toUpperCase()}`,
      ownerSince: 'Dec 2026',
      fullName: user.name,
      email: user.email,
      phone: '',
      address: '',
      passwordUpdatedLabel: 'Not changed yet',
      reminders: {
        smsBeforeDue: true,
        emailReceipt: true,
        parkNews: false,
      },
    }
  )
}

export interface CustomerOverviewPayload {
  profile: CustomerProfile
  ownedLots: CustomerOwnedLot[]
  primaryPlan: InstallmentPlan | null
  primaryPlanTotals: ComputedPlanTotals | null
  activeHold: CustomerHoldItem | null
  holds: CustomerHoldItem[]
}

export const accountService = {
  async getOverview(): Promise<CustomerOverviewPayload> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const profile = getOrCreateProfile(data, user)
    const ownedLots = ownedLotsWithSectionNames(data.ownedLotsByUserId[user.id] ?? [])
    const plans = data.plansByUserId[user.id] ?? []
    const holds = customerHoldsFor(user, data.holdsByUserId[user.id] ?? [])
    const primaryPlan = plans[0] ?? null
    const activeHold =
      holds.find(
        (h) => h.status === 'Approved - Awaiting Payment' || h.status === 'Pending',
      ) ?? null

    return {
      profile,
      ownedLots,
      primaryPlan,
      primaryPlanTotals: primaryPlan ? computePlanTotals(primaryPlan) : null,
      activeHold,
      holds,
    }
  },

  async getOwnedLots(): Promise<CustomerOwnedLot[]> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    return ownedLotsWithSectionNames(data.ownedLotsByUserId[user.id] ?? [])
  },

  async getOwnedLotById(lotId: string): Promise<{
    lot: CustomerOwnedLot | null
    plan: InstallmentPlan | null
    totals: ComputedPlanTotals | null
  }> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const ownedLots = ownedLotsWithSectionNames(data.ownedLotsByUserId[user.id] ?? [])
    const lot = ownedLots.find((item) => item.lotId === lotId) ?? null
    if (!lot) return { lot: null, plan: null, totals: null }
    const plans = data.plansByUserId[user.id] ?? []
    const plan = plans.find((p) => p.id === lot.planId || p.lotId === lot.lotId) ?? null
    return {
      lot,
      plan,
      totals: plan ? computePlanTotals(plan) : null,
    }
  },

  async getInstallmentPlans(): Promise<InstallmentPlan[]> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    return data.plansByUserId[user.id] ?? []
  },

  async getHoldsAndInquiries(): Promise<CustomerHoldItem[]> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    return customerHoldsFor(user, data.holdsByUserId[user.id] ?? [])
  },

  async cancelHold(holdId: string): Promise<CustomerHoldItem> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const notes = data.holdsByUserId[user.id] ?? []
    const inquiry = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries).find(
      (inq) => inq.id === holdId && sameEmail(inq.customerEmail, user.email),
    )
    const note = notes.find((h) => h.id === holdId)
    if (!inquiry && !note) {
      throw new Error(`Hold or inquiry "${holdId}" not found.`)
    }

    // The hold itself: released for staff, dated today, and the lot is back on the park map.
    const released = inquiry ? releaseInquiry(inquiry.id) : null
    const releasedAt = parkDateOf(released?.releasedAt ?? new Date())

    // The account's own note of why it ended.
    const cancelled: Partial<CustomerHoldItem> = {
      status: 'Released',
      releaseReason: 'Cancelled by customer',
      releasedAt,
    }
    data.holdsByUserId[user.id] = note
      ? notes.map((h) => (h.id === holdId ? { ...h, ...cancelled } : h))
      : [...notes, { ...customerHoldsFor(user, []).find((h) => h.id === holdId)!, ...cancelled }]
    writeStorage(STORAGE_KEYS.accountData, data)

    return customerHoldsFor(user, data.holdsByUserId[user.id]).find((h) => h.id === holdId)!
  },

  async getProfile(): Promise<CustomerProfile> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    return getOrCreateProfile(data, user)
  },

  async updateProfile(patch: CustomerProfileFormValues): Promise<CustomerProfile> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const current = getOrCreateProfile(data, user)
    const updated: CustomerProfile = {
      ...current,
      fullName: patch.fullName.trim(),
      email: patch.email.trim(),
      phone: patch.phone.trim(),
      address: patch.address.trim(),
    }
    data.profilesByUserId[user.id] = updated
    writeStorage(STORAGE_KEYS.accountData, data)
    writeStorage(STORAGE_KEYS.currentUser, {
      ...user,
      name: updated.fullName,
      email: updated.email,
    })
    return updated
  },

  async updateReminders(patch: Partial<CustomerReminders>): Promise<CustomerProfile> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const current = getOrCreateProfile(data, user)
    const updated: CustomerProfile = {
      ...current,
      reminders: {
        ...current.reminders,
        ...patch,
      },
    }
    data.profilesByUserId[user.id] = updated
    writeStorage(STORAGE_KEYS.accountData, data)
    return updated
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const emailKey = user.email.trim().toLowerCase()
    const authState = readStorage<StoredAuthState>(STORAGE_KEYS.authState)
    const expected = authState.passwordsByEmail[emailKey] ?? MOCK_DEFAULT_PASSWORD

    if (currentPassword !== expected) {
      throw new Error('Your current password is incorrect.')
    }

    writeStorage(STORAGE_KEYS.authState, {
      ...authState,
      passwordsByEmail: {
        ...authState.passwordsByEmail,
        [emailKey]: newPassword,
      },
    })

    const data = getAccountData()
    const currentProfile = getOrCreateProfile(data, user)
    data.profilesByUserId[user.id] = {
      ...currentProfile,
      passwordUpdatedLabel: 'Updated just now',
    }
    writeStorage(STORAGE_KEYS.accountData, data)
  },
}
