import {
  BadgeCheck,
  CheckCircle2,
  CircleSlash,
  Clock,
  Flower2,
  Trees,
  Wrench,
} from 'lucide-react'
import type { LotStatus } from '../types/schemas'

interface StatusBadgeProps {
  status: LotStatus
  customerMode?: boolean
  size?: 'sm' | 'md'
}

interface BadgeVisualConfig {
  label: string
  color: string
  bg: string
  border: string
  icon: typeof CheckCircle2
}

const STAFF_STATUS_CONFIG: Record<LotStatus, BadgeVisualConfig> = {
  Available: {
    label: 'Available',
    color: 'var(--color-lot-available)',
    bg: 'var(--color-lot-available-soft)',
    border: 'var(--color-lot-available-border)',
    icon: CheckCircle2,
  },
  Reserved: {
    label: 'Reserved',
    color: 'var(--color-lot-reserved)',
    bg: 'var(--color-lot-reserved-soft)',
    border: 'var(--color-lot-reserved-border)',
    icon: Clock,
  },
  Sold: {
    label: 'Sold',
    color: 'var(--color-lot-sold)',
    bg: 'var(--color-lot-sold-soft)',
    border: 'var(--color-lot-sold-border)',
    icon: BadgeCheck,
  },
  Occupied: {
    label: 'Occupied',
    color: 'var(--color-lot-occupied)',
    bg: 'var(--color-lot-occupied-soft)',
    border: 'var(--color-lot-occupied-border)',
    icon: Flower2,
  },
  Maintenance: {
    label: 'Maintenance',
    color: 'var(--color-lot-maintenance)',
    bg: 'var(--color-lot-maintenance-soft)',
    border: 'var(--color-lot-maintenance-border)',
    icon: Wrench,
  },
  'Not for Sale': {
    label: 'Not for Sale',
    color: 'var(--color-lot-not-for-sale)',
    bg: 'var(--color-lot-not-for-sale-soft)',
    border: 'var(--color-lot-not-for-sale-border)',
    icon: Trees,
  },
}

const CUSTOMER_UNAVAILABLE_CONFIG: BadgeVisualConfig = {
  label: 'Unavailable',
  color: 'var(--color-lot-occupied)',
  bg: 'var(--color-lot-occupied-soft)',
  border: 'var(--color-lot-occupied-border)',
  icon: CircleSlash,
}

export function StatusBadge({ status, customerMode = false, size = 'md' }: StatusBadgeProps) {
  const config =
    customerMode && status !== 'Available' && status !== 'Reserved' && status !== 'Not for Sale'
      ? CUSTOMER_UNAVAILABLE_CONFIG
      : STAFF_STATUS_CONFIG[status]

  const Icon = config.icon
  const sizeClasses =
    size === 'sm'
      ? 'h-[20px] px-2 text-[11px] gap-1'
      : 'h-[22px] px-2 text-label-s gap-1'

  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap ${sizeClasses}`}
      style={{
        color: config.color,
        backgroundColor: config.bg,
        borderColor: config.border,
      }}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  )
}
