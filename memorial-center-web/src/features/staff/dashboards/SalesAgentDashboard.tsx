import { useQuery } from '@tanstack/react-query'
import { Clock, Mail, MapPin, Plus, Target, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { InquiryStatusPill, StatusPill } from '../../../components/ui/StatusPill'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import type { Inquiry, LotType } from '../../../types/schemas'
import { useAuth } from '../../auth/authContext'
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

const MONTHLY_TARGET_LOTS = 10
const HOLD_DAYS = 7
const EXPIRING_WINDOW_MS = 48 * 60 * 60 * 1000
const QUEUE_ROWS = 6

type Stage = 'all' | 'new' | 'holds' | 'awaiting'
const STAGES: Stage[] = ['all', 'new', 'holds', 'awaiting']

/** A 7-day hold runs from the day it was requested. */
function holdExpiresAt(inq: Inquiry): number {
  return new Date(inq.createdAt).getTime() + HOLD_DAYS * 24 * 60 * 60 * 1000
}

function isOpenHold(inq: Inquiry): boolean {
  return inq.type === 'Hold Request' && (inq.status === 'Pending' || inq.status === 'Approved - Awaiting Payment')
}

function expiryLabel(expiresAt: number, now: number): string {
  const hours = Math.round((expiresAt - now) / (60 * 60 * 1000))
  if (hours <= 0) return 'Hold expired'
  if (hours < 24) return `Expires in ${hours}h`
  const days = Math.round(hours / 24)
  return `Expires in ${days} day${days === 1 ? '' : 's'}`
}

function stageOf(inq: Inquiry): Exclude<Stage, 'all'> | null {
  if (inq.status === 'Approved - Awaiting Payment') return 'awaiting'
  if (inq.status !== 'Pending') return null
  return inq.type === 'Hold Request' ? 'holds' : 'new'
}

function queryState(q: { isLoading: boolean; isError: boolean }, isEmpty = false): CardState {
  if (q.isLoading) return 'loading'
  if (q.isError) return 'error'
  return isEmpty ? 'empty' : 'ready'
}

export function SalesAgentDashboard() {
  const [referenceDate] = useState(() => new Date())
  const now = referenceDate.getTime()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const stageParam = searchParams.get('stage') as Stage | null
  const stage: Stage = stageParam && STAGES.includes(stageParam) ? stageParam : 'all'

  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })

  const pipeline = useMemo(() => {
    const inquiries = inquiriesQuery.data ?? []
    const active = inquiries.filter((i) => stageOf(i) !== null)
    const pending = inquiries.filter((i) => i.status === 'Pending')
    const expiringSoon = inquiries.filter((i) => isOpenHold(i) && holdExpiresAt(i) - now <= EXPIRING_WINDOW_MS)
    const closedThisMonth = inquiries.filter((i) => {
      if (i.status !== 'Completed') return false
      const d = new Date(i.createdAt)
      return d.getFullYear() === referenceDate.getFullYear() && d.getMonth() === referenceDate.getMonth()
    }).length
    const counts = { all: active.length, new: 0, holds: 0, awaiting: 0 }
    for (const i of active) counts[stageOf(i)!] += 1
    return {
      active,
      pending,
      expiringSoon,
      closedThisMonth,
      counts,
      conversionRate: inquiries.length > 0 ? Math.round((closedThisMonth / inquiries.length) * 100) : 0,
    }
  }, [inquiriesQuery.data, now, referenceDate])

  const queue = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (
      pipeline.active
        .filter((i) => stage === 'all' || stageOf(i) === stage)
        .filter(
          (i) =>
            !q ||
            i.customerName.toLowerCase().includes(q) ||
            i.lotCode.toLowerCase().includes(q) ||
            i.type.toLowerCase().includes(q),
        )
        // Holds first, soonest expiry first; then inquiries, oldest first.
        .sort((a, b) => {
          const ah = isOpenHold(a) ? holdExpiresAt(a) : Infinity
          const bh = isOpenHold(b) ? holdExpiresAt(b) : Infinity
          return ah !== bh ? ah - bh : a.createdAt.localeCompare(b.createdAt)
        })
    )
  }, [pipeline.active, stage, search])

  const inventory = useMemo(() => {
    const available = (lotsQuery.data ?? []).filter((l) => l.status === 'Available')
    const types: LotType[] = ['Lawn Lot', 'Family Estate']
    return {
      total: available.length,
      rows: types.map((type) => {
        const matching = available.filter((l) => l.type === type)
        return {
          type,
          available: matching.length,
          from: matching.length > 0 ? Math.min(...matching.map((l) => l.price)) : 0,
        }
      }),
    }
  }, [lotsQuery.data])

  const quotaPct = Math.min(100, Math.round((pipeline.closedThisMonth / MONTHLY_TARGET_LOTS) * 100))
  const inquiriesState = queryState(inquiriesQuery)
  const kpiState = inquiriesState === 'empty' ? 'ready' : inquiriesState
  const monthName = referenceDate.toLocaleDateString('en-PH', { month: 'long' })

  function setStage(next: string) {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        if (next === 'all') params.delete('stage')
        else params.set('stage', next)
        return params
      },
      { replace: true },
    )
  }

  const subtitle =
    inquiriesState === 'ready'
      ? `${formatTodayLabel()} · ${pipeline.pending.length} waiting for a reply · ${pipeline.expiringSoon.length} hold${pipeline.expiringSoon.length === 1 ? '' : 's'} expiring within 48h`
      : formatTodayLabel()

  return (
    <DashboardShell
      greeting={`Good morning, ${getFirstName(user?.name)}`}
      subtitle={subtitle}
      search={{ value: search, onChange: setSearch, placeholder: 'Search leads by name or lot…' }}
      primaryAction={
        <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={() => navigate('/staff/inquiries')}>
          New Lead
        </Button>
      }
      kpis={
        <>
          <KpiStatCard
            label="Active leads"
            value={String(pipeline.counts.all)}
            sub={`${pipeline.closedThisMonth} closed in ${monthName}`}
            icon={Users}
            state={kpiState}
            onRetry={() => void inquiriesQuery.refetch()}
          />
          <KpiStatCard
            label="Holds expiring soon"
            value={String(pipeline.expiringSoon.length)}
            sub={pipeline.expiringSoon.length > 0 ? 'Within 48 hours' : 'None in the next 48 hours'}
            tone={pipeline.expiringSoon.length > 0 ? 'warning' : 'default'}
            icon={Clock}
            state={kpiState}
            onRetry={() => void inquiriesQuery.refetch()}
          />
          <KpiStatCard
            label="Inquiries waiting"
            value={String(pipeline.pending.length)}
            sub={pipeline.pending.length > 0 ? 'Needs reply' : 'All answered'}
            icon={Mail}
            state={kpiState}
            onRetry={() => void inquiriesQuery.refetch()}
          />
          <KpiStatCard
            label="Monthly quota"
            value={`${pipeline.closedThisMonth} / ${MONTHLY_TARGET_LOTS}`}
            sub={`${quotaPct}% of ${monthName} target`}
            icon={Target}
            state={kpiState}
            onRetry={() => void inquiriesQuery.refetch()}
          />
        </>
      }
      main={
        <ActionQueueCard
          title="Your queue"
          description="Inquiries and 7-day holds · holds expiring soonest first"
          count={queue.length}
          tabs={[
            { id: 'all', label: 'All', count: pipeline.counts.all },
            { id: 'new', label: 'New Inquiry', count: pipeline.counts.new },
            { id: 'holds', label: 'Hold Requests', count: pipeline.counts.holds },
            { id: 'awaiting', label: 'Awaiting Payment', count: pipeline.counts.awaiting },
          ]}
          activeTab={stage}
          onTabChange={setStage}
          viewAll={{ to: '/staff/inquiries', label: 'Open Inquiry Queue' }}
          state={queryState(inquiriesQuery, queue.length === 0)}
          onRetry={() => void inquiriesQuery.refetch()}
          empty={{
            title: search ? 'No leads match your search' : 'Nothing waiting in this stage',
            description: search ? 'Try a customer name or lot code.' : 'New requests from the customer site show up here.',
          }}
          skeletonRows={5}
        >
          <ActionQueueList label="Your queue">
            {queue.slice(0, QUEUE_ROWS).map((inq) => {
              const expires = isOpenHold(inq) ? holdExpiresAt(inq) : null
              const urgent = expires !== null && expires - now <= EXPIRING_WINDOW_MS
              return (
                <ActionQueueRow
                  key={inq.id}
                  title={inq.customerName}
                  subtitle={`${inq.type} · ${formatShortDate(inq.createdAt)}`}
                  meta={
                    <>
                      <LotCodeChip code={inq.lotCode} />
                      <InquiryStatusPill status={inq.status} />
                      {expires !== null && (
                        <StatusPill tone={urgent ? 'danger' : 'neutral'} icon={Clock} size="sm">
                          {expiryLabel(expires, now)}
                        </StatusPill>
                      )}
                    </>
                  }
                  actions={
                    <Button size="sm" kind="secondary" onClick={() => navigate('/staff/inquiries')}>
                      Review
                    </Button>
                  }
                />
              )
            })}
            {queue.length > QUEUE_ROWS && (
              <li className="pt-3 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                +{queue.length - QUEUE_ROWS} more in the Inquiry Queue
              </li>
            )}
          </ActionQueueList>
        </ActionQueueCard>
      }
      rail={
        <>
          <DashboardCard
            title="Personal monthly target"
            description={`${monthName} · closed requests`}
            state={inquiriesState}
            onRetry={() => void inquiriesQuery.refetch()}
            skeletonRows={2}
          >
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <p
                  className="text-[28px] leading-8 font-medium tabular-nums"
                  style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink-primary)' }}
                >
                  {pipeline.closedThisMonth}
                  <span className="text-body-m" style={{ color: 'var(--color-ink-secondary)' }}>
                    {' '}/ {MONTHLY_TARGET_LOTS} lots
                  </span>
                </p>
                <span className="text-label-m tabular-nums" style={{ color: 'var(--color-brand-primary)' }}>
                  {quotaPct}%
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={MONTHLY_TARGET_LOTS}
                aria-valuenow={pipeline.closedThisMonth}
                aria-label="Monthly quota"
              >
                <div className="h-full rounded-full" style={{ width: `${quotaPct}%`, backgroundColor: 'var(--color-brand-primary)' }} />
              </div>
              <p className="flex items-center justify-between text-body-s tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                <span>Lead conversion rate</span>
                <span className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                  {pipeline.conversionRate}%
                </span>
              </p>
            </div>
          </DashboardCard>

          <DashboardCard
            title="Available inventory by type"
            description={`${inventory.total.toLocaleString('en-PH')} lots available`}
            footer={<ViewAllLink to="/staff/map">View on Map</ViewAllLink>}
            state={queryState(lotsQuery, inventory.total === 0)}
            onRetry={() => void lotsQuery.refetch()}
            empty={{ title: 'No lots available right now', icon: MapPin }}
            skeletonRows={2}
          >
            <ul className="divide-y" aria-label="Available inventory by type">
              {inventory.rows.map((row) => (
                <li key={row.type} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                      {row.type}
                    </p>
                    <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                      {row.available > 0 ? `From ${formatPhpCompact(row.from)}` : 'None available'}
                    </p>
                  </div>
                  <Link
                    to="/staff/map"
                    className="inline-flex shrink-0 items-center whitespace-nowrap text-label-m tabular-nums hover:underline pointer-coarse:min-h-11"
                    style={{ color: 'var(--color-brand-primary)' }}
                  >
                    {row.available.toLocaleString('en-PH')}
                    <span className="sr-only"> {row.type} lots available</span>
                  </Link>
                </li>
              ))}
            </ul>
          </DashboardCard>
        </>
      }
    />
  )
}
