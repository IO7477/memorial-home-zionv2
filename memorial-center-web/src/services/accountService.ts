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

function mergeLiveInquiries(
  user: User,
  seededHolds: CustomerHoldItem[],
): CustomerHoldItem[] {
  const inquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
  const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
  const lotById = new Map(lots.map((l) => [l.id, l]))
  const existingIds = new Set(seededHolds.map((h) => h.id))

  const liveMatches: CustomerHoldItem[] = inquiries
    .filter(
      (inq) =>
        !existingIds.has(inq.id) &&
        inq.customerEmail.trim().toLowerCase() === user.email.trim().toLowerCase(),
    )
    .map((inq) => {
      const lot = lotById.get(inq.lotId)
      const price = lot?.price ?? 85000
      return {
        id: inq.id,
        lotId: inq.lotId,
        lotCode: inq.lotCode,
        sectionId: lot?.sectionId ?? 'memory-lawns-1',
        sectionName: lot?.section ?? 'Memorial Park',
        type: inq.type,
        status: inq.status,
        price,
        downPayment: Math.round(price * 0.2),
        submittedAt: inq.createdAt.slice(0, 10),
        replyNote: inq.notes || undefined,
      }
    })

  return [...liveMatches, ...seededHolds].sort((a, b) =>
    b.submittedAt.localeCompare(a.submittedAt),
  )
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
    const ownedLots = data.ownedLotsByUserId[user.id] ?? []
    const plans = data.plansByUserId[user.id] ?? []
    const holds = mergeLiveInquiries(user, data.holdsByUserId[user.id] ?? [])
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
    return data.ownedLotsByUserId[user.id] ?? []
  },

  async getOwnedLotById(lotId: string): Promise<{
    lot: CustomerOwnedLot | null
    plan: InstallmentPlan | null
    totals: ComputedPlanTotals | null
  }> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const ownedLots = data.ownedLotsByUserId[user.id] ?? []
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
    return mergeLiveInquiries(user, data.holdsByUserId[user.id] ?? [])
  },

  async cancelHold(holdId: string): Promise<CustomerHoldItem> {
    await simulateLatency()
    const user = requireSignedInCustomer()
    const data = getAccountData()
    const userHolds = [...(data.holdsByUserId[user.id] ?? [])]
    const seededIndex = userHolds.findIndex((h) => h.id === holdId)

    if (seededIndex !== -1) {
      const updated: CustomerHoldItem = {
        ...userHolds[seededIndex],
        status: 'Released',
        releaseReason: 'Cancelled by customer',
      }
      userHolds[seededIndex] = updated
      data.holdsByUserId[user.id] = userHolds
      writeStorage(STORAGE_KEYS.accountData, data)
      return updated
    }

    // Check live inquiries submitted via the map
    const inquiries = readStorage<Inquiry[]>(STORAGE_KEYS.inquiries)
    const inqIndex = inquiries.findIndex(
      (i) =>
        i.id === holdId &&
        i.customerEmail.trim().toLowerCase() === user.email.trim().toLowerCase(),
    )
    if (inqIndex === -1) {
      throw new Error(`Hold or inquiry "${holdId}" not found.`)
    }

    const updatedInq: Inquiry = {
      ...inquiries[inqIndex],
      status: 'Released',
    }
    const nextInquiries = [...inquiries]
    nextInquiries[inqIndex] = updatedInq
    writeStorage(STORAGE_KEYS.inquiries, nextInquiries)

    const lots = readStorage<Lot[]>(STORAGE_KEYS.lots)
    const targetLot = lots.find((l) => l.id === updatedInq.lotId)
    if (targetLot && targetLot.status === 'Reserved') {
      writeStorage(
        STORAGE_KEYS.lots,
        lots.map((l) => (l.id === targetLot.id ? { ...l, status: 'Available' as const } : l)),
      )
    }

    const price = targetLot?.price ?? 85000
    return {
      id: updatedInq.id,
      lotId: updatedInq.lotId,
      lotCode: updatedInq.lotCode,
      sectionId: targetLot?.sectionId ?? 'memory-lawns-1',
      sectionName: targetLot?.section ?? 'Memorial Park',
      type: updatedInq.type,
      status: 'Released',
      price,
      downPayment: Math.round(price * 0.2),
      submittedAt: updatedInq.createdAt.slice(0, 10),
      releaseReason: 'Cancelled by customer',
    }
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
