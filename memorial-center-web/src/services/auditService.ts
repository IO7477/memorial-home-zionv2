import type { AuditEvent } from '../types/schemas'
import { generateId, readStorage, simulateLatency, STORAGE_KEYS, writeStorage } from './storage'

const MAX_EVENTS = 200

/**
 * Append a security or admin event. Mock of the server writing its own audit trail —
 * a real backend records these itself, so the frontend never calls an endpoint for this.
 */
export function recordAuditEvent(
  event: Omit<AuditEvent, 'id' | 'at'>,
  /** If the newest event matches, replace it instead of adding a row (e.g. repeat failed sign-ins). */
  replaceLatestIf?: (latest: AuditEvent) => boolean,
): void {
  const events = [...readStorage<AuditEvent[]>(STORAGE_KEYS.audit)].sort((a, b) => b.at.localeCompare(a.at))
  const entry: AuditEvent = { ...event, id: generateId('aud'), at: new Date().toISOString() }
  const rest = events.length > 0 && replaceLatestIf?.(events[0]) ? events.slice(1) : events
  writeStorage(STORAGE_KEYS.audit, [entry, ...rest].slice(0, MAX_EVENTS))
}

const FAILED_SIGN_IN = 'Failed sign-in'
const REPEAT_WINDOW_MS = 15 * 60 * 1000

/** True when `latest` is a failed sign-in for this email in the last 15 minutes. */
export function isRecentFailedSignIn(latest: AuditEvent, email: string): boolean {
  return (
    latest.action === FAILED_SIGN_IN &&
    latest.subject === email &&
    Date.now() - new Date(latest.at).getTime() < REPEAT_WINDOW_MS
  )
}

export const auditService = {
  /** Mock of GET /audit-events — newest first. */
  async getRecent(limit = 50): Promise<AuditEvent[]> {
    await simulateLatency()
    return [...readStorage<AuditEvent[]>(STORAGE_KEYS.audit)]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, limit)
  },
}
