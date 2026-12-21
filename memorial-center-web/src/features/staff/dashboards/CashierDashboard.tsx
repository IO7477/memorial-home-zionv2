import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Clock,
  CreditCard,
  Plus,
  Receipt,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { DataState } from '../../../components/ui/DataState'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import { useAuth } from '../../auth/authContext'
import {
  AnimatedNumber,
  DashboardErrorBanner,
  DashboardHeader,
  DashboardSkeleton,
  DonutRing,
  StatCard,
} from './DashboardPrimitives'
import {
  formatPhpCompact,
  formatShortDate,
  getFirstName,
} from './dashboardFormat'

export function CashierDashboard() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10))

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })

  const isLoading = lotsQuery.isLoading || inquiriesQuery.isLoading || paymentsQuery.isLoading
  const isError = lotsQuery.isError || inquiriesQuery.isError || paymentsQuery.isError

  const stats = useMemo(() => {
    const lots = lotsQuery.data ?? []
    const inquiries = inquiriesQuery.data ?? []
    const payments = paymentsQuery.data ?? []

    const lotsById = new Map(lots.map((l) => [l.id, l]))
    const awaiting = inquiries
      .filter((i) => i.status === 'Approved - Awaiting Payment')
      .map((i) => ({
        ...i,
        price: lotsById.get(i.lotId)?.price ?? 0,
        lotType: lotsById.get(i.lotId)?.type ?? 'Lot',
      }))

    const monthKey = todayKey.slice(0, 7)

    const todayPayments = payments.filter((p) => p.createdAt.slice(0, 10) === todayKey)
    const monthPayments = payments.filter((p) => p.createdAt.slice(0, 7) === monthKey)

    const collectedToday = todayPayments.reduce((sum, p) => sum + p.amount, 0)
    const collectedMonth = monthPayments.reduce((sum, p) => sum + p.amount, 0)
    const collectedTotal = payments.reduce((sum, p) => sum + p.amount, 0)

    const byMethod = {
      'Bank Transfer': 0,
      Cash: 0,
      Check: 0,
    }
    for (const p of payments) {
      byMethod[p.method] += p.amount
    }

    return {
      awaiting,
      awaitingTotal: awaiting.reduce((sum, item) => sum + item.price, 0),
      todayPayments,
      collectedToday,
      collectedMonth,
      collectedTotal,
      byMethod,
      recentReceipts: [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
      receiptCount: payments.length,
    }
  }, [lotsQuery.data, inquiriesQuery.data, paymentsQuery.data, todayKey])

  const filteredAwaiting = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return stats.awaiting.slice(0, 5)
    return stats.awaiting
      .filter(
        (item) =>
          item.customerName.toLowerCase().includes(q) ||
          item.lotCode.toLowerCase().includes(q),
      )
      .slice(0, 5)
  }, [stats.awaiting, search])

  const methodTotal = Math.max(stats.collectedTotal, 1)

  function handleRetryAll() {
    void lotsQuery.refetch()
    void inquiriesQuery.refetch()
    void paymentsQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={
          stats.awaiting.length === 0
            ? `No holds awaiting payment · ${formatPhpCompact(stats.collectedToday)} collected across ${stats.todayPayments.length} receipts today`
            : `${stats.awaiting.length} approved hold${stats.awaiting.length === 1 ? '' : 's'} awaiting payment · ${formatPhpCompact(stats.collectedToday)} collected across ${stats.todayPayments.length} receipts today`
        }
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search receipts, holds, payers…"
        showBell={false}
        primaryAction={
          <Link to="/staff/payments">
            <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
              Record Payment
            </Button>
          </Link>
        }
      />

      {isError && (
        <DashboardErrorBanner
          message="Payment totals couldn’t refresh. Please check your connection and retry."
          onRetry={handleRetryAll}
        />
      )}

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section aria-label="Cashier KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Awaiting payment"
              value={<AnimatedNumber value={stats.awaiting.length} />}
              subtext={stats.awaiting.length === 0 ? 'Nothing to collect' : 'Approved holds'}
              icon={Clock}
              sparkPoints={[0, 1, 1, 2, 1, stats.awaiting.length, stats.awaiting.length]}
            />
            <StatCard
              label="Collected today"
              value={<AnimatedNumber value={stats.collectedToday} format={formatPhpCompact} />}
              subtext={`${stats.todayPayments.length} receipts issued`}
              subtextTone="positive"
              icon={CreditCard}
              sparkPoints={[0, 1, 2, 2, 3, stats.todayPayments.length, stats.todayPayments.length]}
            />
            <StatCard
              label="Collected this month"
              value={<AnimatedNumber value={stats.collectedMonth} format={formatPhpCompact} />}
              subtext={`${stats.receiptCount} total receipts`}
              subtextTone="positive"
              icon={TrendingUp}
              sparkPoints={[0, 1, 2, 3, 2, 4, stats.receiptCount]}
            />
            <StatCard
              label="Overdue installments"
              value="0"
              subtext="Installments arrive in Phase 3"
              icon={AlertCircle}
              iconTone="brand"
              sparkPoints={[0, 0, 0, 0, 0, 0, 0]}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Approved holds awaiting payment */}
            <section
              className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Approved holds awaiting payment
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Ready for cashier intake and Official Receipt issuance
                  </p>
                </div>

                {stats.awaiting.length > 0 && (
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-caption font-semibold"
                    style={{
                      backgroundColor: 'var(--color-brand-accent-soft)',
                      borderColor: 'var(--color-lot-reserved-border)',
                      color: 'var(--color-brand-accent-ink)',
                    }}
                  >
                    {stats.awaiting.length} awaiting · {formatPhpCompact(stats.awaitingTotal)}
                  </span>
                )}
              </div>

              {filteredAwaiting.length === 0 ? (
                <DataState
                  kind={search.trim() ? 'no-results' : 'empty'}
                  title={search.trim() ? 'No matching holds' : 'No holds awaiting payment'}
                  description={
                    search.trim()
                      ? 'Try searching another payer name or lot code.'
                      : 'When a sales agent approves a hold, it appears here ready to record payment.'
                  }
                  onAction={search.trim() ? () => setSearch('') : undefined}
                  className="py-8"
                />
              ) : (
                <ul className="space-y-2.5">
                  {filteredAwaiting.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border px-4 py-3"
                      style={{
                        borderColor: 'var(--color-border-subtle)',
                        backgroundColor: 'var(--color-surface-canvas)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                          {item.customerName}
                        </p>
                        <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          {item.lotType} · {formatShortDate(item.createdAt)}
                        </p>
                      </div>

                      <span
                        className="rounded-[var(--radius-sm)] border px-2 py-0.5 text-mono-s font-medium"
                        style={{
                          backgroundColor: 'var(--color-surface-card)',
                          borderColor: 'var(--color-border-subtle)',
                          color: 'var(--color-ink-primary)',
                        }}
                      >
                        {item.lotCode}
                      </span>

                      <span
                        className="text-label-m font-semibold tabular-nums"
                        style={{ color: 'var(--color-ink-primary)' }}
                      >
                        {formatPhpCompact(item.price)}
                      </span>

                      <Link to="/staff/payments">
                        <Button size="sm" kind="primary">
                          Record Payment
                        </Button>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex justify-end">
                <Link
                  to="/staff/payments"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>View full queue</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Collections by payment method */}
            <section
              className="rounded-[var(--radius-xl)] border p-6 space-y-5"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                  Collections by payment method
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {formatPhpCompact(stats.collectedTotal)} gross total
                </p>
              </div>

              <div className="flex justify-center py-1">
                <DonutRing
                  size={140}
                  strokeWidth={18}
                  centerPrimary={formatPhpCompact(stats.collectedTotal)}
                  centerSecondary={`${stats.receiptCount} receipts`}
                  segments={[
                    { label: 'Bank Transfer', value: stats.byMethod['Bank Transfer'], color: 'var(--color-brand-primary)' },
                    { label: 'Cash', value: stats.byMethod.Cash, color: 'var(--color-brand-accent)' },
                    { label: 'Check', value: stats.byMethod.Check, color: 'var(--color-lot-sold)' },
                  ]}
                />
              </div>

              <dl className="space-y-2.5">
                {(
                  [
                    { label: 'Bank Transfer', amount: stats.byMethod['Bank Transfer'], color: 'var(--color-brand-primary)' },
                    { label: 'Cash', amount: stats.byMethod.Cash, color: 'var(--color-brand-accent)' },
                    { label: 'Check', amount: stats.byMethod.Check, color: 'var(--color-lot-sold)' },
                  ] as const
                ).map((item) => {
                  const pct = stats.collectedTotal > 0 ? Math.round((item.amount / methodTotal) * 100) : 0
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-caption"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    >
                      <dt className="flex items-center gap-2" style={{ color: 'var(--color-ink-primary)' }}>
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="font-medium">{item.label}</span>
                        <span style={{ color: 'var(--color-ink-secondary)' }}>{pct}%</span>
                      </dt>
                      <dd className="font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                        {formatPhpCompact(item.amount)}
                      </dd>
                    </div>
                  )
                })}
              </dl>

              <p
                className="rounded-[var(--radius-md)] px-3 py-2 text-center text-caption"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  color: 'var(--color-ink-secondary)',
                }}
              >
                Checks clear within 3 banking days
              </p>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section
              className="rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                  Overdue & upcoming installments
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Installment schedules will appear here once Phase 3 connects payment plans
                </p>
              </div>
              <DataState
                kind="empty"
                title="No overdue installments"
                description="All installment accounts are currently up to date."
                className="py-6"
              />
            </section>

            <section
              className="rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Recent receipts issued
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Latest Official Receipts logged
                  </p>
                </div>
                <Link
                  to="/staff/payments"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>All receipts</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {stats.recentReceipts.length === 0 ? (
                <DataState
                  kind="empty"
                  title="No receipts issued yet"
                  description="Record an approved hold payment to issue your first Official Receipt."
                  className="py-6"
                />
              ) : (
                <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {stats.recentReceipts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Receipt className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                            {p.receiptNumber}{' '}
                            <span className="font-normal" style={{ color: 'var(--color-ink-secondary)' }}>
                              · {p.lotCode}
                            </span>
                          </p>
                          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {p.recordedBy} · {formatShortDate(p.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className="rounded-full px-2 py-0.5 text-caption font-medium"
                          style={{
                            backgroundColor: 'var(--color-surface-subtle)',
                            color: 'var(--color-brand-primary)',
                          }}
                        >
                          {p.method}
                        </span>
                        <span className="text-label-m font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                          {formatPhpCompact(p.amount)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
