import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, MapPin } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { InquiryStatusBadge } from '../../components/InquiryStatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../components/ui/toastContext'
import { accountService } from '../../services/accountService'
import type { CustomerHoldItem } from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatPhp } from './accountFormat'

type HoldFilter = 'All' | 'Active' | 'Completed' | 'Released'

const HOLD_STEPS = [
  'Sent',
  'Approved by sales',
  'Payment at office',
  'Lot sold to you',
] as const

function getActiveStep(status: CustomerHoldItem['status']): number {
  switch (status) {
    case 'Pending':
      return 1
    case 'Approved - Awaiting Payment':
      return 2
    case 'Completed':
      return 4
    case 'Released':
      return 0
  }
}

export function AccountHoldsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [filter, setFilter] = useState<HoldFilter>('All')
  const [cancelTarget, setCancelTarget] = useState<CustomerHoldItem | null>(null)

  const holdsQuery = useQuery({
    queryKey: ['account', 'holds', user?.id],
    queryFn: () => accountService.getHoldsAndInquiries(),
    enabled: user?.role === 'Customer',
  })

  const cancelMutation = useMutation({
    mutationFn: (holdId: string) => accountService.cancelHold(holdId),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['account'] })
      void queryClient.invalidateQueries({ queryKey: ['inquiries'] })
      void queryClient.invalidateQueries({ queryKey: ['lots'] })
      toast({
        type: 'success',
        title: 'Hold cancelled',
        description: `${updated.lotCode} has been released back to the park map.`,
      })
      setCancelTarget(null)
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Unable to cancel hold',
        description: 'Please try again or contact the park office.',
      })
    },
  })

  const filtered = useMemo(() => {
    const list = holdsQuery.data ?? []
    if (filter === 'All') return list
    if (filter === 'Active') {
      return list.filter(
        (h) => h.status === 'Pending' || h.status === 'Approved - Awaiting Payment',
      )
    }
    return list.filter((h) => h.status === filter)
  }, [holdsQuery.data, filter])

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Inquiries &amp; holds
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Track every inquiry and 7-day hold you’ve sent to the park
          </p>
        </div>

        <Link to="/home?slide=map&tab=browse">
          <Button>Request a new hold</Button>
        </Link>
      </header>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Active', 'Completed', 'Released'] as const).map((chip) => {
          const active = filter === chip
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setFilter(chip)}
              className="rounded-full border px-3.5 py-1.5 text-label-s font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: active
                  ? 'var(--color-brand-primary)'
                  : 'var(--color-surface-card)',
                borderColor: active
                  ? 'var(--color-brand-primary)'
                  : 'var(--color-border-subtle)',
                color: active ? 'var(--color-ink-inverse)' : 'var(--color-ink-secondary)',
              }}
            >
              {chip}
            </button>
          )
        })}
      </div>

      {holdsQuery.isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            />
          ))}
        </div>
      ) : holdsQuery.isError ? (
        <DataState
          kind="error"
          title="Unable to load your inquiries and holds."
          onAction={() => void holdsQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="empty"
            title="No inquiries or holds yet"
            description="Find a lot on the park map and tap Send Inquiry or Request 7-day Hold. Your requests and their status will show up here."
            actionSlot={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/home?slide=packages">
                  <Button kind="secondary">Compare packages</Button>
                </Link>
                <Link to="/home?slide=map&tab=browse">
                  <Button kind="primary">Open the park map</Button>
                </Link>
              </div>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isHold = item.type === 'Hold Request'
            const isActive =
              item.status === 'Pending' || item.status === 'Approved - Awaiting Payment'
            const completedSteps = getActiveStep(item.status)
            const mapHref = `/home?slide=map&section=${encodeURIComponent(item.sectionId)}&lot=${encodeURIComponent(item.lotId)}`

            return (
              <article
                key={item.id}
                className="rounded-[var(--radius-xl)] border p-6 space-y-5"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                      {isHold ? '7-day hold' : 'Inquiry'} ·{' '}
                      <span className="text-mono-s font-bold">{item.lotCode}</span>
                    </h2>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      <span className="text-mono-s">{item.id}</span> · Sent{' '}
                      {formatDateLong(item.submittedAt)}
                    </p>
                  </div>
                  <InquiryStatusBadge status={item.status} />
                </div>

                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-body-s">
                  <div>
                    <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Lot
                    </dt>
                    <dd className="font-medium">
                      {item.lotCode} · {item.sectionName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Price
                    </dt>
                    <dd className="font-medium tabular-nums">{formatPhp(item.price)}</dd>
                  </div>
                  <div>
                    <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Down payment
                    </dt>
                    <dd className="font-medium tabular-nums">{formatPhp(item.downPayment)}</dd>
                  </div>
                  <div>
                    <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      {item.expiresAt
                        ? 'Hold expires'
                        : item.handledBy
                          ? 'Handled by'
                          : 'Status note'}
                    </dt>
                    <dd className="font-medium">
                      {item.expiresAt
                        ? formatDateLong(item.expiresAt)
                        : (item.handledBy ?? item.releaseReason ?? '—')}
                    </dd>
                  </div>
                </dl>

                {isHold && isActive && (
                  <>
                    <div className="grid gap-2 sm:grid-cols-4">
                      {HOLD_STEPS.map((label, idx) => {
                        const done = idx < completedSteps
                        return (
                          <div key={label} className="flex items-center gap-2 text-caption">
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold"
                              style={{
                                backgroundColor: done
                                  ? 'var(--color-brand-primary)'
                                  : 'var(--color-surface-canvas)',
                                borderColor: done
                                  ? 'var(--color-brand-primary)'
                                  : 'var(--color-border-subtle)',
                                color: done
                                  ? 'var(--color-ink-inverse)'
                                  : 'var(--color-ink-secondary)',
                              }}
                            >
                              {done ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                            </span>
                            <span
                              style={{
                                color: done
                                  ? 'var(--color-ink-primary)'
                                  : 'var(--color-ink-secondary)',
                              }}
                            >
                              {label}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] p-4 text-body-s"
                      style={{ backgroundColor: 'var(--color-surface-subtle)' }}
                    >
                      <p style={{ color: 'var(--color-ink-primary)' }}>
                        Bring a valid ID and pay the down payment at the park office
                        {item.expiresAt ? ` before ${formatDateLong(item.expiresAt)}` : ''}.
                        If unpaid, the hold is released and the lot becomes available again.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link to={mapHref}>
                          <Button
                            kind="secondary"
                            size="sm"
                            leftIcon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            Get directions
                          </Button>
                        </Link>
                        <Button
                          kind="destructive"
                          size="sm"
                          onClick={() => setCancelTarget(item)}
                        >
                          Cancel hold
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {item.replyNote && (
                  <p
                    className="rounded-[var(--radius-lg)] border px-4 py-3 text-body-s"
                    style={{
                      backgroundColor: 'var(--color-surface-canvas)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-ink-secondary)',
                    }}
                  >
                    {item.replyNote}
                  </p>
                )}

                {item.status === 'Released' && item.releaseReason && (
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Reason: <strong>{item.releaseReason}</strong>
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        kind="destructive"
        title="Cancel this hold?"
        subtitle={
          cancelTarget
            ? `Cancelling ${cancelTarget.id} will immediately release ${cancelTarget.lotCode} back to Available on the park map.`
            : undefined
        }
        onClose={() => setCancelTarget(null)}
        footer={
          <>
            <Button kind="secondary" onClick={() => setCancelTarget(null)}>
              Keep hold
            </Button>
            <Button
              kind="destructive"
              loading={cancelMutation.isPending}
              onClick={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
            >
              Cancel hold
            </Button>
          </>
        }
      >
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          Another family will be able to inquire about or reserve this plot once released.
        </p>
      </Modal>
    </div>
  )
}
