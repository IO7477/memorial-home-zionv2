import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Download } from 'lucide-react'
import { useState } from 'react'
import { PaymentStatusBadge } from '../../components/PaymentStatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { StatusPill } from '../../components/ui/StatusPill'
import { useToast } from '../../components/ui/toastContext'
import { accountService, computePlanTotals } from '../../services/accountService'
import type { Installment, InstallmentPlan } from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatMonthYear, formatPhp } from './accountFormat'
import { dueCountdownLabel, installmentStrip } from './accountInsights'
import { AccountCard, HowToPayCard, PlanBar, PlanTimeline, RingProgress } from './AccountVisuals'
import { useNow } from './useNow'

/** What is owed now (overdue months, or the next one), then the two most recent payments. */
function scheduleHighlights(plan: InstallmentPlan, nextNumber: number | null): Installment[] {
  const owed = plan.installments.filter((i) => i.status === 'Overdue' || i.number === nextNumber)
  const lastPaid = plan.installments.filter((i) => i.status === 'Paid').slice(-2).reverse()
  return [...owed, ...lastPaid]
}

const ROW_GRID =
  'grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[2.5rem_minmax(0,1fr)_7rem_8.5rem_7.5rem]'

export function AccountPaymentsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const now = useNow()
  const [showAll, setShowAll] = useState(false)

  const plansQuery = useQuery({
    queryKey: ['account', 'plans', user?.id],
    queryFn: () => accountService.getInstallmentPlans(),
    enabled: user?.role === 'Customer',
  })

  if (plansQuery.isLoading) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading payments">
        <div className="h-12 w-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        <div className="h-32 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
        <div className="h-72 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/40" />
      </div>
    )
  }

  if (plansQuery.isError) {
    return (
      <DataState
        kind="error"
        title="We couldn’t load your payment schedule."
        onAction={() => void plansQuery.refetch()}
      />
    )
  }

  const plan = plansQuery.data?.[0] ?? null

  if (!plan) {
    return (
      <div className="space-y-6">
        <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
          Payments
        </h1>
        <AccountCard padded={false}>
          <DataState
            kind="empty"
            title="No payment schedule"
            description="A lot bought on installment shows its monthly schedule and receipts here."
          />
        </AccountCard>
      </div>
    )
  }

  const totals = computePlanTotals(plan)
  const firstOverdue = totals.overdueInstallments[0] ?? null
  const nextNumber = installmentStrip(plan).find((s) => s.state === 'next')?.number ?? null
  const rows = showAll ? plan.installments : scheduleHighlights(plan, nextNumber)

  function handleDownloadStatement() {
    if (!plan) return
    const csvRows = [
      ['Installment #', 'Due Date', 'Amount (PHP)', 'Status', 'Official Receipt'],
      ...plan.installments.map((i) => [
        String(i.number),
        i.dueDate,
        i.amount.toFixed(2),
        i.status,
        i.receiptNumber ?? '',
      ]),
    ]
    const csv = csvRows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `statement-${plan.lotCode}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast({
      type: 'success',
      title: 'Statement downloaded',
      description: `Saved statement-${plan.lotCode}.csv`,
    })
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Payments
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="text-mono-s">{plan.lotCode}</span> · {plan.termMonths} monthly installments
            {totals.finalDueDate ? ` · ends ${formatMonthYear(totals.finalDueDate)}` : ''}
          </p>
        </div>

        <Button
          kind="secondary"
          leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          onClick={handleDownloadStatement}
        >
          Download statement
        </Button>
      </header>

      {firstOverdue && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border px-4 py-3"
          style={{
            backgroundColor: 'var(--color-status-error-soft)',
            borderColor: 'var(--color-lot-maintenance-border)',
          }}
        >
          <p className="flex items-center gap-2.5 text-body-s" style={{ color: 'var(--color-ink-primary)' }}>
            <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--color-status-error)' }} aria-hidden="true" />
            <span>
              {formatPhp(totals.overdueTotal)} is overdue since {formatDateLong(firstOverdue.dueDate)}.
            </span>
          </p>
          <a href="#how-to-pay">
            <Button kind="secondary" size="sm">
              How to pay
            </Button>
          </a>
        </div>
      )}

      <AccountCard className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-5">
            <RingProgress
              value={totals.percentPaid / 100}
              size={120}
              stroke={12}
              label={`${totals.percentPaid}% of ${formatPhp(plan.totalPrice)} paid`}
            >
              <span className="text-display-m tabular-nums leading-none" style={{ color: 'var(--color-brand-primary)' }}>
                {totals.percentPaid}%
              </span>
              <span className="mt-1 text-[11px] leading-none" style={{ color: 'var(--color-ink-secondary)' }}>
                paid
              </span>
            </RingProgress>
            <div className="min-w-0 space-y-1">
              <p className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
                Paid so far
              </p>
              <p className="text-display-l tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                {formatPhp(totals.paidAmount)}
              </p>
              <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                of {formatPhp(plan.totalPrice)} · {formatPhp(plan.monthlyAmount)} a month
              </p>
            </div>
          </div>
          <PlanBar plan={plan} totals={totals} />
        </div>
        <div className="min-w-0 lg:border-l lg:pl-6" style={{ borderColor: 'var(--color-border-subtle)' }}>
          <PlanTimeline plan={plan} />
        </div>
      </AccountCard>

      <div className="grid gap-5 xl:grid-cols-12">
        <AccountCard padded={false} label="Payment schedule" className="self-start xl:col-span-8">
          <h2 className="px-5 pb-2 pt-4 text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
            Schedule
          </h2>

          <div
            className={`${ROW_GRID} hidden border-y px-5 py-2 text-overline sm:grid`}
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
            }}
            aria-hidden="true"
          >
            <span>#</span>
            <span>Due date</span>
            <span className="text-right">Amount</span>
            <span>Status</span>
            <span className="text-right">Receipt</span>
          </div>

          <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
            {rows.map((row) => {
              const isNext = row.number === nextNumber
              return (
                <li
                  key={row.number}
                  className={`${ROW_GRID} px-5 py-3 text-body-s`}
                  style={isNext ? { backgroundColor: 'var(--color-brand-accent-soft)' } : undefined}
                >
                  <span className="tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                    <span className="sr-only">Installment </span>#{row.number}
                  </span>
                  <span className="font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                    {formatDateLong(row.dueDate)}
                  </span>
                  <span className="text-right font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                    {formatPhp(row.amount)}
                  </span>
                  <span className="col-start-2 sm:col-start-auto">
                    {isNext ? (
                      <StatusPill tone="accent" size="sm">
                        {dueCountdownLabel(row.dueDate, now)}
                      </StatusPill>
                    ) : (
                      <PaymentStatusBadge status={row.status} size="sm" />
                    )}
                  </span>
                  <span className="text-right text-mono-s">
                    {row.receiptNumber ? (
                      <span style={{ color: 'var(--color-brand-primary)' }}>{row.receiptNumber}</span>
                    ) : (
                      <span style={{ color: 'var(--color-ink-secondary)' }} aria-label="No receipt yet">
                        —
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="border-t px-5 py-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              className="text-label-s font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              {showAll ? 'Show fewer' : `Show all ${plan.termMonths} installments`}
            </button>
          </div>
        </AccountCard>

        <HowToPayCard now={now} className="self-start xl:col-span-4" />
      </div>
    </div>
  )
}
