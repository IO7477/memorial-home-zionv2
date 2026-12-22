import { BadgeCheck, CheckCircle2, Clock, X, type LucideIcon } from 'lucide-react'
import type { InquiryStatus } from '../../types/schemas'

export type StatusPillTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent'

/**
 * Text colours for each tone, on that tone's soft background. They are the existing status
 * tokens, nudged toward --color-ink-primary only as far as WCAG AA needs for small text
 * (≥ 4.5:1): warning 3.85 → 4.77, success 4.43 → 4.72, neutral 4.23 → 4.81, accent 4.05 → 4.91.
 * Info (4.90) and danger (4.92) already pass and are used as is.
 */
export const STATUS_PILL_TONES: Record<StatusPillTone, { fg: string; bg: string }> = {
  neutral: {
    fg: 'color-mix(in srgb, var(--color-lot-occupied) 90%, var(--color-ink-primary))',
    bg: 'var(--color-lot-occupied-soft)',
  },
  info: { fg: 'var(--color-status-info)', bg: 'var(--color-status-info-soft)' },
  success: {
    fg: 'color-mix(in srgb, var(--color-status-success) 95%, var(--color-ink-primary))',
    bg: 'var(--color-status-success-soft)',
  },
  warning: {
    fg: 'color-mix(in srgb, var(--color-status-warning) 85%, var(--color-ink-primary))',
    bg: 'var(--color-status-warning-soft)',
  },
  danger: { fg: 'var(--color-status-error)', bg: 'var(--color-status-error-soft)' },
  accent: {
    fg: 'color-mix(in srgb, var(--color-brand-accent-ink) 85%, var(--color-ink-primary))',
    bg: 'var(--color-brand-accent-soft)',
  },
}

/** AA-safe text colour for a tone, for use outside a pill (e.g. a KPI sub-label). */
export function statusToneText(tone: StatusPillTone): string {
  return STATUS_PILL_TONES[tone].fg
}

export const INQUIRY_STATUS_PILL: Record<InquiryStatus, { tone: StatusPillTone; icon: LucideIcon }> = {
  Pending: { tone: 'warning', icon: Clock },
  'Approved - Awaiting Payment': { tone: 'info', icon: BadgeCheck },
  Completed: { tone: 'success', icon: CheckCircle2 },
  Released: { tone: 'neutral', icon: X },
}

