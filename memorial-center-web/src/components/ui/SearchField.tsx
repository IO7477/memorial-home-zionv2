import { Search, X } from 'lucide-react'
import { forwardRef, type InputHTMLAttributes } from 'react'

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: string
  onClear?: () => void
  containerClassName?: string
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    value,
    onClear,
    placeholder = 'Search…',
    containerClassName = '',
    className = '',
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const isFilled = value.trim().length > 0

  return (
    <div className={`relative flex items-center ${containerClassName}`}>
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 shrink-0"
        style={{ color: isFilled ? 'var(--color-brand-primary)' : 'var(--color-ink-secondary)' }}
        aria-hidden="true"
      />
      <input
        ref={ref}
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={`h-10 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface-card)] pl-9 pr-9 text-body-m text-[var(--color-ink-primary)] placeholder:text-[var(--color-ink-secondary)] outline-none transition-colors ${
          isFilled
            ? 'border-[var(--color-brand-primary)]'
            : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-primary)]'
        } ${className}`}
        {...rest}
      />
      {isFilled && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
})
