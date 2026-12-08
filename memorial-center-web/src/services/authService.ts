import { SEED_USERS } from '../data/seed'
import type { User, UserRole } from '../types/schemas'
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorage } from './storage'

function findDemoUserForRole(role: UserRole): User {
  const user = SEED_USERS.find((u) => u.role === role)
  if (!user) {
    throw new Error(`No demo user configured for role "${role}".`)
  }
  return { ...user }
}

export const authService = {
  async getCurrentUser(): Promise<User | null> {
    await simulateLatency()
    return readStorage<User | null>(STORAGE_KEYS.currentUser)
  },

  async switchRole(role: UserRole): Promise<User> {
    await simulateLatency()
    const user = findDemoUserForRole(role)
    writeStorage(STORAGE_KEYS.currentUser, user)
    return user
  },

  async loginAsDemoRole(role: UserRole): Promise<User> {
    await simulateLatency()
    const user = findDemoUserForRole(role)
    writeStorage(STORAGE_KEYS.currentUser, user)
    return user
  },

  async logout(): Promise<void> {
    await simulateLatency()
    writeStorage(STORAGE_KEYS.currentUser, null)
  },
}
