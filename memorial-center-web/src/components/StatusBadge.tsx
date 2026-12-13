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
    color: 'var(--color-status-available)',
    bg: '#E8F4EE',
    border: '#B8DEC9',
    icon: CheckCircle2,
  },
  Reserved: {
    label: 'Reserved',
    color: 'var(--color-status-reserved)',
    bg: '#FDF3E3',
    border: '#F0CFA0',
    icon: Clock,
  },
  Sold: {
    label: 'Sold',
    color: 'var(--color-status-sold)',
    bg: '#EAF1F8',
    border: '#B6CEE5',
    icon: BadgeCheck,
  },
  Occupied: {
    label: 'Occupied',
    color: 'var(--color-status-occupied)',
    bg: '#EEF2F6',
    border: '#CBD5E1',
    icon: Flower2,
  },
  Maintenance: {
    label: 'Maintenance',
    color: 'var(--color-status-maintenance)',
    bg: '#FBECEB',
    border: '#E9B9B5',
    icon: Wrench,
  },
  'Not for Sale': {
    label: 'Not for Sale',
    color: '#14532D',
    bg: '#DCFCE7',
    border: '#166534',
    icon: Trees,
  },
}

const CUSTOMER_UNAVAILABLE_CONFIG: BadgeVisualConfig = {
  label: 'Unavailable',
  color: 'var(--color-status-occupied)',
  bg: '#EEF2F6',
  border: '#CBD5E1',
  icon: CircleSlash,
}

export function StatusBadge({ status, customerMode = false, size = 'md' }: StatusBadgeProps) {
  const config =
    customerMode && status !== 'Available' && status !== 'Reserved' && status !== 'Not for Sale'
      ? CUSTOMER_UNAVAILABLE_CONFIG
      : STAFF_STATUS_CONFIG[status]

  const Icon = config.icon
  const sizeClasses =
    size === 'sm' ? 'px-2 py-0.5 text-[11px] gap-1' : 'px-2.5 py-1 text-xs gap-1.5'

  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium leading-none ${sizeClasses}`}
      style={{
        color: config.color,
        backgroundColor: config.bg,
        borderColor: config.border,
      }}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  )
}
