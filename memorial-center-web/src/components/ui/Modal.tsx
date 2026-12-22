import { animate } from 'animejs'
import { Trash2, X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { prefersReducedMotion } from '../../utils/motion'

export type ModalKind = 'confirm' | 'destructive'

export interface ModalProps {
  open: boolean
  title: string
  subtitle?: string
  kind?: ModalKind
  onClose: () => void
  footer?: ReactNode
  maxWidthClass?: string
  /** 'right' opens as a full-height side drawer. */
  placement?: 'center' | 'right'
  children: ReactNode
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function Modal({
  open,
  title,
  subtitle,
  kind = 'confirm',
  onClose,
  footer,
  maxWidthClass = 'max-w-[480px]',
  placement = 'center',
  children,
}: ModalProps) {
  const isDrawer = placement === 'right'
  const titleId = useId()
  const subtitleId = useId()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    if (dialog) {
      const focusables = dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      if (focusables.length > 0) {
        focusables[0].focus()
      } else {
        dialog.focus()
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }

      if (event.key === 'Tab' && dialog) {
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null)
        if (focusables.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [open, onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog || prefersReducedMotion()) return

    const anim = animate(
      dialog,
      isDrawer
        ? { opacity: [0, 1], translateX: [24, 0], duration: 200, ease: 'outQuad' }
        : { opacity: [0, 1], scale: [0.97, 1], duration: 180, ease: 'outQuad' },
    )

    return () => {
      anim.revert()
    }
  }, [open, isDrawer])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className={`fixed inset-0 z-[1300] flex backdrop-blur-[1px] ${isDrawer ? 'justify-end' : 'items-center justify-center p-4'}`}
      style={{ backgroundColor: 'var(--color-surface-overlay)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        tabIndex={-1}
        className={`w-full ${maxWidthClass} outline-none flex flex-col gap-4 p-6 ${
          isDrawer ? 'h-full overflow-y-auto rounded-l-[var(--radius-xl)]' : 'overflow-hidden rounded-[var(--radius-xl)]'
        }`}
        style={{
          backgroundColor: 'var(--color-surface-card)',
          color: 'var(--color-ink-primary)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {kind === 'destructive' && (
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--color-status-error-soft)',
                  color: 'var(--color-status-error)',
                }}
                aria-hidden="true"
              >
                <Trash2 className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-display-s"
                style={{ color: 'var(--color-ink-primary)' }}
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  id={subtitleId}
                  className="mt-1 text-body-m"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="text-body-m">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  )
}
