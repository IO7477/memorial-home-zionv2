import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Lock, Mail, Plus, Receipt, ShieldAlert, ShieldCheck, Unlock, UserCog, Users, Wallet } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { StatusPill } from '../../../components/ui/StatusPill'
import { TextField } from '../../../components/ui/TextField'
import { useToast } from '../../../components/ui/toastContext'
import { auditService } from '../../../services/auditService'
import { authService, type AuthAccountOverview } from '../../../services/authService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import type { PaymentRecord, User } from '../../../types/schemas'
import { useAuth } from '../../auth/authContext'
import {
  ActionQueueCard,
  ActionQueueList,
  ActionQueueRow,
  DashboardCard,
  DashboardShell,
  KpiStatCard,
  type CardState,
} from './DashboardShell'
import { formatPhpCompact, formatShortDate, formatTodayLabel, getFirstName } from './dashboardFormat'

type InviteRole = 'Manager' | 'Sales Agent' | 'Cashier'
type LogFilter = 'security' | 'all' | 'receipts'

interface LogEntry {
  id: string
  at: string
  kind: 'security' | 'admin' | 'receipt'
  title: string
  detail: string
}

function toLocalMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/** Same role colours as the staff sidebar badge. */
function roleBadgeStyle(role: User['role']): CSSProperties {
  switch (role) {
    case 'Cashier':
      return { backgroundColor: 'var(--color-role-cashier-soft)', color: 'var(--color-role-cashier)', borderColor: 'var(--color-role-cashier-border)' }
    case 'Sales Agent':
      return { backgroundColor: 'var(--color-brand-accent-soft)', color: 'var(--color-brand-accent-ink)', borderColor: 'var(--color-border-subtle)' }
    case 'Manager':
      return { backgroundColor: 'var(--color-lot-sold-soft)', color: 'var(--color-lot-sold)', borderColor: 'var(--color-border-subtle)' }
    default:
      return { backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-brand-primary)', borderColor: 'var(--color-border-subtle)' }
  }
}

function RoleBadge({ role }: { role: User['role'] }) {
  return (
    <span
      className="inline-flex min-w-fit shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-caption font-medium"
      style={roleBadgeStyle(role)}
    >
      {role}
    </span>
  )
}

function queryState(q: { isLoading: boolean; isError: boolean }, isEmpty = false): CardState {
  if (q.isLoading) return 'loading'
  if (q.isError) return 'error'
  return isEmpty ? 'empty' : 'ready'
}

function receiptEntry(p: PaymentRecord): LogEntry {
  return {
    id: p.id,
    at: p.createdAt,
    kind: 'receipt',
    title: `Receipt ${p.receiptNumber} recorded`,
    detail: `${p.recordedBy} · ${p.lotCode} · ${formatPhpCompact(p.amount)}`,
  }
}

const LOG_ICON = { security: ShieldAlert, admin: UserCog, receipt: Receipt } as const

