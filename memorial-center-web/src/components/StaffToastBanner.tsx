import { animate } from 'animejs'
import { CheckCircle2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../utils/motion'

interface StaffToastBannerProps {
  message: string | null
  onDismiss: () => void
}

export function StaffToastBanner({ message, onDismiss }: StaffToastBannerProps) {
  const toastRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!message) return

    const el = toastRef.current
    const anim =
      el && !prefersReducedMotion()
        ? animate(el, {
            opacity: [0, 1],
            translateY: [-6, 0],
            duration: 180,
            ease: 'outQuad',
          })
        : null

    const timer = window.setTimeout(() => {
      onDismiss()
    }, 3200)

    return () => {
      anim?.revert()
      window.clearTimeout(timer)
    }
  }, [message, onDismiss])

  if (!message) return null

  return (
    <div
      ref={toastRef}
      role="status"
      className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xs"
      style={{
        backgroundColor: '#E8F4EE',
        borderColor: '#B8DEC9',
        color: 'var(--color-status-available)',
      }}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}
