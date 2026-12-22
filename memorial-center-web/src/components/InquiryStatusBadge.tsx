import type { InquiryStatus } from '../types/schemas'
import { InquiryStatusPill } from './ui/StatusPill'

interface InquiryStatusBadgeProps {
  status: InquiryStatus
  size?: 'sm' | 'md'
}

/** Kept for existing call sites; renders the shared, AA-contrast StatusPill. */
export function InquiryStatusBadge({ status, size = 'md' }: InquiryStatusBadgeProps) {
  return <InquiryStatusPill status={status} size={size} />
}
