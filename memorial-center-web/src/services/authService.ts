import { MOCK_DEFAULT_PASSWORD, SEED_USERS } from '../data/seed'
import type { User } from '../types/schemas'
import { isRecentFailedSignIn, recordAuditEvent } from './auditService'
import {
  generateId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  type StoredAuthState,
  writeStorage,
} from './storage'

export const MAX_LOGIN_ATTEMPTS = 5
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'INVALID_RESET_TOKEN'

export class AuthServiceError extends Error {
  code: AuthErrorCode
  remainingTries?: number
  lockedUntil?: number

  constructor(
    code: AuthErrorCode,
    message: string,
    extra?: { remainingTries?: number; lockedUntil?: number },
  ) {
    super(message)
    this.name = 'AuthServiceError'
    this.code = code
    this.remainingTries = extra?.remainingTries
    this.lockedUntil = extra?.lockedUntil
  }
}

export interface AuthAccountOverview extends User {
  isLocked: boolean
  failedAttempts: number
  lockedUntil: number | null
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function getAuthState(): StoredAuthState {
  const raw = readStorage<Partial<StoredAuthState> | null>(STORAGE_KEYS.authState)
  return {
    passwordsByEmail: { ...(raw?.passwordsByEmail ?? {}) },
    failedAttemptsByEmail: { ...(raw?.failedAttemptsByEmail ?? {}) },
    lockedUntilByEmail: { ...(raw?.lockedUntilByEmail ?? {}) },
    resetTokens: { ...(raw?.resetTokens ?? {}) },
  }
}

function findUserByEmail(email: string): User | undefined {
  const normalized = normalizeEmail(email)
  return SEED_USERS.find((u) => normalizeEmail(u.email) === normalized)
}

/** Hierarchy order for the sample-accounts list on the sign-in page. */
const ROLE_ORDER: User['role'][] = ['Admin', 'Manager', 'Sales Agent', 'Cashier', 'Customer']

export interface SampleAccount {
  name: string
  email: string
  role: User['role']
  password: string
}

export const authService = {
  /**
   * Demo-only: one sample account per role (the first seeded user of each role), for the
   * sign-in page. A real backend has no such endpoint; hide the panel with
   * VITE_SHOW_SAMPLE_ACCOUNTS=false.
   */
  async getSampleAccounts(): Promise<SampleAccount[]> {
    return ROLE_ORDER.flatMap((role) => {
      const user = SEED_USERS.find((u) => u.role === role)
      return user ? [{ name: user.name, email: user.email, role, password: MOCK_DEFAULT_PASSWORD }] : []
    })
  },

  async getCurrentUser(): Promise<User | null> {
    await simulateLatency()
    return readStorage<User | null>(STORAGE_KEYS.currentUser)
  },

  async signIn(email: string, password: string, keepSignedIn = false): Promise<User> {
    await simulateLatency()
    const normalized = normalizeEmail(email)
    const state = getAuthState()
    const now = Date.now()

    const existingLock = state.lockedUntilByEmail[normalized]
    if (existingLock && existingLock > now) {
      throw new AuthServiceError(
        'ACCOUNT_LOCKED',
        'Too many wrong passwords. Sign-in is paused for this account.',
        { lockedUntil: existingLock, remainingTries: 0 },
      )
    }

    if (existingLock && existingLock <= now) {
      delete state.lockedUntilByEmail[normalized]
      delete state.failedAttemptsByEmail[normalized]
    }

    const user = findUserByEmail(normalized)
    const expectedPassword = state.passwordsByEmail[normalized] ?? MOCK_DEFAULT_PASSWORD

    if (!user || password !== expectedPassword) {
      const nextAttempts = (state.failedAttemptsByEmail[normalized] ?? 0) + 1
      state.failedAttemptsByEmail[normalized] = nextAttempts

      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        const lockedUntil = now + LOCKOUT_DURATION_MS
        state.lockedUntilByEmail[normalized] = lockedUntil
        writeStorage(STORAGE_KEYS.authState, state)
        recordAuditEvent(
          {
            kind: 'security',
            action: 'Account locked',
            actor: user?.name ?? normalized,
            detail: `${MAX_LOGIN_ATTEMPTS} wrong passwords in a row`,
            subject: normalized,
          },
          (latest) => isRecentFailedSignIn(latest, normalized),
        )
        throw new AuthServiceError(
          'ACCOUNT_LOCKED',
          'Too many wrong passwords. Sign-in is paused for this account.',
          { lockedUntil, remainingTries: 0 },
        )
      }

      writeStorage(STORAGE_KEYS.authState, state)
      recordAuditEvent(
        {
          kind: 'security',
          action: 'Failed sign-in',
          actor: user?.name ?? normalized,
          detail: `${nextAttempts} wrong password${nextAttempts === 1 ? '' : 's'}`,
          subject: normalized,
        },
        (latest) => isRecentFailedSignIn(latest, normalized),
      )
      const remaining = MAX_LOGIN_ATTEMPTS - nextAttempts
      throw new AuthServiceError(
        'INVALID_CREDENTIALS',
        `That email and password don’t match. ${remaining} ${remaining === 1 ? 'try' : 'tries'} left before the account is locked for 15 minutes.`,
        { remainingTries: remaining },
      )
    }

    delete state.failedAttemptsByEmail[normalized]
    delete state.lockedUntilByEmail[normalized]
    writeStorage(STORAGE_KEYS.authState, state)

    // Mock session persistence (real backend will use keepSignedIn for cookie TTL)
    void keepSignedIn
    const sessionUser: User = { ...user }
    writeStorage(STORAGE_KEYS.currentUser, sessionUser)
    return sessionUser
  },

