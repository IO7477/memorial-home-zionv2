import { useQuery } from '@tanstack/react-query'
import { AlertCircle, CalendarDays, Clock, Plus, Receipt } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { StatusPill, type StatusPillTone } from '../../../components/ui/StatusPill'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import type { InstallmentAccount, PaymentMethod } from '../../../types/schemas'
import { useAuth } from '../../auth/authContext'
import { RecordPaymentDialog } from '../payments/RecordPaymentDialog'
import { nextReceiptNumber, type PaymentTarget } from '../payments/receipts'
import {
  ActionQueueCard,
  ActionQueueList,
  ActionQueueRow,
  DashboardCard,
  DashboardShell,
  KpiStatCard,
  LotCodeChip,
  ViewAllLink,
  type CardState,
} from './DashboardShell'
import { formatPhpCompact, formatShortDate, formatTodayLabel, getFirstName } from './dashboardFormat'

const METHOD_TONE: Record<PaymentMethod, StatusPillTone> = {
  Cash: 'success',
  'Bank Transfer': 'info',
  Check: 'accent',
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function queryState(q: { isLoading: boolean; isError: boolean }, isEmpty = false): CardState {
  if (q.isLoading) return 'loading'
  if (q.isError) return 'error'
  return isEmpty ? 'empty' : 'ready'
}

export function CashierDashboard() {
  const { user } = useAuth()
  const [referenceDate] = useState(() => new Date())
  const todayKey = toLocalDateKey(referenceDate.toISOString())
  const monthKey = todayKey.slice(0, 7)
  const monthName = referenceDate.toLocaleDateString('en-PH', { month: 'long' })
  const [search, setSearch] = useState('')
  const [target, setTarget] = useState<PaymentTarget | null>(null)

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })
  const installmentsQuery = useQuery({
    queryKey: ['payments', 'installment-accounts'],
    queryFn: () => paymentService.getInstallmentAccounts(referenceDate),
  })

  const lotsById = useMemo(() => new Map((lotsQuery.data ?? []).map((l) => [l.id, l])), [lotsQuery.data])

  const awaiting = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = (inquiriesQuery.data ?? [])
      .filter((i) => i.status === 'Approved - Awaiting Payment')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((i) => ({ ...i, price: lotsById.get(i.lotId)?.price ?? 0, lotType: lotsById.get(i.lotId)?.type ?? 'Lot' }))
    return {
      all,
      total: all.reduce((sum, i) => sum + i.price, 0),
      visible: q ? all.filter((i) => i.customerName.toLowerCase().includes(q) || i.lotCode.toLowerCase().includes(q)) : all,
    }
  }, [inquiriesQuery.data, lotsById, search])

  const receipts = useMemo(() => {
    const payments = [...(paymentsQuery.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const today = payments.filter((p) => toLocalDateKey(p.createdAt) === todayKey)
    const month = payments.filter((p) => toLocalDateKey(p.createdAt).slice(0, 7) === monthKey)
    return {
      payments,
      recent: payments.slice(0, 5),
      todayCount: today.length,
      todayTotal: today.reduce((sum, p) => sum + p.amount, 0),
      monthCount: month.length,
      monthTotal: month.reduce((sum, p) => sum + p.amount, 0),
    }
  }, [paymentsQuery.data, todayKey, monthKey])

  const overdue = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = (installmentsQuery.data ?? []).filter((a) => a.overdueCount > 0).sort((a, b) => b.daysOverdue - a.daysOverdue)
    return {
      count: all.length,
      total: all.reduce((sum, a) => sum + a.overdueAmount, 0),
      visible: (q ? all.filter((a) => a.customerName.toLowerCase().includes(q) || a.lotCode.toLowerCase().includes(q)) : all).slice(0, 5),
    }
  }, [installmentsQuery.data, search])

  const receiptNumber = useMemo(() => nextReceiptNumber(receipts.payments), [receipts.payments])

  function openHold(item: (typeof awaiting.all)[number]) {
    setTarget({
      kind: 'hold',
      inquiryId: item.id,
      lotId: item.lotId,
      lotCode: item.lotCode,
      customerName: item.customerName,
      lotPrice: item.price,
    })
  }

  function openInstallment(account: InstallmentAccount) {
    setTarget({ kind: 'installment', account })
  }

  const inquiriesState = queryState(inquiriesQuery)
  const paymentsState = queryState(paymentsQuery)
  const installmentsState = queryState(installmentsQuery)
  const kpi = (s: CardState) => (s === 'empty' ? 'ready' : s)

  return (
    <>
      <DashboardShell
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={
          inquiriesState === 'ready'
            ? `${formatTodayLabel()} · ${awaiting.all.length} approved hold${awaiting.all.length === 1 ? '' : 's'} awaiting payment`
            : formatTodayLabel()
        }
        search={{ value: search, onChange: setSearch, placeholder: 'Search holds and plans by name or lot…' }}
        primaryAction={
          <Button
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            disabled={awaiting.all.length === 0}
            title={awaiting.all.length === 0 ? 'No approved holds are waiting for payment' : undefined}
            onClick={() => awaiting.all[0] && openHold(awaiting.all[0])}
          >
            Record Payment
          </Button>
        }
        kpis={
          <>
            <KpiStatCard
              label="Awaiting payment"
              value={String(awaiting.all.length)}
              sub={awaiting.all.length > 0 ? formatPhpCompact(awaiting.total) : 'No approved holds'}
              icon={Clock}
              state={inquiriesQuery.isLoading || lotsQuery.isLoading ? 'loading' : kpi(inquiriesState)}
              onRetry={() => void inquiriesQuery.refetch()}
            />
            <KpiStatCard
              label="Collected today"
              value={formatPhpCompact(receipts.todayTotal)}
              sub={`${receipts.todayCount} receipt${receipts.todayCount === 1 ? '' : 's'} issued`}
              icon={Receipt}
              state={kpi(paymentsState)}
              onRetry={() => void paymentsQuery.refetch()}
            />
            <KpiStatCard
              label="Collected this month"
              value={formatPhpCompact(receipts.monthTotal)}
              sub={`${receipts.monthCount.toLocaleString('en-PH')} receipts in ${monthName}`}
              icon={CalendarDays}
              state={kpi(paymentsState)}
              onRetry={() => void paymentsQuery.refetch()}
            />
            <KpiStatCard
              label="Overdue installments"
              value={String(overdue.count)}
              sub={overdue.count > 0 ? `${formatPhpCompact(overdue.total)} due` : 'All plans up to date'}
              tone={overdue.count > 0 ? 'danger' : 'default'}
              icon={AlertCircle}
              state={kpi(installmentsState)}
              onRetry={() => void installmentsQuery.refetch()}
            />
          </>
        }
        main={
          <>
            <ActionQueueCard
              title="Approved holds awaiting payment"
              description="Record the Official Receipt to complete the sale"
              count={awaiting.all.length}
              viewAll={{ to: '/staff/payments', label: 'Open Payments' }}
              state={
                inquiriesQuery.isLoading || lotsQuery.isLoading
                  ? 'loading'
                  : queryState(inquiriesQuery, awaiting.visible.length === 0)
              }
              onRetry={() => void inquiriesQuery.refetch()}
              empty={{
                title: search ? 'No holds match your search' : 'No holds awaiting payment',
                description: search ? 'Try a customer name or lot code.' : 'Holds a Sales Agent approves appear here.',
              }}
              skeletonRows={2}
            >
              <ActionQueueList label="Approved holds awaiting payment">
                {awaiting.visible.map((item) => (
                  <ActionQueueRow
                    key={item.id}
                    title={item.customerName}
                    subtitle={`${item.lotType} · approved hold from ${formatShortDate(item.createdAt)}`}
                    meta={
                      <>
                        <LotCodeChip code={item.lotCode} />
                        <span className="whitespace-nowrap text-label-m tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                          {formatPhpCompact(item.price)}
                        </span>
                      </>
                    }
                    actions={
                      <Button size="sm" onClick={() => openHold(item)}>
                        Record Payment
                      </Button>
                    }
                  />
                ))}
              </ActionQueueList>
            </ActionQueueCard>

            <ActionQueueCard
              title="Overdue installments"
              description="Most overdue first"
              count={overdue.count}
              state={queryState(installmentsQuery, overdue.visible.length === 0)}
              onRetry={() => void installmentsQuery.refetch()}
              empty={{
                title: search ? 'No plans match your search' : 'No overdue installments',
                description: search ? 'Try a customer name or lot code.' : 'Every installment plan is up to date.',
              }}
              skeletonRows={5}
            >
              <ActionQueueList label="Overdue installments">
                {overdue.visible.map((acct) => (
                  <ActionQueueRow
                    key={acct.lotId}
                    title={acct.customerName}
                    subtitle={`${acct.paidCount} of ${acct.termMonths} paid · ${formatPhpCompact(acct.monthlyAmount)}/month`}
                    meta={
                      <>
                        <LotCodeChip code={acct.lotCode} />
                        <StatusPill tone="danger" size="sm">
                          {acct.daysOverdue} days overdue
                        </StatusPill>
                        <span className="whitespace-nowrap text-label-m tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                          {formatPhpCompact(acct.overdueAmount)}
                        </span>
                      </>
                    }
                    actions={
                      <Button size="sm" kind="secondary" onClick={() => openInstallment(acct)}>
                        Record
                      </Button>
                    }
                  />
                ))}
                {overdue.count > overdue.visible.length && !search && (
                  <li className="pt-3 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    +{overdue.count - overdue.visible.length} more overdue plans
                  </li>
                )}
              </ActionQueueList>
            </ActionQueueCard>
          </>
        }
        rail={
          <DashboardCard
            title="Recent receipts issued"
            state={queryState(paymentsQuery, receipts.recent.length === 0)}
            onRetry={() => void paymentsQuery.refetch()}
            empty={{ title: 'No receipts issued yet', icon: Receipt }}
            footer={<ViewAllLink to="/staff/payments">All receipts</ViewAllLink>}
            skeletonRows={5}
          >
            <ul className="divide-y" aria-label="Recent receipts issued">
              {receipts.recent.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-mono-s font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {p.receiptNumber}
                    </p>
                    <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                      {p.lotCode} · {formatShortDate(p.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="whitespace-nowrap text-label-m tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {formatPhpCompact(p.amount)}
                    </span>
                    <StatusPill tone={METHOD_TONE[p.method]} size="sm">
                      {p.method}
                    </StatusPill>
                  </div>
                </li>
              ))}
            </ul>
          </DashboardCard>
        }
      />

      <RecordPaymentDialog
        target={target}
        defaultReceiptNumber={receiptNumber}
        recordedBy={user?.name ?? 'Cashier'}
        onClose={() => setTarget(null)}
      />
    </>
  )
}