function LogList({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ul className="divide-y" aria-label={label}>
      {entries.map((e) => {
        const Icon = LOG_ICON[e.kind]
        return (
          <li key={e.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <span
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: e.kind === 'security' ? 'var(--color-status-warning-soft)' : 'var(--color-surface-subtle)',
                color: e.kind === 'security' ? 'var(--color-status-warning)' : 'var(--color-brand-primary)',
              }}
              aria-hidden="true"
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                  {e.title}
                </p>
                <span className="shrink-0 whitespace-nowrap text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                  {formatShortDate(e.at)}
                </span>
              </div>
              <p className="text-caption break-words tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                {e.detail}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function StackedBar({
  label,
  parts,
  total,
}: {
  label: string
  parts: Array<{ label: string; amount: number; color: string }>
  total: number
}) {
  const safeTotal = Math.max(total, 1)
  return (
    <div className="space-y-2">
      <p className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
        {label}
      </p>
      <div
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-surface-subtle)]"
        role="img"
        aria-label={`${label}: ${parts.map((p) => `${p.label} ${Math.round((p.amount / safeTotal) * 100)}%`).join(', ')}`}
      >
        {parts.map((p) =>
          p.amount > 0 ? <div key={p.label} style={{ width: `${(p.amount / safeTotal) * 100}%`, backgroundColor: p.color }} /> : null,
        )}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {parts.map((p) => (
          <li key={p.label} className="inline-flex items-center gap-1.5 whitespace-nowrap text-caption">
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-ink-secondary)' }}>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
              {p.label}
            </span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
              {formatPhpCompact(p.amount)}{' '}
              <span className="font-normal" style={{ color: 'var(--color-ink-secondary)' }}>
                · {total > 0 ? Math.round((p.amount / safeTotal) * 100) : 0}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AdminDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [referenceDate] = useState(() => new Date())

  const [search, setSearch] = useState('')
  const [logFilter, setLogFilter] = useState<LogFilter>('security')
  const [fullLogOpen, setFullLogOpen] = useState(false)
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<InviteRole>('Sales Agent')

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })
  const authOverviewQuery = useQuery({ queryKey: ['auth', 'overview'], queryFn: () => authService.getAuthOverview() })
  const auditQuery = useQuery({ queryKey: ['audit'], queryFn: () => auditService.getRecent(50) })

  const adminName = user?.name ?? 'Administrator'

  const unlockMutation = useMutation({
    mutationFn: (email: string) => authService.unlockAccount(email, adminName),
    onSuccess: (_data, email) => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'overview'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      toast({ type: 'success', title: 'Account unlocked', description: `${email} can sign in again.` })
    },
    onError: () => toast({ type: 'error', title: 'Could not unlock account', description: 'Please try again.' }),
  })

  const inviteMutation = useMutation({
    mutationFn: ({ email, role }: { email: string; role: InviteRole }) => authService.inviteStaff(email, role, adminName),
    onSuccess: (_data, { email, role }) => {
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      toast({ type: 'success', title: 'Invite sent', description: `${email} was invited as ${role}.` })
      setInviteEmail('')
      setInviteOpen(false)
    },
    onError: () => toast({ type: 'error', title: 'Invite not sent', description: 'Please try again.' }),
  })

  const staffAccounts = useMemo(
    () => (authOverviewQuery.data ?? []).filter((acct) => acct.role !== 'Customer'),
    [authOverviewQuery.data],
  )
  const lockedAccounts = useMemo(() => staffAccounts.filter((a) => a.isLocked), [staffAccounts])
  const selectedAccount: AuthAccountOverview | undefined = staffAccounts.find((a) => a.email === selectedEmail)

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return staffAccounts
    return staffAccounts.filter(
      (a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.role.toLowerCase().includes(q),
    )
  }, [staffAccounts, search])

  const money = useMemo(() => {
    const payments = paymentsQuery.data ?? []
    const monthKey = toLocalMonthKey(referenceDate)
    const monthPayments = payments.filter((p) => toLocalMonthKey(new Date(p.createdAt)) === monthKey)
    const byPurpose = { installments: 0, down: 0, full: 0 }
    const byMethod = { Cash: 0, 'Bank Transfer': 0, Check: 0 }
    for (const p of monthPayments) {
      byMethod[p.method] += p.amount
      if (p.purpose?.startsWith('Installment')) byPurpose.installments += p.amount
      else if (p.purpose === 'Down payment') byPurpose.down += p.amount
      else byPurpose.full += p.amount
    }
    return {
      payments,
      collected: payments.reduce((sum, p) => sum + p.amount, 0),
      monthCollected: monthPayments.reduce((sum, p) => sum + p.amount, 0),
      monthCount: monthPayments.length,
      byPurpose,
      byMethod,
    }
  }, [paymentsQuery.data, referenceDate])

  const soldCount = useMemo(
    () => (lotsQuery.data ?? []).filter((l) => l.status === 'Sold' || l.status === 'Occupied').length,
    [lotsQuery.data],
  )
  const avgPerLot = soldCount > 0 ? Math.round(money.collected / soldCount) : 0

  const monthlySeries = useMemo(() => {
    const months: Array<{ key: string; label: string; collected: number; lots: number }> = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1)
      months.push({ key: toLocalMonthKey(d), label: d.toLocaleDateString('en-PH', { month: 'short' }), collected: 0, lots: 0 })
    }
    const byKey = new Map(months.map((m) => [m.key, m]))
    for (const p of money.payments) {
      const bucket = byKey.get(toLocalMonthKey(new Date(p.createdAt)))
      if (!bucket) continue
      bucket.collected += p.amount
      // An installment is not a new lot sale; count only full and down payments.
      if (!p.purpose?.startsWith('Installment')) bucket.lots += 1
    }
    return months
  }, [money.payments, referenceDate])
  const maxMonthlyLots = Math.max(...monthlySeries.map((m) => m.lots), 1)
  const maxMonthlyCollected = Math.max(...monthlySeries.map((m) => m.collected), 0)

  const logEntries = useMemo(() => {
    const security: LogEntry[] = (auditQuery.data ?? []).map((e) => ({
      id: e.id,
      at: e.at,
      kind: e.kind,
      title: e.action,
      detail: `${e.actor} · ${e.detail}`,
    }))
    const receipts = [...money.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50).map(receiptEntry)
    if (logFilter === 'security') return security
    if (logFilter === 'receipts') return receipts
    return [...security, ...receipts].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 50)
  }, [auditQuery.data, money.payments, logFilter])

  const logState: CardState =
    logFilter === 'receipts'
      ? queryState(paymentsQuery, logEntries.length === 0)
      : logFilter === 'security'
        ? queryState(auditQuery, logEntries.length === 0)
        : auditQuery.isLoading || paymentsQuery.isLoading
          ? 'loading'
          : auditQuery.isError || paymentsQuery.isError
            ? 'error'
            : logEntries.length === 0
              ? 'empty'
              : 'ready'

  const monthName = referenceDate.toLocaleDateString('en-PH', { month: 'long' })
  const paymentsState = queryState(paymentsQuery)
  const staffState = queryState(authOverviewQuery)
  const alertsKnown = !authOverviewQuery.isLoading && !authOverviewQuery.isError

  function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault()
    const email = inviteEmail.trim()
    if (!email) return
    inviteMutation.mutate({ email, role: inviteRole })
  }

  const logFilters: Array<{ id: LogFilter; label: string }> = [
    { id: 'security', label: 'Security & Admin' },
    { id: 'all', label: 'All' },
    { id: 'receipts', label: 'Receipts' },
  ]

  return (
    <>
      <DashboardShell
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={`${formatTodayLabel()} · Revenue, security and staff across the park`}
        search={{ value: search, onChange: setSearch, placeholder: 'Search staff by name, email or role…' }}
        headerBadge={
          alertsKnown && lockedAccounts.length === 0 ? (
            <StatusPill tone="success" size="sm">
              All clear
            </StatusPill>
          ) : undefined
        }
        primaryAction={
          <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={() => setInviteOpen(true)}>
            Invite Staff
          </Button>
        }
        kpis={
          <>
            <KpiStatCard
              label="Collected total"
              value={formatPhpCompact(money.collected)}
              sub={`${money.payments.length.toLocaleString('en-PH')} receipts, all time`}
              icon={Wallet}
              state={paymentsState === 'empty' ? 'ready' : paymentsState}
              onRetry={() => void paymentsQuery.refetch()}
            />
            <KpiStatCard
              label="Collected this month"
              value={formatPhpCompact(money.monthCollected)}
              sub={`${monthName} · ${money.monthCount.toLocaleString('en-PH')} receipts`}
              icon={CalendarDays}
              state={paymentsState === 'empty' ? 'ready' : paymentsState}
              onRetry={() => void paymentsQuery.refetch()}
            />
            <KpiStatCard
              label="Staff accounts"
              value={`${staffAccounts.length - lockedAccounts.length}/${staffAccounts.length}`}
              sub={lockedAccounts.length > 0 ? `${lockedAccounts.length} locked` : 'All active'}
              tone={lockedAccounts.length > 0 ? 'warning' : 'default'}
              icon={Users}
              state={staffState === 'empty' ? 'ready' : staffState}
              onRetry={() => void authOverviewQuery.refetch()}
            />
            <KpiStatCard
              label="Security alerts"
              value={String(lockedAccounts.length)}
              sub={lockedAccounts.length > 0 ? 'Locked accounts need action' : 'All clear'}
              tone={lockedAccounts.length > 0 ? 'danger' : 'default'}
              icon={ShieldCheck}
              state={staffState === 'empty' ? 'ready' : staffState}
              onRetry={() => void authOverviewQuery.refetch()}
            />
          </>
        }
        main={
          <>
            {(authOverviewQuery.isError || lockedAccounts.length > 0) && (
              <ActionQueueCard
                title="Needs attention"
                description="Staff locked out after 5 wrong passwords"
                count={lockedAccounts.length}
                state={staffState}
                onRetry={() => void authOverviewQuery.refetch()}
                skeletonRows={2}
              >
                <ActionQueueList label="Locked accounts">
                  {lockedAccounts.map((acct) => (
                    <ActionQueueRow
                      key={acct.email}
                      title={`${acct.name} is locked out`}
                      subtitle={acct.email}
                      meta={<RoleBadge role={acct.role} />}
                      actions={
                        <Button
                          size="sm"
                          kind="secondary"
                          loading={unlockMutation.isPending && unlockMutation.variables === acct.email}
                          leftIcon={<Unlock className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => unlockMutation.mutate(acct.email)}
                        >
                          Unlock
                        </Button>
                      }
                    />
                  ))}
                </ActionQueueList>
              </ActionQueueCard>
            )}

            <DashboardCard
              title="Collections & lot sales"
              description="Last 6 months · bars are lots sold, the line is money collected"
              headerRight={
                <div className="flex items-center gap-4 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-brand-primary)' }} />
                    Lots sold
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }} />
                    Collections
                  </span>
                </div>
              }
              state={paymentsState}
              onRetry={() => void paymentsQuery.refetch()}
              skeletonRows={4}
            >
              <div className="relative flex h-[172px] items-end gap-4 pt-2">
                {maxMonthlyCollected > 0 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-[26px] h-[124px]" aria-hidden="true">
                    <svg className="h-full w-full overflow-visible" viewBox="0 0 600 124" preserveAspectRatio="none">
                      <polyline
                        fill="none"
                        stroke="var(--color-brand-accent)"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                        points={monthlySeries
                          .map((m, i) => `${((i + 0.5) / monthlySeries.length) * 600},${124 - (m.collected / maxMonthlyCollected) * 112}`)
                          .join(' ')}
                      />
                    </svg>
                    {monthlySeries.map((m, i) => (
                      <span
                        key={m.key}
                        className="absolute h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-[var(--color-surface-card)]"
                        style={{
                          left: `${((i + 0.5) / monthlySeries.length) * 100}%`,
                          bottom: `${(m.collected / maxMonthlyCollected) * (112 / 124) * 100}%`,
                          borderColor: 'var(--color-brand-accent)',
                        }}
                        title={`${m.label}: ${formatPhpCompact(m.collected)} collected`}
                      />
                    ))}
                  </div>
                )}
                {monthlySeries.map((point) => (
                  <div key={point.key} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                      {point.lots}
                    </span>
                    <div className="flex h-[124px] w-full items-end justify-center">
                      <div
                        className="w-full max-w-[44px] rounded-t-[var(--radius-sm)]"
                        style={{
                          height: `${Math.max(6, (point.lots / maxMonthlyLots) * 100)}%`,
                          backgroundColor: point.lots > 0 ? 'var(--color-brand-primary)' : 'var(--color-surface-subtle)',
                        }}
                        title={`${point.label}: ${formatPhpCompact(point.collected)} · ${point.lots} lots sold`}
                      />
                    </div>
                    <span className="text-caption font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                      {point.label}
                    </span>
                  </div>
                ))}
              </div>
              <dl
                className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t pt-3 text-body-s tabular-nums"
                style={{ color: 'var(--color-ink-secondary)' }}
              >
                <div className="flex items-baseline gap-1.5">
                  <dt className="sr-only">Sold and occupied lots</dt>
                  <dd className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                    {soldCount.toLocaleString('en-PH')}
                  </dd>
                  <span aria-hidden="true">sold & occupied</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <dt className="sr-only">Average collected per lot</dt>
                  <dd className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                    {formatPhpCompact(avgPerLot)}
                  </dd>
                  <span aria-hidden="true">avg per lot</span>
                </div>
              </dl>
            </DashboardCard>

            <DashboardCard
              title="Revenue breakdown"
              description={`${monthName} · ${formatPhpCompact(money.monthCollected)} collected`}
              state={queryState(paymentsQuery, money.monthCount === 0)}
              onRetry={() => void paymentsQuery.refetch()}
              empty={{ title: `No receipts yet in ${monthName}`, icon: Receipt }}
              skeletonRows={2}
            >
              <div className="grid gap-5">
                <StackedBar
                  label="By purpose"
                  total={money.monthCollected}
                  parts={[
                    { label: 'Instalments', amount: money.byPurpose.installments, color: 'var(--color-brand-primary)' },
                    { label: 'Down payments', amount: money.byPurpose.down, color: 'var(--color-lot-sold)' },
                    { label: 'Full cash', amount: money.byPurpose.full, color: 'var(--color-brand-accent)' },
                  ]}
                />
                <StackedBar
                  label="By payment method"
                  total={money.monthCollected}
                  parts={[
                    { label: 'Cash', amount: money.byMethod.Cash, color: 'var(--color-brand-primary)' },
                    { label: 'Bank transfer', amount: money.byMethod['Bank Transfer'], color: 'var(--color-lot-sold)' },
                    { label: 'Check', amount: money.byMethod.Check, color: 'var(--color-brand-accent)' },
                  ]}
                />
              </div>
            </DashboardCard>
          </>
        }
        rail={
          <>
            <DashboardCard
              title="Staff accounts"
              description="Select a person for details"
              state={queryState(authOverviewQuery, filteredStaff.length === 0)}
              onRetry={() => void authOverviewQuery.refetch()}
              empty={{ title: search ? 'No staff match your search' : 'No staff accounts yet', icon: Users }}
              skeletonRows={6}
            >
              <ul className="-mx-2" aria-label="Staff accounts">
                {filteredStaff.map((acct) => (
                  <li key={acct.email}>
                    <button
                      type="button"
                      onClick={() => setSelectedEmail(acct.email)}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-[var(--radius-md)] px-2 py-1 text-left lg:min-h-[36px] transition-colors hover:bg-[var(--color-surface-subtle)]/60 cursor-pointer"
                      aria-label={`${acct.name}, ${acct.role}, ${acct.isLocked ? 'locked' : 'active'}. Open details`}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-caption font-semibold"
                        style={{ backgroundColor: 'var(--color-brand-accent)', color: 'var(--color-ink-inverse)' }}
                        aria-hidden="true"
                      >
                        {getInitials(acct.name)}
                      </span>
                      <span className="min-w-0 flex-1 text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                        {acct.name}
                      </span>
                      <RoleBadge role={acct.role} />
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: acct.isLocked ? 'var(--color-status-error)' : 'var(--color-status-success)' }}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </DashboardCard>

            <DashboardCard
              title="Audit log"
              toolbar={
                <div
                  role="radiogroup"
                  aria-label="Audit log filter"
                  className="-mt-1 inline-flex w-full rounded-[var(--radius-md)] border p-0.5"
                >
                  {logFilters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={logFilter === f.id}
                      onClick={() => setLogFilter(f.id)}
                      className="min-h-[36px] pointer-coarse:min-h-11 flex-1 whitespace-nowrap rounded-[calc(var(--radius-md)-2px)] px-2 text-label-s transition-colors cursor-pointer"
                      style={
                        logFilter === f.id
                          ? { backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-brand-primary)', fontWeight: 600 }
                          : { color: 'var(--color-ink-secondary)' }
                      }
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              }
              state={logState}
              onRetry={() => {
                void auditQuery.refetch()
                void paymentsQuery.refetch()
              }}
              empty={{ title: 'Nothing logged yet', icon: ShieldCheck }}
              footer={
                <button
                  type="button"
                  onClick={() => setFullLogOpen(true)}
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline cursor-pointer pointer-coarse:min-h-11"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  View full log →
                </button>
              }
              skeletonRows={4}
            >
              <LogList entries={logEntries.slice(0, 4)} label="Recent audit events" />
            </DashboardCard>
          </>
        }
      />

      <Modal
        open={Boolean(selectedAccount)}
        onClose={() => setSelectedEmail(null)}
        placement="right"
        maxWidthClass="max-w-[400px]"
        title={selectedAccount?.name ?? ''}
        subtitle={selectedAccount ? `${selectedAccount.role} · ${selectedAccount.isLocked ? 'Locked' : 'Active'}` : undefined}
      >
        {selectedAccount && (
          <div className="space-y-5">
            <dl className="space-y-3 text-body-s">
              <div>
                <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>Email</dt>
                <dd className="break-all" style={{ color: 'var(--color-ink-primary)' }}>{selectedAccount.email}</dd>
              </div>
              <div>
                <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>Role</dt>
                <dd className="pt-0.5"><RoleBadge role={selectedAccount.role} /></dd>
              </div>
              <div>
                <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>Sign-in</dt>
                <dd className="tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                  {selectedAccount.isLocked
                    ? 'Locked after 5 wrong passwords'
                    : selectedAccount.failedAttempts > 0
                      ? `${selectedAccount.failedAttempts} wrong password${selectedAccount.failedAttempts === 1 ? '' : 's'} since last sign-in`
                      : 'No failed attempts'}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {selectedAccount.isLocked && (
                <Button
                  leftIcon={<Unlock className="h-4 w-4" aria-hidden="true" />}
                  loading={unlockMutation.isPending}
                  onClick={() => unlockMutation.mutate(selectedAccount.email)}
                >
                  Unlock account
                </Button>
              )}
              <a href={`mailto:${selectedAccount.email}`}>
                <Button kind="secondary" leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}>
                  Email {getFirstName(selectedAccount.name)}
                </Button>
              </a>
            </div>
            {!selectedAccount.isLocked && (
              <p className="flex items-center gap-2 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Accounts lock automatically after 5 wrong passwords.
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={fullLogOpen}
        onClose={() => setFullLogOpen(false)}
        placement="right"
        maxWidthClass="max-w-[480px]"
        title="Audit log"
        subtitle={`${logFilters.find((f) => f.id === logFilter)?.label} · latest ${logEntries.length}`}
      >
        <LogList entries={logEntries} label="Full audit log" />
      </Modal>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite staff member"
        subtitle="Send a sign-in invite link to a new Mt. Zion team member."
        footer={
          <div className="flex justify-end gap-2">
            <Button kind="secondary" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="invite-staff-form" loading={inviteMutation.isPending}>
              Send invite
            </Button>
          </div>
        }
      >
        <form id="invite-staff-form" onSubmit={handleInviteSubmit} className="space-y-4">
          <TextField
            label="Work email"
            type="email"
            required
            placeholder="name@mtzion.ph"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <div className="space-y-1.5">
            <label htmlFor="invite-role" className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
              Role
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as InviteRole)}
              className="h-10 w-full rounded-[var(--radius-md)] border px-3 text-body-m outline-none"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <option value="Manager">Manager</option>
              <option value="Sales Agent">Sales Agent</option>
              <option value="Cashier">Cashier</option>
            </select>
          </div>
        </form>
      </Modal>
    </>
  )
}
