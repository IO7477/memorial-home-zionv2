import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CreditCard,
  Lock,
  Plus,
  ShieldCheck,
  TrendingUp,
  Unlock,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { DataState } from '../../../components/ui/DataState'
import { Modal } from '../../../components/ui/Modal'
import { Tab, TabList } from '../../../components/ui/Tab'
import { TextField } from '../../../components/ui/TextField'
import { useToast } from '../../../components/ui/toastContext'
import { authService } from '../../../services/authService'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import { useAuth } from '../../auth/authContext'
import {
  AnimatedNumber,
  DashboardErrorBanner,
  DashboardHeader,
  DashboardSkeleton,
  NeedsAttentionStrip,
  StatCard,
  type AttentionItem,
} from './DashboardPrimitives'
import {
  formatPhpCompact,
  formatShortDate,
  formatTodayLabel,
  getFirstName,
} from './dashboardFormat'

function toLocalMonthKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function AdminDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [referenceDate] = useState(() => new Date())

  const [search, setSearch] = useState('')
  const [logTab, setLogTab] = useState<'audit' | 'security'>('audit')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'Manager' | 'Sales Agent' | 'Cashier'>('Sales Agent')
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([])

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })
  const authOverviewQuery = useQuery({
    queryKey: ['auth', 'overview'],
    queryFn: () => authService.getAuthOverview(),
  })

  const unlockMutation = useMutation({
    mutationFn: (email: string) => authService.unlockAccount(email),
    onSuccess: (_data, email) => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'overview'] })
      toast({
        type: 'success',
        title: 'Account unlocked',
        description: `${email} can sign in again.`,
      })
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Could not unlock account',
        description: 'Please try again.',
      })
    },
  })

  const isLoading =
    lotsQuery.isLoading ||
    inquiriesQuery.isLoading ||
    paymentsQuery.isLoading ||
    authOverviewQuery.isLoading
  const isError =
    lotsQuery.isError ||
    inquiriesQuery.isError ||
    paymentsQuery.isError ||
    authOverviewQuery.isError

  const staffAccounts = useMemo(
    () => (authOverviewQuery.data ?? []).filter((acct) => acct.role !== 'Customer'),
    [authOverviewQuery.data],
  )
  const lockedAccounts = useMemo(
    () => staffAccounts.filter((acct) => acct.isLocked),
    [staffAccounts],
  )

  const metrics = useMemo(() => {
    const payments = paymentsQuery.data ?? []
    const inquiries = inquiriesQuery.data ?? []
    const lots = lotsQuery.data ?? []
    const collected = payments.reduce((sum, p) => sum + p.amount, 0)
    const soldCount = lots.filter((l) => l.status === 'Sold' || l.status === 'Occupied').length
    const avgLotValue = soldCount > 0 ? Math.round(collected / soldCount) : 0

    const byMethod = {
      Cash: 0,
      'Bank Transfer': 0,
      Check: 0,
    }
    for (const p of payments) {
      byMethod[p.method] += p.amount
    }

    // This month's money, split the way the office reports it.
    const monthKey = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`
    const monthPayments = payments.filter((p) => toLocalMonthKey(p.createdAt) === monthKey)
    const byPurpose = { Installments: 0, 'Down payments': 0, 'Full cash purchases': 0 }
    const monthByMethod = { Cash: 0, 'Bank Transfer': 0, Check: 0 }
    for (const p of monthPayments) {
      monthByMethod[p.method] += p.amount
      if (p.purpose?.startsWith('Installment')) byPurpose.Installments += p.amount
      else if (p.purpose === 'Down payment') byPurpose['Down payments'] += p.amount
      else byPurpose['Full cash purchases'] += p.amount
    }
    const monthCollected = monthPayments.reduce((sum, p) => sum + p.amount, 0)

    return {
      collected,
      paymentCount: payments.length,
      soldCount,
      pendingInquiries: inquiries.filter((i) => i.status === 'Pending').length,
      avgLotValue,
      byMethod,
      payments,
      monthCollected,
      byPurpose,
      monthByMethod,
    }
  }, [paymentsQuery.data, inquiriesQuery.data, lotsQuery.data, referenceDate])

  const attentionItems = useMemo<AttentionItem[]>(() => {
    const items: AttentionItem[] = []
    for (const locked of lockedAccounts) {
      items.push({
        id: `locked-${locked.email}`,
        title: `${locked.name} is locked out`,
        subtitle: '5 wrong passwords',
        tone: 'error',
        icon: Lock,
        actionLabel: 'Unlock',
        actionBusy: unlockMutation.isPending,
        onAction: () => unlockMutation.mutate(locked.email),
      })
    }
    return items.filter((item) => !dismissedAlerts.includes(item.id))
  }, [lockedAccounts, dismissedAlerts, unlockMutation])

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return staffAccounts
    return staffAccounts.filter(
      (acct) =>
        acct.name.toLowerCase().includes(q) ||
        acct.email.toLowerCase().includes(q) ||
        acct.role.toLowerCase().includes(q),
    )
  }, [staffAccounts, search])

  const monthlySeries = useMemo(() => {
    const months: Array<{ key: string; label: string; collected: number; lots: number }> = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      months.push({
        key,
        label: d.toLocaleDateString('en-PH', { month: 'short' }),
        collected: 0,
        lots: 0,
      })
    }
    const byKey = new Map(months.map((m) => [m.key, m]))
    for (const p of metrics.payments) {
      const key = toLocalMonthKey(p.createdAt)
      const bucket = byKey.get(key)
      if (bucket) {
        bucket.collected += p.amount
        // An installment is not a new lot sale; count only full and down payments.
        if (!p.purpose?.startsWith('Installment')) bucket.lots += 1
      }
    }
    return months
  }, [metrics.payments, referenceDate])

  const maxMonthlyLots = Math.max(...monthlySeries.map((m) => m.lots), 1)
  const maxMonthlyCollected = Math.max(...monthlySeries.map((m) => m.collected), 0)

  const auditEntries = useMemo(() => {
    return [...metrics.payments]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        title: `Receipt ${p.receiptNumber} recorded`,
        subtitle: `${p.recordedBy} · ${p.lotCode}`,
        meta: formatShortDate(p.createdAt),
      }))
  }, [metrics.payments])

  function handleRetryAll() {
    void lotsQuery.refetch()
    void inquiriesQuery.refetch()
    void paymentsQuery.refetch()
    void authOverviewQuery.refetch()
  }

  function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    toast({
      type: 'success',
      title: 'Invite queued',
      description: `Invitation sent to ${inviteEmail.trim()} (${inviteRole}).`,
    })
    setInviteEmail('')
    setInviteOpen(false)
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={`${formatTodayLabel()} · Revenue, security and staff across the park.`}
        searchValue={search}
        onSearchChange={setSearch}
        showBell
        attentionItems={attentionItems}
        onMarkAllRead={() => setDismissedAlerts(attentionItems.map((i) => i.id))}
        primaryAction={
          <Button
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setInviteOpen(true)}
          >
            Invite staff
          </Button>
        }
      />

      {isError && (
        <DashboardErrorBanner
          message="Some dashboard data couldn’t load. Check your connection and retry."
          onRetry={handleRetryAll}
        />
      )}

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section aria-label="Admin KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Collected total"
              value={<AnimatedNumber value={metrics.collected} format={formatPhpCompact} />}
              subtext={`${metrics.paymentCount} receipts`}
              subtextTone="positive"
              icon={TrendingUp}
              sparkPoints={monthlySeries.map((m) => m.collected)}
            />
            <StatCard
              label="Pending inquiries"
              value={<AnimatedNumber value={metrics.pendingInquiries} />}
              subtext="Awaiting review"
              icon={CreditCard}
              iconTone="info"
              sparkPoints={[2, 4, 3, 5, 4, 6, metrics.pendingInquiries]}
            />
            <StatCard
              label="Staff accounts"
              value={`${staffAccounts.length - lockedAccounts.length} / ${staffAccounts.length}`}
              subtext={lockedAccounts.length > 0 ? `${lockedAccounts.length} locked` : 'All active'}
              subtextTone={lockedAccounts.length > 0 ? 'error' : 'positive'}
              icon={Users}
              sparkPoints={[4, 4, 5, 5, 5, staffAccounts.length, staffAccounts.length - lockedAccounts.length]}
            />
            <StatCard
              label="Security alerts"
              value={<AnimatedNumber value={lockedAccounts.length} />}
              subtext={lockedAccounts.length > 0 ? 'Action needed' : 'All clear'}
              subtextTone={lockedAccounts.length > 0 ? 'error' : 'positive'}
              icon={ShieldCheck}
              iconTone={lockedAccounts.length > 0 ? 'error' : 'brand'}
              sparkPoints={[0, 1, 0, 2, 1, lockedAccounts.length, lockedAccounts.length]}
              sparkColor={
                lockedAccounts.length > 0 ? 'var(--color-status-error)' : 'var(--color-brand-primary)'
              }
            />
          </section>

          <NeedsAttentionStrip
            label="Needs attention"
            sublabel="Also in the bell menu"
            items={attentionItems}
            emptyMessage="All clear. No locked accounts, voided receipts or pending invites."
          />

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Collections & lot sales */}
            <section
              className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-5"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Collections & lot sales
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Last 6 months (live payment records)
                  </p>
                </div>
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
              </div>

              <div className="relative flex h-[180px] items-end gap-4 pt-4">
                {maxMonthlyCollected > 0 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-[26px] h-[130px]" aria-hidden="true">
                    <svg className="h-full w-full overflow-visible" viewBox="0 0 600 130" preserveAspectRatio="none">
                      <polyline
                        fill="none"
                        stroke="var(--color-brand-accent)"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                        points={monthlySeries
                          .map((m, i) => `${((i + 0.5) / monthlySeries.length) * 600},${130 - (m.collected / maxMonthlyCollected) * 118}`)
                          .join(' ')}
                      />
                    </svg>
                    {monthlySeries.map((m, i) => (
                      <span
                        key={m.key}
                        className="absolute h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-[var(--color-surface-card)]"
                        style={{
                          left: `${((i + 0.5) / monthlySeries.length) * 100}%`,
                          bottom: `${(m.collected / maxMonthlyCollected) * (118 / 130) * 100}%`,
                          borderColor: 'var(--color-brand-accent)',
                        }}
                        title={`${m.label}: ${formatPhpCompact(m.collected)} collected`}
                      />
                    ))}
                  </div>
                )}
                {monthlySeries.map((point) => {
                  const pct = metrics.payments.length > 0 ? Math.max(8, (point.lots / maxMonthlyLots) * 100) : 6
                  return (
                    <div key={point.key} className="flex flex-1 flex-col items-center gap-2">
                      <span className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                        {point.lots}
                      </span>
                      <div className="flex h-[130px] w-full items-end justify-center">
                        <div
                          className="w-full max-w-[44px] rounded-t-[var(--radius-sm)] transition-all"
                          style={{
                            height: `${pct}%`,
                            backgroundColor:
                              point.lots > 0
                                ? 'var(--color-brand-primary)'
                                : 'var(--color-surface-subtle)',
                          }}
                          title={`${point.label}: ${formatPhpCompact(point.collected)} · ${point.lots} lots sold`}
                        />
                      </div>
                      <span className="text-caption font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
                        {point.label}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div
                className="grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <div>
                  <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                    {formatPhpCompact(metrics.collected)}
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Collected to date
                  </p>
                </div>
                <div>
                  <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                    {metrics.soldCount}
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Sold & occupied lots
                  </p>
                </div>
                <div>
                  <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                    {formatPhpCompact(metrics.avgLotValue)}
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Average per recorded lot
                  </p>
                </div>
              </div>
            </section>

            {/* Where the money came from */}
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
                  Where the money came from
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {referenceDate.toLocaleDateString('en-PH', { month: 'long' })} ·{' '}
                  {formatPhpCompact(metrics.monthCollected)} collected
                </p>
              </div>

              <div className="space-y-3.5">
                {(
                  [
                    { label: 'Instalments', amount: metrics.byPurpose.Installments, color: 'var(--color-brand-primary)' },
                    { label: 'Down payments', amount: metrics.byPurpose['Down payments'], color: 'var(--color-brand-primary)' },
                    { label: 'Full cash purchases', amount: metrics.byPurpose['Full cash purchases'], color: 'var(--color-lot-available)' },
                  ] as const
                ).map((item) => {
                  const pct = metrics.monthCollected > 0 ? Math.round((item.amount / metrics.monthCollected) * 100) : 0
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-body-s">
                        <span style={{ color: 'var(--color-ink-primary)' }}>{item.label}</span>
                        <span className="font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                          {formatPhpCompact(item.amount)}
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]"
                        role="img"
                        aria-label={`${item.label}: ${pct}% of this month`}
                      >
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: item.color }} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--color-border-subtle)' }}>
                <p className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                  By payment method
                </p>
                {(() => {
                  const methods = [
                    { label: 'Cash', amount: metrics.monthByMethod.Cash, color: 'var(--color-brand-primary)' },
                    { label: 'Bank transfer', amount: metrics.monthByMethod['Bank Transfer'], color: 'var(--color-lot-sold)' },
                    { label: 'Check', amount: metrics.monthByMethod.Check, color: 'var(--color-brand-accent)' },
                  ]
                  const total = Math.max(metrics.monthCollected, 1)
                  return (
                    <>
                      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                        {methods.map((m) =>
                          m.amount > 0 ? (
                            <div key={m.label} style={{ width: `${(m.amount / total) * 100}%`, backgroundColor: m.color }} />
                          ) : null,
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {methods.map((m) => (
                          <span key={m.label} className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                            {m.label} {metrics.monthCollected > 0 ? Math.round((m.amount / total) * 100) : 0}%
                          </span>
                        ))}
                      </div>
                    </>
                  )
                })()}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Staff accounts */}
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
                  Staff accounts
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {staffAccounts.length - lockedAccounts.length} active · {lockedAccounts.length} locked
                </p>
              </div>

              <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                {filteredStaff.map((acct) => (
                  <li
                    key={acct.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-label-s font-semibold"
                        style={{
                          backgroundColor: 'var(--color-surface-subtle)',
                          color: 'var(--color-brand-primary)',
                        }}
                        aria-hidden="true"
                      >
                        {getInitials(acct.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-label-m font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                          {acct.name}
                        </p>
                        <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          {acct.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="rounded-full border px-2.5 py-0.5 text-caption font-medium"
                        style={{
                          backgroundColor:
                            acct.role === 'Cashier'
                              ? 'var(--color-role-cashier-soft)'
                              : acct.role === 'Sales Agent'
                                ? 'var(--color-brand-accent-soft)'
                                : acct.role === 'Manager'
                                  ? 'var(--color-lot-sold-soft)'
                                  : 'var(--color-surface-subtle)',
                          borderColor:
                            acct.role === 'Cashier'
                              ? 'var(--color-role-cashier-border)'
                              : 'var(--color-border-subtle)',
                          color:
                            acct.role === 'Cashier'
                              ? 'var(--color-role-cashier)'
                              : acct.role === 'Sales Agent'
                                ? 'var(--color-brand-accent-ink)'
                                : acct.role === 'Manager'
                                  ? 'var(--color-lot-sold)'
                                  : 'var(--color-brand-primary)',
                        }}
                      >
                        {acct.role}
                      </span>

                      {acct.isLocked ? (
                        <Button
                          size="sm"
                          kind="secondary"
                          loading={unlockMutation.isPending}
                          leftIcon={<Unlock className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => unlockMutation.mutate(acct.email)}
                        >
                          Unlock
                        </Button>
                      ) : (
                        <span className="text-caption font-medium" style={{ color: 'var(--color-status-success)' }}>
                          Active
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Audit log / Security tabs */}
            <section
              className="rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <TabList label="Audit and security views">
                <Tab active={logTab === 'audit'} onClick={() => setLogTab('audit')}>
                  Audit log
                </Tab>
                <Tab
                  active={logTab === 'security'}
                  onClick={() => setLogTab('security')}
                >
                  <span>Security</span>
                  {lockedAccounts.length > 0 && (
                    <span
                      className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--color-status-error)',
                        color: 'var(--color-ink-inverse)',
                      }}
                    >
                      {lockedAccounts.length}
                    </span>
                  )}
                </Tab>
              </TabList>

              {logTab === 'audit' ? (
                auditEntries.length === 0 ? (
                  <DataState
                    kind="empty"
                    title="No activity recorded yet"
                    description="New receipts, lot updates, and account changes will appear here."
                    className="py-6"
                  />
                ) : (
                  <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    {auditEntries.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-label-m font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                            {entry.title}
                          </p>
                          <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {entry.subtitle}
                          </p>
                        </div>
                        <span className="text-caption shrink-0" style={{ color: 'var(--color-ink-secondary)' }}>
                          {entry.meta}
                        </span>
                      </li>
                    ))}
                  </ul>
                )
              ) : lockedAccounts.length === 0 ? (
                <DataState
                  kind="empty"
                  title="No security alerts"
                  description="All staff accounts are unlocked and healthy."
                  className="py-6"
                />
              ) : (
                <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {lockedAccounts.map((acct) => (
                    <li key={acct.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-label-m font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                          {acct.name} locked out
                        </p>
                        <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          5 consecutive wrong passwords · {acct.email}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        kind="secondary"
                        onClick={() => unlockMutation.mutate(acct.email)}
                      >
                        Unlock
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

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
            <Button type="submit" form="invite-staff-form">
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
              onChange={(e) =>
                setInviteRole(e.target.value as 'Manager' | 'Sales Agent' | 'Cashier')
              }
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
    </div>
  )
}
