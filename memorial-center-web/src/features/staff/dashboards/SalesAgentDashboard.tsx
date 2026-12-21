import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  Plus,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { InquiryStatusBadge } from '../../../components/InquiryStatusBadge'
import { Button } from '../../../components/ui/Button'
import { DataState } from '../../../components/ui/DataState'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { LOT_TYPES } from '../../../types/schemas'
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
  formatTodayLabel,
  getFirstName,
} from './dashboardFormat'

const MONTHLY_TARGET_LOTS = 10

export function SalesAgentDashboard() {
  const [referenceDate] = useState(() => new Date())
  const { user } = useAuth()
  const [search, setSearch] = useState('')

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })

  const isLoading = lotsQuery.isLoading || inquiriesQuery.isLoading
  const isError = lotsQuery.isError || inquiriesQuery.isError

  const stats = useMemo(() => {
    const lots = lotsQuery.data ?? []
    const inquiries = inquiriesQuery.data ?? []

    const availableLots = lots.filter((l) => l.status === 'Available')
    const activeLeads = inquiries.filter(
      (i) => i.status === 'Pending' || i.status === 'Approved - Awaiting Payment',
    )
    const pendingInquiries = inquiries.filter((i) => i.status === 'Pending')
    const holdsWaiting = inquiries.filter((i) => i.type === 'Hold Request' && i.status === 'Pending')
    // The quota is monthly: count requests closed from this month's queue.
    const now = referenceDate
    const closedLots = inquiries.filter((i) => {
      if (i.status !== 'Completed') return false
      const d = new Date(i.createdAt)
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    }).length

    const byType = LOT_TYPES.map((type) => {
      const matching = availableLots.filter((l) => l.type === type)
      const minPrice = matching.length > 0 ? Math.min(...matching.map((l) => l.price)) : 0
      return {
        type,
        available: matching.length,
        minPrice,
      }
    }).filter((item) => item.available > 0 || item.type === 'Lawn Lot' || item.type === 'Family Estate')

    return {
      availableCount: availableLots.length,
      sectionCount: new Set(lots.map((l) => l.sectionId)).size,
      activeLeads,
      pendingInquiries,
      holdsWaiting,
      closedLots,
      byType,
      conversionRate:
        inquiries.length > 0 ? Math.round((closedLots / inquiries.length) * 100) : 0,
    }
  }, [lotsQuery.data, inquiriesQuery.data, referenceDate])

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = [...stats.activeLeads].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    if (!q) return base.slice(0, 5)
    return base
      .filter(
        (i) =>
          i.customerName.toLowerCase().includes(q) ||
          i.lotCode.toLowerCase().includes(q) ||
          i.type.toLowerCase().includes(q),
      )
      .slice(0, 5)
  }, [stats.activeLeads, search])

  const targetPct = Math.min(100, Math.round((stats.closedLots / MONTHLY_TARGET_LOTS) * 100))

  function handleRetryAll() {
    void lotsQuery.refetch()
    void inquiriesQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        greeting={`Good morning, ${getFirstName(user?.name)}`}
        subtitle={
          stats.pendingInquiries.length === 0 && stats.holdsWaiting.length === 0
            ? `${formatTodayLabel()} · no inquiries waiting and no holds expiring.`
            : `${formatTodayLabel()} · ${stats.pendingInquiries.length} inquiries waiting and ${stats.holdsWaiting.length} hold requests pending.`
        }
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search leads, inquiries, lots…"
        showBell={false}
        primaryAction={
          <Link to="/staff/inquiries">
            <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
              New Lead
            </Button>
          </Link>
        }
      />

      {isError && (
        <DashboardErrorBanner
          message="Your pipeline couldn’t refresh. Please check your connection and retry."
          onRetry={handleRetryAll}
        />
      )}

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section aria-label="Sales Agent KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="My active leads"
              value={<AnimatedNumber value={stats.activeLeads.length} />}
              subtext={`${stats.closedLots} closed`}
              subtextTone="positive"
              icon={Users}
              sparkPoints={[1, 2, 2, 3, 2, 4, stats.activeLeads.length]}
            />
            <StatCard
              label="Available lots"
              value={<AnimatedNumber value={stats.availableCount} />}
              subtext={`Across ${stats.sectionCount} sections`}
              icon={MapPin}
              sparkPoints={[90, 88, 86, 85, 84, 83, 82]}
            />
            <StatCard
              label="Holds expiring soon"
              value={<AnimatedNumber value={stats.holdsWaiting.length} />}
              subtext={stats.holdsWaiting.length === 0 ? 'None in the next 48 hours' : 'Pending review'}
              subtextTone={stats.holdsWaiting.length > 0 ? 'warning' : 'default'}
              icon={Clock}
              iconTone="warning"
              sparkPoints={[0, 1, 0, 2, 1, stats.holdsWaiting.length, stats.holdsWaiting.length]}
              sparkColor="var(--color-lot-reserved)"
            />
            <StatCard
              label="Inquiries waiting"
              value={<AnimatedNumber value={stats.pendingInquiries.length} />}
              subtext={
                stats.pendingInquiries.length === 0
                  ? 'You’re all caught up'
                  : 'Needs reply'
              }
              subtextTone={stats.pendingInquiries.length === 0 ? 'positive' : 'default'}
              icon={Mail}
              sparkPoints={[3, 2, 4, 2, 1, stats.pendingInquiries.length, stats.pendingInquiries.length]}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Pending inquiries & holds */}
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
                    Pending inquiries & holds
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Actionable customer queue · prioritize hold requests
                  </p>
                </div>
                <Link
                  to="/staff/inquiries"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>{stats.activeLeads.length > 0 ? `View all ${stats.activeLeads.length}` : 'View history'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {filteredQueue.length === 0 ? (
                <DataState
                  kind={search.trim() ? 'no-results' : 'empty'}
                  title={search.trim() ? 'No matching inquiries' : 'No inquiries waiting'}
                  description={
                    search.trim()
                      ? 'Try another customer name or lot code.'
                      : 'New inquiries and hold requests assigned to you will appear here.'
                  }
                  onAction={search.trim() ? () => setSearch('') : undefined}
                  className="py-8"
                />
              ) : (
                <ul className="space-y-2.5">
                  {filteredQueue.map((inq) => (
                    <li
                      key={inq.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border px-4 py-3"
                      style={{
                        borderColor: 'var(--color-border-subtle)',
                        backgroundColor: 'var(--color-surface-canvas)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                          {inq.customerName}
                        </p>
                        <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          {inq.type} · {formatShortDate(inq.createdAt)}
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
                        {inq.lotCode}
                      </span>

                      <InquiryStatusBadge status={inq.status} size="sm" />

                      <Link to="/staff/inquiries">
                        <Button size="sm" kind="primary">
                          Review
                        </Button>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Personal monthly target */}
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
                  Personal monthly target
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Monthly closed-lot quota
                </p>
              </div>

              <div className="flex justify-center py-2">
                <DonutRing
                  size={140}
                  strokeWidth={16}
                  centerPrimary={`${targetPct}%`}
                  centerSecondary={`${stats.closedLots} / ${MONTHLY_TARGET_LOTS} lots`}
                  segments={[
                    { label: 'Closed', value: stats.closedLots, color: 'var(--color-brand-primary)' },
                    {
                      label: 'Remaining',
                      value: Math.max(0, MONTHLY_TARGET_LOTS - stats.closedLots),
                      color: 'var(--color-surface-subtle)',
                    },
                  ]}
                />
              </div>

              <div
                className="rounded-[var(--radius-lg)] border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div className="flex items-center justify-between text-caption">
                  <span className="font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                    Lead conversion rate
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--color-status-success)' }}>
                    {stats.conversionRate}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {stats.activeLeads.length}
                    </p>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Active
                    </p>
                  </div>
                  <div>
                    <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {stats.holdsWaiting.length}
                    </p>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Holds
                    </p>
                  </div>
                  <div>
                    <p className="text-display-s tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {stats.closedLots}
                    </p>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Closed
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Lead pipeline */}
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
                  Lead pipeline
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {stats.activeLeads.length} active requests across stages
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    label: 'New inquiry',
                    count: stats.pendingInquiries.filter((i) => i.type === 'Inquiry').length,
                    color: 'var(--color-brand-primary)',
                  },
                  {
                    label: 'Pending hold request',
                    count: stats.holdsWaiting.length,
                    color: 'var(--color-lot-reserved)',
                  },
                  {
                    label: 'Awaiting cashier payment',
                    count: stats.activeLeads.filter((i) => i.status === 'Approved - Awaiting Payment').length,
                    color: 'var(--color-lot-sold)',
                  },
                ].map((stage) => (
                  <div key={stage.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-body-s">
                      <span className="font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                        {stage.label}
                      </span>
                      <span className="tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                        {stage.count} lead{stage.count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${
                            stats.activeLeads.length > 0
                              ? Math.max(4, Math.round((stage.count / stats.activeLeads.length) * 100))
                              : 0
                          }%`,
                          backgroundColor: stage.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Available inventory by type */}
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
                    Available inventory by type
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {stats.availableCount.toLocaleString('en-PH')} available lots across {stats.sectionCount} sections
                  </p>
                </div>
                <Link
                  to="/staff/map"
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>View on Map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="space-y-3">
                {stats.byType.map((item) => {
                  const pct =
                    stats.availableCount > 0
                      ? Math.round((item.available / stats.availableCount) * 100)
                      : 0
                  return (
                    <div
                      key={item.type}
                      className="rounded-[var(--radius-md)] border p-3.5 space-y-2"
                      style={{
                        borderColor: 'var(--color-border-subtle)',
                        backgroundColor: 'var(--color-surface-canvas)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                            {item.type}
                          </p>
                          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {item.minPrice > 0 ? `From ${formatPhpCompact(item.minPrice)}` : 'Ask office for pricing'}
                          </p>
                        </div>
                        <span className="text-label-s font-semibold tabular-nums" style={{ color: 'var(--color-lot-available)' }}>
                          {item.available.toLocaleString('en-PH')} available
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(pct, item.available > 0 ? 4 : 0)}%`,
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
        </>
      )}
    </div>
  )
}
