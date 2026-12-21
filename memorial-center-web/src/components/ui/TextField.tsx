import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  helperText?: string
  error?: string
  leftIcon?: ReactNode
  rightSlot?: ReactNode
  containerClassName?: string
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    id,
    label,
    helperText,
    error,
    leftIcon,
    rightSlot,
    containerClassName = '',
    className = '',
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = error || helperText ? `${inputId}-msg` : undefined
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-label-m"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 inline-flex items-center"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-10 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface-card)] text-body-m text-[var(--color-ink-primary)] placeholder:text-[var(--color-ink-secondary)] transition-colors outline-none disabled:opacity-50 ${
            leftIcon ? 'pl-9' : 'pl-3'
          } ${rightSlot ? 'pr-10' : 'pr-3'} ${
            error
              ? 'border-[var(--color-status-error)] focus:border-[var(--color-status-error)]'
              : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-primary)]'
          } ${className}`}
          {...rest}
        />
        {rightSlot && <div className="absolute right-2.5 flex items-center">{rightSlot}</div>}
      </div>

      {error ? (
        <p id={messageId} role="alert" className="text-caption" style={{ color: 'var(--color-status-error)' }}>
          {error}
        </p>
      ) : helperText ? (
        <p id={messageId} className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
          {helperText}
        </p>
      ) : null}
    </div>
  )
})
