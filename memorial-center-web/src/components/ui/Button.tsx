import { Loader2 } from 'lucide-react'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

export type ButtonKind = 'primary' | 'secondary' | 'destructive' | 'ghost'
export type ButtonSize = 'md' | 'sm'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: ButtonKind
  size?: ButtonSize
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

const KIND_CLASSES: Record<ButtonKind, string> = {
  primary:
    'bg-[var(--color-brand-primary)] text-[var(--color-ink-inverse)] border border-transparent hover:bg-[var(--color-brand-primary-hover)]',
  secondary:
    'bg-[var(--color-surface-card)] text-[var(--color-ink-primary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-subtle)]/50',
  destructive:
    'bg-[var(--color-status-error)] text-[var(--color-ink-inverse)] border border-transparent hover:opacity-90',
  ghost:
    'bg-transparent text-[var(--color-brand-primary)] border border-transparent hover:bg-[var(--color-surface-subtle)]',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  // On touch screens both sizes grow to a 44px target; desktop sizes are unchanged.
  md: 'h-10 px-4 text-label-m gap-2 pointer-coarse:h-11',
  sm: 'h-8 px-3 text-label-s gap-1.5 pointer-coarse:h-11',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    kind = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled,
    className = '',
    type = 'button',
    children,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || loading

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center rounded-[var(--radius-md)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${KIND_CLASSES[kind]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  )
})
