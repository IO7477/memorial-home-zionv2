import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  Download,
  MapPin,
  Tag,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { DataState } from '../../../components/ui/DataState'
import { useToast } from '../../../components/ui/toastContext'
import { deceasedService } from '../../../services/deceasedService'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import { sectionService } from '../../../services/sectionService'
import { useAuth } from '../../auth/authContext'
import {
  AnimatedNumber,
  DashboardErrorBanner,
  DashboardHeader,
  DashboardSkeleton,
  DonutRing,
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

function sectionGroup(name: string): string {
  if (name.startsWith('Memory Lawns')) return 'Memory Lawns'
  if (name.startsWith('Eternal Lawns')) return 'Eternal Lawns'
  if (name.startsWith('Gentle Acres')) return 'Gentle Acres'
  return 'Estates & plazas'
}

export function ManagerDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([])

  const sectionsQuery = useQuery({ queryKey: ['sections'], queryFn: () => sectionService.getAll() })
  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })
  const deceasedQuery = useQuery({ queryKey: ['deceased'], queryFn: () => deceasedService.getAll() })

  const isLoading =
    sectionsQuery.isLoading ||
    lotsQuery.isLoading ||
    inquiriesQuery.isLoading ||
    paymentsQuery.isLoading ||
    deceasedQuery.isLoading
  const isError =
    sectionsQuery.isError ||
    lotsQuery.isError ||
    inquiriesQuery.isError ||
    paymentsQuery.isError ||
    deceasedQuery.isError

  const stats = useMemo(() => {
    const lots = lotsQuery.data ?? []
    const sections = sectionsQuery.data ?? []
    const inquiries = inquiriesQuery.data ?? []
    const payments = paymentsQuery.data ?? []
    const deceased = deceasedQuery.data ?? []

    const available = lots.filter((l) => l.status === 'Available').length
    const reserved = lots.filter((l) => l.status === 'Reserved').length
    const sold = lots.filter((l) => l.status === 'Sold').length
    const occupied = lots.filter((l) => l.status === 'Occupied').length
    const total = lots.length
    const collected = payments.reduce((sum, p) => sum + p.amount, 0)
    const pctAvailable = total > 0 ? Math.round((available / total) * 100) : 0

    const bySection = sections.map((sec) => {
      const secLots = lots.filter((l) => l.sectionId === sec.id)
      const secTotal = secLots.length
      const secTaken = secLots.filter((l) => l.status === 'Sold' || l.status === 'Occupied').length
      const secFree = secLots.filter((l) => l.status === 'Available').length
      return {
        id: sec.id,
        name: sec.name,
        total: secTotal,
        free: secFree,
        takenPct: secTotal > 0 ? Math.round((secTaken / secTotal) * 100) : 0,
      }
    })

    const groupMap = new Map<string, { total: number; free: number; reserved: number; sold: number; occupied: number }>()
    for (const sec of sections) {
      const g = sectionGroup(sec.name)
      const curr = groupMap.get(g) ?? { total: 0, free: 0, reserved: 0, sold: 0, occupied: 0 }
      for (const l of lots) {
        if (l.sectionId !== sec.id) continue
        curr.total += 1
        if (l.status === 'Available') curr.free += 1
        if (l.status === 'Reserved') curr.reserved += 1
        if (l.status === 'Sold') curr.sold += 1
        if (l.status === 'Occupied') curr.occupied += 1
      }
      groupMap.set(g, curr)
    }

    const pendingInquiries = inquiries.filter((i) => i.status === 'Pending')
    const awaitingPayment = inquiries.filter((i) => i.status === 'Approved - Awaiting Payment')

    return {
      total,
      available,
      reserved,
      sold,
      occupied,
      soldAndOccupied: sold + occupied,
      collected,
      pctAvailable,
      bySection,
      groups: [...groupMap.entries()].map(([name, data]) => ({ name, ...data })),
      pendingInquiries,
      awaitingPayment,
      recentDeceased: deceased.slice(0, 5),
      payments,
    }
  }, [sectionsQuery.data, lotsQuery.data, inquiriesQuery.data, paymentsQuery.data, deceasedQuery.data])

  const attentionItems = useMemo<AttentionItem[]>(() => {
    const items: AttentionItem[] = []
    for (const inq of stats.pendingInquiries.slice(0, 2)) {
      items.push({
        id: `inq-${inq.id}`,
        title: `${inq.type} on ${inq.lotCode}`,
        subtitle: inq.customerName,
        tone: 'warning',
        icon: Tag,
        actionLabel: 'Review',
        onAction: () => navigate('/staff/inquiries'),
      })
    }
    if (stats.awaitingPayment.length > 0) {
      items.push({
        id: 'awaiting-pay',
        title: `${stats.awaitingPayment.length} approved hold${stats.awaitingPayment.length === 1 ? '' : 's'} awaiting payment`,
        subtitle: 'Open Payments to record',
        tone: 'info',
        icon: CreditCard,
        actionLabel: 'View',
        onAction: () => navigate('/staff/payments'),
      })
    }
    return items.filter((item) => !dismissedAlerts.includes(item.id))
  }, [stats.pendingInquiries, stats.awaitingPayment.length, dismissedAlerts, navigate])

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return stats.bySection
    return stats.bySection.filter((sec) => sec.name.toLowerCase().includes(q))
  }, [stats.bySection, search])

  function handleExportCsv() {
    const rows = [
      ['Section', 'Total Lots', 'Available', 'Occupancy %'],
      ...stats.bySection.map((s) => [s.name, String(s.total), String(s.free), String(s.takenPct)]),
    ]
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'mt-zion-inventory-summary.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast({
      type: 'success',
      title: 'Report exported',
      description: 'Downloaded mt-zion-inventory-summary.csv',
    })
  }

  function handleRetryAll() {
    void sectionsQuery.refetch()
    void lotsQuery.refetch()
    void inquiriesQuery.refetch()
    void paymentsQuery.refetch()
    void deceasedQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={`${formatTodayLabel()} · ${stats.pendingInquiries.length} inquiries waiting across ${sectionsQuery.data?.length ?? 0} sections.`}
        searchValue={search}
        onSearchChange={setSearch}
        showBell
        attentionItems={attentionItems}
        onMarkAllRead={() => setDismissedAlerts(attentionItems.map((i) => i.id))}
        primaryAction={
          <Button
            leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={handleExportCsv}
          >
            Export report
          </Button>
        }
      />

      {isError && (
        <DashboardErrorBanner
          message="Inventory couldn’t refresh. Please check your connection and retry."
          onRetry={handleRetryAll}
        />
      )}

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section aria-label="Manager KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Available lots"
              value={<AnimatedNumber value={stats.available} />}
              subtext={`${stats.pctAvailable}% of the park`}
              icon={MapPin}
              sparkPoints={[80, 82, 79, 81, 80, 79, stats.pctAvailable]}
            />
            <StatCard
              label="Reserved"
              value={<AnimatedNumber value={stats.reserved} />}
              subtext={`${stats.awaitingPayment.length} awaiting payment`}
              subtextTone="warning"
              icon={Tag}
              iconTone="warning"
              sparkPoints={[2, 4, 3, 5, 4, 6, stats.reserved]}
              sparkColor="var(--color-lot-reserved)"
            />
            <StatCard
              label="Sold & occupied"
              value={<AnimatedNumber value={stats.soldAndOccupied} />}
              subtext={`${stats.sold} sold · ${stats.occupied} occupied`}
              subtextTone="positive"
              icon={TrendingUp}
              sparkPoints={[1, 2, 2, 3, 3, 4, stats.soldAndOccupied]}
            />
            <StatCard
              label="Collected total"
              value={<AnimatedNumber value={stats.collected} format={formatPhpCompact} />}
              subtext={`${stats.payments.length} receipts recorded`}
              subtextTone="positive"
              icon={CreditCard}
              sparkPoints={[0, 1, 1, 2, 3, 4, stats.payments.length]}
            />
          </section>

          <NeedsAttentionStrip
            label="Needs attention"
            sublabel="Waiting on you"
            items={attentionItems}
            emptyMessage="All clear. No holds expiring, approvals waiting or overdue accounts."
          />

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Inventory by lawn */}
            <section
              className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Inventory by lawn
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Select any lawn to open its blocks on the Map Editor
                  </p>
                </div>
                <Link
                  to="/staff/map"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>Open the map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredSections.map((sec) => (
                  <Link
                    key={sec.id}
                    to={`/staff/map?section=${encodeURIComponent(sec.id)}`}
                    className="rounded-[var(--radius-md)] border p-3 transition-colors hover:bg-[var(--color-surface-hover)]"
                    style={{
                      borderColor: 'var(--color-border-subtle)',
                      backgroundColor: 'var(--color-surface-canvas)',
                    }}
                  >
                    <p className="truncate text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                      {sec.name}
                    </p>
                    <p className="mt-0.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      {sec.free.toLocaleString('en-PH')} free · {sec.takenPct}% taken
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(sec.takenPct, 2)}%`,
                          backgroundColor: 'var(--color-brand-primary)',
                        }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Park inventory donut */}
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
                  Park inventory
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {stats.total.toLocaleString('en-PH')} lots across {sectionsQuery.data?.length ?? 0} lawns
                </p>
              </div>

              <div className="flex items-center gap-5">
                <DonutRing
                  size={124}
                  strokeWidth={14}
                  centerPrimary={`${stats.pctAvailable}%`}
                  centerSecondary="available"
                  segments={[
                    { label: 'Available', value: stats.available, color: 'var(--color-lot-available)' },
                    { label: 'Reserved', value: stats.reserved, color: 'var(--color-lot-reserved)' },
                    { label: 'Sold', value: stats.sold, color: 'var(--color-lot-sold)' },
                    { label: 'Occupied', value: stats.occupied, color: 'var(--color-lot-occupied)' },
                  ]}
                />

                <dl className="flex-1 space-y-2 text-caption">
                  {[
                    { label: 'Available', val: stats.available, color: 'var(--color-lot-available)' },
                    { label: 'Reserved', val: stats.reserved, color: 'var(--color-lot-reserved)' },
                    { label: 'Sold', val: stats.sold, color: 'var(--color-lot-sold)' },
                    { label: 'Occupied', val: stats.occupied, color: 'var(--color-lot-occupied)' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5" style={{ color: 'var(--color-ink-secondary)' }}>
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span>{item.label}</span>
                      </dt>
                      <dd className="font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                        {item.val.toLocaleString('en-PH')}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--color-border-subtle)' }}>
                {stats.groups.map((grp) => {
                  const pctFree = grp.total > 0 ? Math.round((grp.free / grp.total) * 100) : 0
                  return (
                    <div key={grp.name} className="space-y-1">
                      <div className="flex items-center justify-between text-caption">
                        <span className="font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                          {grp.name}
                        </span>
                        <span style={{ color: 'var(--color-ink-secondary)' }}>
                          {grp.free.toLocaleString('en-PH')} free
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pctFree}%`,
                            backgroundColor: 'var(--color-lot-available)',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Today at the park */}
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
                  Today at the park
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {stats.recentDeceased.length > 0
                    ? `${stats.recentDeceased.length} recent interment records`
                    : 'Nothing on the schedule'}
                </p>
              </div>

              {stats.recentDeceased.length === 0 ? (
                <DataState
                  kind="empty"
                  title="Nothing scheduled today"
                  description="Interments, site visits and lot turnovers for today will appear here."
                  className="py-6"
                />
              ) : (
                <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {stats.recentDeceased.map((rec) => (
                    <li key={rec.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Calendar className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-label-m font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                            Interment — {rec.fullName}
                          </p>
                          <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {rec.section} · {rec.lotCode}
                          </p>
                        </div>
                      </div>
                      <span className="text-caption shrink-0" style={{ color: 'var(--color-ink-secondary)' }}>
                        {formatShortDate(rec.intermentDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Collections summary */}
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
                    Collections
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Recorded by cashiers
                  </p>
                </div>
                <Link
                  to="/staff/payments"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>All payments</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {stats.payments.length === 0 ? (
                <DataState
                  kind="empty"
                  title="No payments recorded yet"
                  description="Completed receipts logged by Cashiers will appear here."
                  className="py-6"
                />
              ) : (
                <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {stats.payments.slice(0, 4).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0" style={{ color: 'var(--color-lot-sold)' }} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                            {p.receiptNumber}
                          </p>
                          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {p.lotCode} · {p.method}
                          </p>
                        </div>
                      </div>
                      <span className="text-label-m font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                        {formatPhpCompact(p.amount)}
                      </span>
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
