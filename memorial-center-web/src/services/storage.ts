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
  sections: 'mhz_v3_sections',
  lots: 'mhz_v2_lots',
  deceased: 'mhz_v2_deceased',
  inquiries: 'mhz_v2_inquiries',
  payments: 'mhz_v2_payments',
  packages: 'mhz_v2_packages',
  currentUser: 'mhz_v2_current_user',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function simulateLatency(minMs = 150, maxMs = 250): Promise<void> {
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
  if (typeof window === 'undefined' || !window.localStorage) {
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
  if (typeof window === 'undefined' || !window.localStorage) {
    return getSeedForKey(key) as T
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
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  window.localStorage.setItem(key, JSON.stringify(value))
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
  if (typeof window !== 'undefined' && window.localStorage) {
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.setItem(key, JSON.stringify(getSeedForKey(key)))
    }
  }
}
