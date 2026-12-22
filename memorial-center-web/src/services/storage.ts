import { SEED_SECTIONS } from '../data/sections'
import {
  SEED_AUDIT_EVENTS,
  SEED_DECEASED,
  SEED_INQUIRIES,
  SEED_LOT_OVERRIDES,
  SEED_LOTS,
  SEED_PAYMENTS,
  SEED_SERVICE_PACKAGES,
} from '../data/seed'
import type {
  CustomerHoldItem,
  CustomerOwnedLot,
  CustomerProfile,
  DeceasedRecord,
  Inquiry,
  Installment,
  InstallmentPlan,
  Lot,
  ParkSection,
  PaymentRecord,
  ServicePackage,
} from '../types/schemas'

export const STORAGE_KEYS = {
  sections: 'mhz_v16_sections',
  lots: 'mhz_v12_lots',
  deceased: 'mhz_v10_deceased',
  inquiries: 'mhz_v10_inquiries',
  payments: 'mhz_v10_payments',
  packages: 'mhz_v9_packages',
  currentUser: 'mhz_v12_current_user',
  authState: 'mhz_v12_auth_state',
  accountData: 'mhz_v12_account_data',
  audit: 'mhz_v1_audit',
} as const

export interface StoredAccountData {
  profilesByUserId: Record<string, CustomerProfile>
  ownedLotsByUserId: Record<string, CustomerOwnedLot[]>
  plansByUserId: Record<string, InstallmentPlan[]>
  holdsByUserId: Record<string, CustomerHoldItem[]>
}

export interface StoredAuthState {
  passwordsByEmail: Record<string, string>
  failedAttemptsByEmail: Record<string, number>
  lockedUntilByEmail: Record<string, number>
  resetTokens: Record<string, { email: string; expiresAt: number }>
}

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

type LotOverride = Partial<
  Pick<Lot, 'status' | 'price' | 'type' | 'dimensions' | 'notes' | 'tier' | 'hasTree'>
>

const ACTIVE_KEY_SET = new Set<string>(Object.values(STORAGE_KEYS))
const SEED_LOT_BY_ID = new Map<string, Lot>(SEED_LOTS.map((lot) => [lot.id, lot]))

const memoryStore = new Map<StorageKey, string>()
const parsedCache = new Map<StorageKey, unknown>()