  async signOut(): Promise<void> {
    await simulateLatency()
    writeStorage(STORAGE_KEYS.currentUser, null)
  },

  async requestPasswordReset(
    email: string,
  ): Promise<{ email: string; expiresInMinutes: number; resetToken: string }> {
    await simulateLatency()
    const normalized = normalizeEmail(email)
    const state = getAuthState()
    const resetToken = generateId('rst')
    const expiresAt = Date.now() + RESET_TOKEN_TTL_MS

    state.resetTokens[resetToken] = {
      email: normalized,
      expiresAt,
    }
    writeStorage(STORAGE_KEYS.authState, state)

    return {
      email: normalized,
      expiresInMinutes: 30,
      resetToken,
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await simulateLatency()
    const trimmedToken = token.trim()
    const state = getAuthState()
    const entry = state.resetTokens[trimmedToken]

    if (!entry || entry.expiresAt <= Date.now()) {
      if (entry) {
        delete state.resetTokens[trimmedToken]
        writeStorage(STORAGE_KEYS.authState, state)
      }
      throw new AuthServiceError(
        'INVALID_RESET_TOKEN',
        'This reset link has expired or is invalid. Please request a new reset link.',
      )
    }

    const email = normalizeEmail(entry.email)
    state.passwordsByEmail[email] = newPassword
    delete state.failedAttemptsByEmail[email]
    delete state.lockedUntilByEmail[email]
    delete state.resetTokens[trimmedToken]
    writeStorage(STORAGE_KEYS.authState, state)
    recordAuditEvent({
      kind: 'security',
      action: 'Password reset',
      actor: findUserByEmail(email)?.name ?? email,
      detail: 'Reset by email link',
      subject: email,
    })
  },

  async unlockAccount(email: string, unlockedBy?: string): Promise<void> {
    await simulateLatency()
    const normalized = normalizeEmail(email)
    const state = getAuthState()
    delete state.failedAttemptsByEmail[normalized]
    delete state.lockedUntilByEmail[normalized]
    writeStorage(STORAGE_KEYS.authState, state)
    recordAuditEvent({
      kind: 'admin',
      action: 'Account unlocked',
      actor: unlockedBy ?? 'Administrator',
      detail: `${findUserByEmail(normalized)?.name ?? normalized} can sign in again`,
      subject: normalized,
    })
  },

  /** Mock of POST /staff-invites: the backend emails a sign-in link. */
  async inviteStaff(email: string, role: Exclude<User['role'], 'Customer' | 'Admin'>, invitedBy: string): Promise<void> {
    await simulateLatency()
    recordAuditEvent({
      kind: 'admin',
      action: 'Staff invited',
      actor: invitedBy,
      detail: `${normalizeEmail(email)} as ${role}`,
      subject: normalizeEmail(email),
    })
  },

  async getAuthOverview(): Promise<AuthAccountOverview[]> {
    await simulateLatency()
    const state = getAuthState()
    const now = Date.now()

    return SEED_USERS.map((user) => {
      const key = normalizeEmail(user.email)
      const lockedUntil = state.lockedUntilByEmail[key] ?? null
      const isLocked = lockedUntil !== null && lockedUntil > now
      return {
        ...user,
        isLocked,
        failedAttempts: isLocked ? MAX_LOGIN_ATTEMPTS : (state.failedAttemptsByEmail[key] ?? 0),
        lockedUntil: isLocked ? lockedUntil : null,
      }
    })
  },
}
