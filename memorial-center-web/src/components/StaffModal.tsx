import type { ReactNode } from 'react'
import { Modal, type ModalKind } from './ui/Modal'

interface StaffModalProps {
  open: boolean
  title: string
  subtitle?: string
  kind?: ModalKind
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}

export function StaffModal({
  open,
  title,
  subtitle,
  kind = 'confirm',
  onClose,
  footer,
  children,
}: StaffModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      subtitle={subtitle}
      kind={kind}
      onClose={onClose}
      footer={footer}
      maxWidthClass="max-w-lg"
    >
      {children}
    </Modal>
  )
}