function hasBrowserStorage(): boolean {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function simulateLatency(minMs = 150, maxMs = 250): Promise<void> {
  const testMode =
    typeof globalThis !== 'undefined' &&
    (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
      ?.MHZ_TEST_MODE === '1'
  if (testMode) {
    return Promise.resolve()
  }
  const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs
  return new Promise((resolve) => {
    setTimeout(resolve, delay)
  })
}

function createEmptyAuthState(): StoredAuthState {
  return {
    passwordsByEmail: {},
    failedAttemptsByEmail: {},
    lockedUntilByEmail: {},
    resetTokens: {},
  }
}

function createSeedAccountData(): StoredAccountData {
  const userId = 'usr-customer-01'
  const totalPrice = 85000
  const downPayment = 17000
  const termMonths = 36
  const monthlyAmount = 1888.89

  const installments: Installment[] = Array.from({ length: termMonths }, (_, idx) => {
    const number = idx + 1
    const due = new Date(Date.UTC(2025, 11 + idx, 5))
    const dueDate = due.toISOString().slice(0, 10)

    if (number <= 13) {
      const receiptByNum: Record<number, string> = {
        11: 'OR-0004392',
        12: 'OR-0004610',
        13: 'OR-0004821',
      }
      return {
        number,
        dueDate,
        amount: monthlyAmount,
        status: 'Paid',
        receiptNumber:
          receiptByNum[number] ?? `OR-${String(2800 + number * 120).padStart(7, '0')}`,
        method: number % 2 === 0 ? 'Cash' : 'Bank Transfer',
        paidAt: dueDate,
      }
    }

    return {
      number,
      dueDate,
      amount: monthlyAmount,
      status: 'Upcoming',
    }
  })

  return {
    profilesByUserId: {
      [userId]: {
        userId,
        accountNumber: 'MZ-C-01482',
        ownerSince: 'Nov 2025',
        fullName: 'Maria Clara Santos',
        email: 'maria.santos@gmail.com',
        phone: '+63 917 555 0199',
        address: 'Brgy. Carmen East, Rosales, Pangasinan',
        passwordUpdatedLabel: 'Changed 3 months ago',
        reminders: {
          smsBeforeDue: true,
          emailReceipt: true,
          parkNews: false,
        },
      },
    },
    ownedLotsByUserId: {
      [userId]: [
        {
          lotId: 'lot-memory-lawns-3-l0142-h',
          lotCode: 'L0142-H',
          sectionId: 'memory-lawns-3',
          sectionName: 'Memory Lawns 3',
          blockCode: 'L0142',
          lotType: 'Lawn Lot',
          tier: 'Regular',
          dimensions: '1.0m × 2.5m',
          status: 'Sold',
          purchasedAt: '2025-11-14',
          careSummary: 'Flush granite marker, perpetual care included',
          directions: 'Main Gate → straight past the chapel → Memory Lawns 3 on your left',
          planId: 'plan-maria-l0142-h',
        },
        {
          lotId: 'lot-memory-lawns-3-l0141-h',
          lotCode: 'L0141-H',
          sectionId: 'memory-lawns-3',
          sectionName: 'Memory Lawns 3',
          blockCode: 'L0141',
          lotType: 'Lawn Lot',
          tier: 'Regular',
          dimensions: '1.0m × 2.5m',
          status: 'Occupied',
          purchasedAt: '2023-04-02',
          careSummary: 'Paid in full · Apr 2023 · Perpetual care included',
          directions: 'Main Gate → straight past the chapel → Memory Lawns 3, Block L0141',
          restingPlace: {
            fullName: 'Ramon D. Santos',
            birthDate: '1950-05-12',
            deathDate: '2023-04-14',
            intermentDate: '2023-04-18',
          },
        },
      ],
    },
    plansByUserId: {
      [userId]: [
        {
          id: 'plan-maria-l0142-h',
          userId,
          lotId: 'lot-memory-lawns-3-l0142-h',
          lotCode: 'L0142-H',
          sectionId: 'memory-lawns-3',
          sectionName: 'Memory Lawns 3',
          blockCode: 'L0142',
          lotType: 'Lawn Lot',
          totalPrice,
          downPayment,
          monthlyAmount,
          termMonths,
          purchasedAt: '2025-11-14',
          installments,
        },
      ],
    },
    holdsByUserId: {
      [userId]: [
        {
          id: 'HR-2026-00418',
          lotId: 'lot-memory-lawns-1-l0015-b',
          lotCode: 'L0015-B',
          sectionId: 'memory-lawns-1',
          sectionName: 'Memory Lawns 1',
          type: 'Hold Request',
          status: 'Approved - Awaiting Payment',
          price: 85000,
          downPayment: 17000,
          submittedAt: '2026-12-20',
          expiresAt: '2026-12-27',
          handledBy: 'Liza Mendoza, Sales',
        },
        {
          id: 'IQ-2026-01273',
          lotId: 'lot-memory-lawns-1-l0015-b',
          lotCode: 'L0015-B',
          sectionId: 'memory-lawns-1',
          sectionName: 'Memory Lawns 1',
          type: 'Inquiry',
          status: 'Completed',
          price: 85000,
          downPayment: 17000,
          submittedAt: '2026-12-18',
          handledBy: 'Liza Mendoza, Sales',
          replyNote:
            'Liza answered your questions about installment terms. You placed a hold 2 days later.',
        },
        {
          id: 'HR-2025-00187',
          lotId: 'lot-memory-lawns-3-l0139-b',
          lotCode: 'L0139-B',
          sectionId: 'memory-lawns-3',
          sectionName: 'Memory Lawns 3',
          type: 'Hold Request',
          status: 'Released',
          price: 85000,
          downPayment: 17000,
          submittedAt: '2025-10-07',
          expiresAt: '2025-10-14',
          releaseReason: 'Hold expired without payment',
        },
      ],
    },
  }
}

function getSeedForKey(key: StorageKey): unknown {
  switch (key) {
    case STORAGE_KEYS.sections:
      return cloneData<ParkSection[]>(SEED_SECTIONS)
    case STORAGE_KEYS.lots:
      return cloneData<Lot[]>(SEED_LOTS)
    case STORAGE_KEYS.deceased:
      return cloneData<DeceasedRecord[]>(SEED_DECEASED)
    case STORAGE_KEYS.inquiries:
      return cloneData<Inquiry[]>(SEED_INQUIRIES)
    case STORAGE_KEYS.payments:
      return cloneData<PaymentRecord[]>(SEED_PAYMENTS)
    case STORAGE_KEYS.packages:
      return cloneData<ServicePackage[]>(SEED_SERVICE_PACKAGES)
    case STORAGE_KEYS.currentUser:
      return null
    case STORAGE_KEYS.authState:
      return createEmptyAuthState()
    case STORAGE_KEYS.accountData:
      return createSeedAccountData()
    case STORAGE_KEYS.audit:
      return cloneData(SEED_AUDIT_EVENTS)
  }
}

function hydrateLots(overrides: Record<string, LotOverride>): Lot[] {
  return SEED_LOTS.map((lot) => {
    const patch = overrides[lot.id]
    return patch ? { ...lot, ...patch } : { ...lot }
  })
}

function computeLotOverrides(lots: Lot[]): Record<string, LotOverride> {
  const diffs: Record<string, LotOverride> = {}
  for (const lot of lots) {
    const base = SEED_LOT_BY_ID.get(lot.id)
    if (!base) continue

    const patch: LotOverride = {}
    let changed = false

    if (lot.status !== base.status) {
      patch.status = lot.status
      changed = true
    }
    if (lot.price !== base.price) {
      patch.price = lot.price
      changed = true
    }
    if (lot.type !== base.type) {
      patch.type = lot.type
      changed = true
    }
    if (lot.dimensions !== base.dimensions) {
      patch.dimensions = lot.dimensions
      changed = true
    }
    if (lot.notes !== base.notes) {
      patch.notes = lot.notes
      changed = true
    }
    if (lot.tier !== base.tier) {
      patch.tier = lot.tier
      changed = true
    }
    if (lot.hasTree !== base.hasTree) {
      patch.hasTree = lot.hasTree
      changed = true
    }

    if (changed) {
      diffs[lot.id] = patch
    }
  }
  return diffs
}

function getInitialSerializedForKey(key: StorageKey): string {
  if (key === STORAGE_KEYS.lots) {
    return JSON.stringify(SEED_LOT_OVERRIDES)
  }
  return JSON.stringify(getSeedForKey(key))
}

function safeSetBrowserItem(key: StorageKey, serialized: string): void {
  try {
    window.localStorage.setItem(key, serialized)
  } catch {
    memoryStore.set(key, serialized)
  }
}

export function ensureSeeded(): void {
  if (!hasBrowserStorage()) {
    for (const key of Object.values(STORAGE_KEYS)) {
      if (!memoryStore.has(key)) {
        memoryStore.set(key, getInitialSerializedForKey(key))
      }
    }
    return
  }

  // Purge stale legacy mhz_v* keys from previous app versions to free localStorage quota
  const staleKeys: string[] = []
  for (let i = 0; i < window.localStorage.length; i++) {
    const existingKey = window.localStorage.key(i)
    if (existingKey && existingKey.startsWith('mhz_v') && !ACTIVE_KEY_SET.has(existingKey)) {
      staleKeys.push(existingKey)
    }
  }
  for (const staleKey of staleKeys) {
    window.localStorage.removeItem(staleKey)
  }

  for (const key of Object.values(STORAGE_KEYS)) {
    if (window.localStorage.getItem(key) === null) {
      safeSetBrowserItem(key, getInitialSerializedForKey(key))
    }
  }
}

/**
 * Record lists saved in the browser are checked against their schema when read back. A record
 * an older build saved in a different shape is skipped (and the list re-saved without it), so
 * one bad record can't crash every page that lists them.
 */
const STRING_FIELDS: Partial<Record<StorageKey, string[]>> = {
  [STORAGE_KEYS.inquiries]: ['id', 'lotId', 'lotCode', 'customerName', 'type', 'status', 'createdAt'],
  [STORAGE_KEYS.payments]: ['id', 'lotId', 'lotCode', 'receiptNumber', 'method', 'recordedBy', 'createdAt'],
  [STORAGE_KEYS.deceased]: ['id', 'fullName', 'lotId', 'lotCode', 'section', 'intermentDate'],
  [STORAGE_KEYS.audit]: ['id', 'at', 'kind', 'action', 'actor'],
}

function isUsableRecord(key: StorageKey, item: unknown): boolean {
  if (!item || typeof item !== 'object') return false
  const record = item as Record<string, unknown>
  if (key === STORAGE_KEYS.payments && typeof record.amount !== 'number') return false
  return (STRING_FIELDS[key] ?? []).every((field) => typeof record[field] === 'string' && record[field] !== '')
}

function keepValidRecords(key: StorageKey, parsed: unknown): unknown {
  if (!STRING_FIELDS[key]) return parsed
  if (!Array.isArray(parsed)) return getSeedForKey(key)
  const valid = parsed.filter((item) => isUsableRecord(key, item))
  if (valid.length !== parsed.length) {
    console.warn(`Skipped ${parsed.length - valid.length} saved ${key} record(s) that no longer fit the app.`)
    safeSetBrowserItem(key, JSON.stringify(valid))
  }
  return valid
}

export function readStorage<T>(key: StorageKey): T {
  ensureSeeded()
  if (parsedCache.has(key)) {
    return parsedCache.get(key) as T
  }

  const raw = hasBrowserStorage()
    ? (window.localStorage.getItem(key) ?? memoryStore.get(key) ?? null)
    : (memoryStore.get(key) ?? null)

  if (key === STORAGE_KEYS.lots) {
    let overrides: Record<string, LotOverride> = { ...SEED_LOT_OVERRIDES }
    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw) as unknown
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          overrides = parsed as Record<string, LotOverride>
        }
      } catch {
        overrides = {}
      }
    }
    const hydrated = hydrateLots(overrides)
    parsedCache.set(key, hydrated)
    return hydrated as T
  }

  if (raw === null) {
    const fallback = getSeedForKey(key) as T
    const serialized = JSON.stringify(fallback)
    if (hasBrowserStorage()) {
      safeSetBrowserItem(key, serialized)
    } else {
      memoryStore.set(key, serialized)
    }
    parsedCache.set(key, fallback)
    return fallback
  }

  try {
    const parsed = keepValidRecords(key, JSON.parse(raw)) as T
    parsedCache.set(key, parsed)
    return parsed
  } catch {
    const fallback = getSeedForKey(key) as T
    const serialized = JSON.stringify(fallback)
    if (hasBrowserStorage()) {
      safeSetBrowserItem(key, serialized)
    } else {
      memoryStore.set(key, serialized)
    }
    parsedCache.set(key, fallback)
    return fallback
  }
}

export function writeStorage<T>(key: StorageKey, value: T): void {
  parsedCache.set(key, value)
  const serialized =
    key === STORAGE_KEYS.lots
      ? JSON.stringify(computeLotOverrides(value as unknown as Lot[]))
      : JSON.stringify(value)

  if (!hasBrowserStorage()) {
    memoryStore.set(key, serialized)
    return
  }
  safeSetBrowserItem(key, serialized)
}

export function generateId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`
}

export async function resetDemoData(): Promise<void> {
  await simulateLatency()
  parsedCache.clear()
  memoryStore.clear()
  if (!hasBrowserStorage()) {
    for (const key of Object.values(STORAGE_KEYS)) {
      memoryStore.set(key, getInitialSerializedForKey(key))
    }
    return
  }

  for (const key of Object.values(STORAGE_KEYS)) {
    safeSetBrowserItem(key, getInitialSerializedForKey(key))
  }
}
