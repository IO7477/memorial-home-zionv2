import { forwardRef, useId, type TextareaHTMLAttributes } from 'react'

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  helperText?: string
  error?: string
  containerClassName?: string
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  {
    id,
    label,
    helperText,
    error,
    rows = 3,
    containerClassName = '',
    className = '',
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const messageId = error || helperText ? `${textareaId}-msg` : undefined
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-label-m"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          {label}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-surface-card)] px-3 py-2 text-body-m text-[var(--color-ink-primary)] placeholder:text-[var(--color-ink-secondary)] transition-colors outline-none resize-y disabled:opacity-50 ${
          error
            ? 'border-[var(--color-status-error)] focus:border-[var(--color-status-error)]'
            : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-primary)]'
        } ${className}`}
        {...rest}
      />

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
