import { Clock, Home, MapPin, Receipt, User } from 'lucide-react'

export type AccountTabKey = 'overview' | 'lots' | 'payments' | 'holds' | 'profile'

const DESKTOP_TABS: ReadonlyArray<{ key: AccountTabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'lots', label: 'My lots' },
  { key: 'payments', label: 'Payments' },
  { key: 'holds', label: 'Inquiries & holds' },
  { key: 'profile', label: 'Profile' },
]

const PHONE_TABS: ReadonlyArray<{
  key: AccountTabKey
  label: string
  icon: typeof Home
}> = [
  { key: 'overview', label: 'Overview', icon: Home },
  { key: 'lots', label: 'My lots', icon: MapPin },
  { key: 'payments', label: 'Payments', icon: Receipt },
  { key: 'holds', label: 'Holds', icon: Clock },
  { key: 'profile', label: 'Profile', icon: User },
]

export interface AccountNavProps {
  active: AccountTabKey
  onSelect: (tab: AccountTabKey) => void
  className?: string
}

export function AccountTabs({ active, onSelect, className = '' }: AccountNavProps) {
  return (
    <nav
      aria-label="Account sections"
      className={`flex items-center gap-7 border-b border-[var(--color-border-subtle)] overflow-x-auto ${className}`}
    >
      {DESKTOP_TABS.map(({ key, label }) => {
        const isActive = active === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            aria-current={isActive ? 'page' : undefined}
            className="relative h-[39px] whitespace-nowrap text-label-m transition-colors cursor-pointer"
            style={{
              color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
            }}
          >
            {label}
            {isActive && (
              <span
                className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full"
                style={{ backgroundColor: 'var(--color-brand-primary)' }}
                aria-hidden="true"
              />
            )}
          </button>
        )
      })}
    </nav>
  )
}

export function PhoneAccountTabBar({ active, onSelect, className = '' }: AccountNavProps) {
  return (
    <nav
      aria-label="Account sections mobile"
      className={`grid grid-cols-5 border-t pt-2 pb-4 ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      {PHONE_TABS.map(({ key, label, icon: Icon }) => {
        const isActive = active === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            aria-current={isActive ? 'page' : undefined}
            className="flex flex-col items-center justify-center gap-1 text-label-s transition-colors cursor-pointer"
            style={{
              color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
            }}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
