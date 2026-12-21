import { BadgeCheck, CheckCircle2, Clock, X } from 'lucide-react'
import type { InquiryStatus } from '../types/schemas'

interface InquiryStatusBadgeProps {
  status: InquiryStatus
  size?: 'sm' | 'md'
}

interface VisualConfig {
  color: string
  bg: string
  icon: typeof Clock
}

const INQUIRY_STATUS_CONFIG: Record<InquiryStatus, VisualConfig> = {
  Pending: {
    color: 'var(--color-status-warning)',
    bg: 'var(--color-status-warning-soft)',
    icon: Clock,
  },
  'Approved - Awaiting Payment': {
    color: 'var(--color-status-info)',
    bg: 'var(--color-status-info-soft)',
    icon: BadgeCheck,
  },
  Completed: {
    color: 'var(--color-status-success)',
    bg: 'var(--color-status-success-soft)',
    icon: CheckCircle2,
  },
  Released: {
    color: 'var(--color-lot-occupied)',
    bg: 'var(--color-lot-occupied-soft)',
    icon: X,
  },
}

export function InquiryStatusBadge({ status, size = 'md' }: InquiryStatusBadgeProps) {
  const config = INQUIRY_STATUS_CONFIG[status]
  const Icon = config.icon
  const sizeClasses =
    size === 'sm' ? 'h-5 px-2 text-[11px] gap-1' : 'h-5 px-2 text-label-s gap-1'

  return (
    <span
      className={`inline-flex items-center rounded-full leading-none whitespace-nowrap ${sizeClasses}`}
      style={{
        color: config.color,
        backgroundColor: config.bg,
      }}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  )
}
