import { SEED_SECTIONS } from '../data/sections'
import {
  SEED_DECEASED,
  SEED_INQUIRIES,
  SEED_LOTS,
  SEED_PAYMENTS,
  SEED_SERVICE_PACKAGES,
  SEED_USERS,
} from '../data/seed'
import type {
  DeceasedRecord,
  Inquiry,
  Lot,
  ParkSection,
  PaymentRecord,
  ServicePackage,
  User,
} from '../types/schemas'

export const STORAGE_KEYS = {
  sections: 'mhz_v5_sections',
  lots: 'mhz_v4_lots',
  deceased: 'mhz_v4_deceased',
  inquiries: 'mhz_v4_inquiries',
  payments: 'mhz_v4_payments',
  packages: 'mhz_v4_packages',
  currentUser: 'mhz_v4_current_user',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

const memoryStore = new Map<StorageKey, string>()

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

function getDefaultCustomerUser(): User {
  return cloneData(
    SEED_USERS.find((u) => u.role === 'Customer') ?? SEED_USERS[SEED_USERS.length - 1],
  )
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
      return getDefaultCustomerUser()
  }
}

export function ensureSeeded(): void {
  if (!hasBrowserStorage()) {
    for (const key of Object.values(STORAGE_KEYS)) {
      if (!memoryStore.has(key)) {
        memoryStore.set(key, JSON.stringify(getSeedForKey(key)))
      }
    }
    return
  }

  for (const key of Object.values(STORAGE_KEYS)) {
    if (window.localStorage.getItem(key) === null) {
      window.localStorage.setItem(key, JSON.stringify(getSeedForKey(key)))
    }
  }
}

export function readStorage<T>(key: StorageKey): T {
  ensureSeeded()
  if (!hasBrowserStorage()) {
    const rawMem = memoryStore.get(key)
    if (rawMem === undefined) {
      const fallback = getSeedForKey(key) as T
      memoryStore.set(key, JSON.stringify(fallback))
      return fallback
    }
    return JSON.parse(rawMem) as T
  }

  const raw = window.localStorage.getItem(key)
  if (raw === null) {
    const fallback = getSeedForKey(key) as T
    window.localStorage.setItem(key, JSON.stringify(fallback))
    return fallback
  }

  try {
    return JSON.parse(raw) as T
  } catch {
    const fallback = getSeedForKey(key) as T
    window.localStorage.setItem(key, JSON.stringify(fallback))
    return fallback
  }
}

export function writeStorage<T>(key: StorageKey, value: T): void {
  const serialized = JSON.stringify(value)
  if (!hasBrowserStorage()) {
    memoryStore.set(key, serialized)
    return
  }
  window.localStorage.setItem(key, serialized)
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
  if (!hasBrowserStorage()) {
    memoryStore.clear()
    for (const key of Object.values(STORAGE_KEYS)) {
      memoryStore.set(key, JSON.stringify(getSeedForKey(key)))
    }
    return
  }

  for (const key of Object.values(STORAGE_KEYS)) {
    window.localStorage.setItem(key, JSON.stringify(getSeedForKey(key)))
  }
}
