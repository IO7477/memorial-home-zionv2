import { useEffect } from 'react'
import { ToastCard } from './ui/Toast'
import type { ToastType } from './ui/toastContext'

interface StaffToastBannerProps {
  message: string | null
  description?: string
  type?: ToastType
  onDismiss: () => void
}

export function StaffToastBanner({
  message,
  description,
  type = 'success',
  onDismiss,
}: StaffToastBannerProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => {
      onDismiss()
    }, 3600)
    return () => {
      window.clearTimeout(timer)
    }
  }, [message, onDismiss])

  if (!message) return null

  return (
    <ToastCard
      type={type}
      title={message}
      description={description}
      onDismiss={onDismiss}
    />
  )
}
