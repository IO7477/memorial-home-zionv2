import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Building2, Download, Landmark } from 'lucide-react'
import { useState } from 'react'
import { PaymentStatusBadge } from '../../components/PaymentStatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { useToast } from '../../components/ui/toastContext'
import { accountService, computePlanTotals } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatPhp } from './accountFormat'

export function AccountPaymentsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [showAll, setShowAll] = useState(false)

  const plansQuery = useQuery({
    queryKey: ['account', 'plans', user?.id],
    queryFn: () => accountService.getInstallmentPlans(),
    enabled: user?.role === 'Customer',
  })

  if (plansQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            />
          ))}
        </div>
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
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="empty"
            title="No active payment schedule"
            description="When you purchase a lot on installment, your monthly schedule and official receipts appear here."
          />
        </div>
      </div>
    )
  }

  const totals = computePlanTotals(plan)
  const firstOverdue = totals.overdueInstallments[0] ?? null
  const defaultRows = plan.installments.filter(
    (inst) => inst.number >= Math.max(1, (totals.nextInstallment?.number ?? 14) - 3),
  )
  const visibleRows = showAll ? plan.installments : defaultRows.slice(0, 6)

  function handleDownloadStatement() {
    if (!plan) return
    const rows = [
      ['Installment #', 'Due Date', 'Amount (PHP)', 'Status', 'Official Receipt'],
      ...plan.installments.map((i) => [
        String(i.number),
        i.dueDate,
        i.amount.toFixed(2),
        i.status,
        i.receiptNumber ?? '',
      ]),
    ]
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n')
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Payments
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="text-mono-s">{plan.lotCode}</span> · {plan.termMonths}-month
            installment plan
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border px-4 py-3.5"
          style={{
            backgroundColor: 'var(--color-status-error-soft)',
            borderColor: 'var(--color-lot-maintenance-border)',
            color: 'var(--color-status-error)',
          }}
        >
          <div className="flex items-center gap-2.5 text-body-s">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span style={{ color: 'var(--color-ink-primary)' }}>
              Installment {firstOverdue.number} ({formatPhp(firstOverdue.amount)}) was due{' '}
              {formatDateLong(firstOverdue.dueDate)} and is overdue. Please pay at the park
              office or send a bank transfer with your lot code.
            </span>
          </div>
          <a href="#how-to-pay">
            <Button kind="secondary" size="sm">
              How to pay
            </Button>
          </a>
        </div>
      )}

      {/* 4 Summary Cards */}
      <section aria-label="Payment totals" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total price', value: formatPhp(plan.totalPrice), tone: 'default' },
          { label: 'Paid so far', value: formatPhp(totals.paidAmount), tone: 'success' },
          { label: 'Balance', value: formatPhp(totals.balance), tone: 'default' },
          firstOverdue
            ? {
                label: 'Overdue',
                value: formatPhp(totals.overdueTotal),
                tone: 'error',
              }
            : {
                label: 'Next due',
                value: totals.nextInstallment
                  ? formatDateLong(totals.nextInstallment.dueDate)
                  : 'Paid in full',
                tone: 'default',
              },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[var(--radius-xl)] border p-5 space-y-1"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              {card.label}
            </p>
            <p
              className="text-[24px] leading-8 font-medium tabular-nums"
              style={{
                fontFamily: 'var(--font-display)',
                color:
                  card.tone === 'error'
                    ? 'var(--color-status-error)'
                    : card.tone === 'success'
                      ? 'var(--color-status-success)'
                      : 'var(--color-ink-primary)',
              }}
            >
              {card.value}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Payment Schedule Table */}
        <section
          className="lg:col-span-2 rounded-[var(--radius-xl)] border overflow-hidden"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            className="border-b px-6 py-4"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Payment schedule
            </h2>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              Due on the 5th of each month
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-overline"
                  style={{
                    backgroundColor: 'var(--color-surface-canvas)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <th className="px-6 py-2.5">#</th>
                  <th className="px-4 py-2.5">Due date</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-6 py-2.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                {visibleRows.map((row) => (
                  <tr key={row.number} className="text-body-s">
                    <td className="px-6 py-3.5 tabular-nums font-medium">{row.number}</td>
                    <td className="px-4 py-3.5">{formatDateLong(row.dueDate)}</td>
                    <td className="px-4 py-3.5 tabular-nums font-medium">
                      {formatPhp(row.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusBadge status={row.status} size="sm" />
                    </td>
                    <td className="px-6 py-3.5 text-right text-mono-s">
                      {row.receiptNumber ? (
                        <span style={{ color: 'var(--color-brand-primary)' }}>
                          {row.receiptNumber}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-ink-secondary)' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            className="border-t px-6 py-3"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="text-label-s font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              {showAll
                ? 'Show fewer installments'
                : `Show all ${plan.termMonths} installments →`}
            </button>
          </div>
        </section>

        {/* How to Pay */}
        <section
          id="how-to-pay"
          className="rounded-[var(--radius-xl)] border p-6 space-y-5 h-fit"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              How to pay
            </h2>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              Payments are recorded by the park cashier
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Building2
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--color-brand-primary)' }}
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-body-s">
                <p className="font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  At the park office
                </p>
                <p style={{ color: 'var(--color-ink-secondary)' }}>
                  Cash or check · Mon–Sat, 8 AM – 5 PM. You get an official receipt right
                  away.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Landmark
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--color-brand-primary)' }}
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-body-s">
                <p className="font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  Bank transfer
                </p>
                <p style={{ color: 'var(--color-ink-secondary)' }}>
                  Use the bank details on your Contract to Sell. Email the deposit slip
                  and your lot code to care@memorialhomezion.ph.
                </p>
              </div>
            </div>
          </div>

          <div
            className="rounded-[var(--radius-lg)] p-3.5 text-caption space-y-0.5"
            style={{ backgroundColor: 'var(--color-surface-subtle)' }}
          >
            <p className="font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
              Questions?
            </p>
            <p style={{ color: 'var(--color-ink-secondary)' }}>
              Call (075) 582-4190 or +63 917 842 1904.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
