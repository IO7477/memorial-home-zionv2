import { Calendar, CheckCircle2, Clock, TriangleAlert } from 'lucide-react'

export type PaymentInstallmentStatus = 'Paid' | 'Due' | 'Upcoming' | 'Overdue'

interface PaymentStatusBadgeProps {
  status: PaymentInstallmentStatus
  size?: 'sm' | 'md'
}

interface VisualConfig {
  color: string
  bg: string
  icon: typeof CheckCircle2
}

const PAYMENT_STATUS_CONFIG: Record<PaymentInstallmentStatus, VisualConfig> = {
  Paid: {
    color: 'var(--color-status-success)',
    bg: 'var(--color-status-success-soft)',
    icon: CheckCircle2,
  },
  Due: {
    color: 'var(--color-status-warning)',
    bg: 'var(--color-status-warning-soft)',
    icon: Clock,
  },
  Upcoming: {
    color: 'var(--color-lot-occupied)',
    bg: 'var(--color-lot-occupied-soft)',
    icon: Calendar,
  },
  Overdue: {
    color: 'var(--color-status-error)',
    bg: 'var(--color-status-error-soft)',
    icon: TriangleAlert,
  },
}

export function PaymentStatusBadge({ status, size = 'md' }: PaymentStatusBadgeProps) {
  const config = PAYMENT_STATUS_CONFIG[status]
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
