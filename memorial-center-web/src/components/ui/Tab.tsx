import type { ButtonHTMLAttributes, HTMLAttributes } from 'react'

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  label: string
}

export function TabList({ label, className = '', children, ...rest }: TabListProps) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`flex items-center gap-6 border-b border-[var(--color-border-subtle)] ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export interface TabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean
}

export function Tab({ active, className = '', children, ...rest }: TabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`relative inline-flex h-[38px] pointer-coarse:h-11 items-center gap-2 px-1 text-label-m transition-colors cursor-pointer whitespace-nowrap ${
        active
          ? 'text-[var(--color-brand-primary)]'
          : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)]'
      } ${className}`}
      {...rest}
    >
      {children}
      {active && (
        <span
          className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full"
          style={{ backgroundColor: 'var(--color-brand-primary)' }}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
