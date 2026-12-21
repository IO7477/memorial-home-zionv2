import { animate } from 'animejs'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { prefersReducedMotion } from '../../utils/motion'
import { ToastContext, type ToastOptions, type ToastType } from './toastContext'

interface ToastItem extends ToastOptions {
  id: string
  type: ToastType
}

interface ToastCardProps {
  type: ToastType
  title: string
  description?: string
  onDismiss: () => void
}

const TOAST_VISUALS: Record<
  ToastType,
  { icon: typeof CheckCircle2; color: string; bg: string; role: 'status' | 'alert' }
> = {
  success: {
    icon: CheckCircle2,
    color: 'var(--color-status-success)',
    bg: 'var(--color-status-success-soft)',
    role: 'status',
  },
  error: {
    icon: TriangleAlert,
    color: 'var(--color-status-error)',
    bg: 'var(--color-status-error-soft)',
    role: 'alert',
  },
  warning: {
    icon: TriangleAlert,
    color: 'var(--color-status-warning)',
    bg: 'var(--color-status-warning-soft)',
    role: 'status',
  },
  info: {
    icon: Info,
    color: 'var(--color-status-info)',
    bg: 'var(--color-status-info-soft)',
    role: 'status',
  },
}

export function ToastCard({ type, title, description, onDismiss }: ToastCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const visual = TOAST_VISUALS[type]
  const Icon = visual.icon

  useEffect(() => {
    const el = cardRef.current
    if (!el || prefersReducedMotion()) return
    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [-8, 0],
      duration: 180,
      ease: 'outQuad',
    })
    return () => {
      anim.revert()
    }
  }, [])

  return (
    <div
      ref={cardRef}
      role={visual.role}
      className="flex w-full max-w-[380px] items-start gap-3 rounded-[var(--radius-lg)] border px-4 py-3"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-popover)',
      }}
    >
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: visual.bg, color: visual.color }}
        aria-hidden="true"
      >
        <Icon className="h-3.5 w-3.5" />
      </span>

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-heading-s" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </p>
        {description && (
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
        style={{ color: 'var(--color-ink-secondary)' }}
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seqRef = useRef(0)

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    ({ type = 'info', title, description, durationMs = 4000 }: ToastOptions) => {
      seqRef.current += 1
      const id = `toast-${seqRef.current}`
      setItems((prev) => [...prev, { id, type, title, description, durationMs }])
      if (durationMs > 0) {
        window.setTimeout(() => {
          dismiss(id)
        }, durationMs)
      }
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {items.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-4 right-4 z-[1400] flex flex-col gap-2.5 w-[calc(100%-32px)] max-w-[380px]"
        >
          {items.map((item) => (
            <div key={item.id} className="pointer-events-auto">
              <ToastCard
                type={item.type}
                title={item.title}
                description={item.description}
                onDismiss={() => dismiss(item.id)}
              />
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}
