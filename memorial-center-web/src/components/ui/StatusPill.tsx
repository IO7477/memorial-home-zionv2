import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { InquiryStatus } from '../../types/schemas'
import { INQUIRY_STATUS_PILL, STATUS_PILL_TONES, type StatusPillTone } from './statusPillTones'

export interface StatusPillProps {
  tone?: StatusPillTone
  icon?: LucideIcon
  size?: 'sm' | 'md'
  /** Read out instead of the visible text, e.g. "Status: Pending". */
  'aria-label'?: string
  children: ReactNode
}

/**
 * A status badge that never truncates: it keeps its full width (`min-w-fit`) and never
 * wraps (`whitespace-nowrap`). Place it in a row that can wrap instead.
 */
export function StatusPill({ tone = 'neutral', icon: Icon, size = 'md', children, ...rest }: StatusPillProps) {
  const { fg, bg } = STATUS_PILL_TONES[tone]
  const sizeClasses = size === 'sm' ? 'h-5 px-2 text-[11px] gap-1' : 'h-5 px-2 text-label-s gap-1'
  return (
    <span
      className={`inline-flex min-w-fit shrink-0 items-center whitespace-nowrap rounded-full leading-none ${sizeClasses}`}
      style={{ color: fg, backgroundColor: bg }}
      aria-label={rest['aria-label']}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}

export function InquiryStatusPill({ status, size = 'sm' }: { status: InquiryStatus; size?: 'sm' | 'md' }) {
  const { tone, icon } = INQUIRY_STATUS_PILL[status]
  return (
    <StatusPill tone={tone} icon={icon} size={size}>
      {status}
    </StatusPill>
  )
}
export type { StatusPillTone } from './statusPillTones'
