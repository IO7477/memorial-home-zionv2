import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

export interface FilterSelectOption {
  value: string
  label: string
}

export interface FilterSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: ReadonlyArray<FilterSelectOption>
  isActive?: boolean
  containerClassName?: string
}

export function FilterSelect({
  options,
  isActive = false,
  containerClassName = '',
  className = '',
  ...rest
}: FilterSelectProps) {
  return (
    <div className={`relative inline-flex items-center ${containerClassName}`}>
      <select
        className={`h-9 appearance-none rounded-[var(--radius-md)] border pl-3 pr-8 text-label-m outline-none transition-colors cursor-pointer disabled:opacity-50 ${
          isActive
            ? 'bg-[var(--color-surface-subtle)] border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]'
            : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-ink-primary)] focus:border-[var(--color-brand-primary)]'
        } ${className}`}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-4 w-4 shrink-0"
        style={{
          color: isActive ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)',
        }}
        aria-hidden="true"
      />
    </div>
  )
}
