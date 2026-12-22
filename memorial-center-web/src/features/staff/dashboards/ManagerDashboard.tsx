import { useQuery } from '@tanstack/react-query'
import { Calendar, ChevronRight, Download, Map as MapIcon, MapPin, Receipt, Tag, TrendingUp, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { InquiryStatusPill, StatusPill } from '../../../components/ui/StatusPill'
import { Tab, TabList } from '../../../components/ui/Tab'
import { useToast } from '../../../components/ui/toastContext'
import { deceasedService } from '../../../services/deceasedService'
import { inquiryService } from '../../../services/inquiryService'
import { lotService } from '../../../services/lotService'
import { paymentService } from '../../../services/paymentService'
import { sectionService } from '../../../services/sectionService'
import type { Lot, ParkSection } from '../../../types/schemas'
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
import { formatCalendarDate, formatPhpCompact, formatShortDate, formatTodayLabel, getFirstName } from './dashboardFormat'

/** Zones in park order. A lawn belongs to the first zone whose prefix its name starts with. */
const ZONES: Array<{ name: string; prefixes: string[] }> = [
  { name: 'Memory Lawns', prefixes: ['Memory Lawn'] },
  { name: 'Eternal Lawns', prefixes: ['Eternal Lawn'] },
  { name: 'Gentle Acres', prefixes: ['Gentle Acres'] },
  { name: 'Emerald Lawns', prefixes: ['Emerald Lawn'] },
  { name: 'Estates & Plazas', prefixes: [] },
]

function zoneOf(sectionName: string): string {
  return ZONES.find((z) => z.prefixes.some((p) => sectionName.startsWith(p)))?.name ?? 'Estates & Plazas'
}

interface InventoryRow {
  id: string
  name: string
  total: number
  free: number
  taken: number
  takenPct: number
}

function summarize(id: string, name: string, lots: Lot[]): InventoryRow {
  const taken = lots.filter((l) => l.status === 'Sold' || l.status === 'Occupied').length
  return {
    id,
    name,
    total: lots.length,
    free: lots.filter((l) => l.status === 'Available').length,
    taken,
    takenPct: lots.length > 0 ? Math.round((taken / lots.length) * 100) : 0,
  }
}

function buildInventory(sections: ParkSection[], lots: Lot[]) {
  const lotsBySection = new Map<string, Lot[]>()
  for (const lot of lots) {
    const list = lotsBySection.get(lot.sectionId) ?? []
    list.push(lot)
    lotsBySection.set(lot.sectionId, list)
  }
  return ZONES.map((zone) => {
    const zoneSections = sections
      .filter((s) => zoneOf(s.name) === zone.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
    const lawns = zoneSections.map((s) => summarize(s.id, s.name, lotsBySection.get(s.id) ?? []))
    const zoneLots = zoneSections.flatMap((s) => lotsBySection.get(s.id) ?? [])
    return { ...summarize(zone.name, zone.name, zoneLots), lawns }
  }).filter((z) => z.lawns.length > 0)
}

function queryState(q: { isLoading: boolean; isError: boolean }, isEmpty = false): CardState {
  if (q.isLoading) return 'loading'
  if (q.isError) return 'error'
  return isEmpty ? 'empty' : 'ready'
}

function TakenBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div
      className="h-2 w-full min-w-[80px] overflow-hidden rounded-full bg-[var(--color-surface-subtle)]"
      role="img"
      aria-label={`${label}: ${pct}% taken`}
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--color-brand-primary)' }} />
    </div>
  )
}

export function ManagerDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string[]>([])
  const [feedTab, setFeedTab] = useState<'interments' | 'collections'>('interments')

  const sectionsQuery = useQuery({ queryKey: ['sections'], queryFn: () => sectionService.getAll() })
  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  const inquiriesQuery = useQuery({ queryKey: ['inquiries'], queryFn: () => inquiryService.getAll() })
  const paymentsQuery = useQuery({ queryKey: ['payments'], queryFn: () => paymentService.getAll() })
  const deceasedQuery = useQuery({ queryKey: ['deceased'], queryFn: () => deceasedService.getAll() })

  const lotStats = useMemo(() => {
    const lots = lotsQuery.data ?? []
    const count = (status: Lot['status']) => lots.filter((l) => l.status === status).length
    const available = count('Available')
    const sold = count('Sold')
    const occupied = count('Occupied')
    return {
      available,
      reserved: count('Reserved'),
      sold,
      occupied,
      pctAvailable: lots.length > 0 ? Math.round((available / lots.length) * 100) : 0,
    }
  }, [lotsQuery.data])

  const payments = useMemo(
    () => [...(paymentsQuery.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [paymentsQuery.data],
  )
  const collectedTotal = useMemo(() => payments.reduce((sum, p) => sum + p.amount, 0), [payments])

  const inquiries = useMemo(() => inquiriesQuery.data ?? [], [inquiriesQuery.data])
  const pending = useMemo(
    () => inquiries.filter((i) => i.status === 'Pending').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [inquiries],
  )
  const awaitingPayment = useMemo(() => inquiries.filter((i) => i.status === 'Approved - Awaiting Payment'), [inquiries])
  const attentionCount = pending.length + awaitingPayment.length

  const inventory = useMemo(
    () => buildInventory(sectionsQuery.data ?? [], lotsQuery.data ?? []),
    [sectionsQuery.data, lotsQuery.data],
  )
  const q = search.trim().toLowerCase()
  const visibleInventory = useMemo(() => {
    if (!q) return inventory
    return inventory
      .map((z) => (z.name.toLowerCase().includes(q) ? z : { ...z, lawns: z.lawns.filter((l) => l.name.toLowerCase().includes(q)) }))
      .filter((z) => z.lawns.length > 0)
  }, [inventory, q])

  const interments = useMemo(
    () => [...(deceasedQuery.data ?? [])].sort((a, b) => b.intermentDate.localeCompare(a.intermentDate)).slice(0, 5),
    [deceasedQuery.data],
  )

  const lotsState = queryState(lotsQuery)
  const inventoryState: CardState =
    sectionsQuery.isLoading || lotsQuery.isLoading
      ? 'loading'
      : sectionsQuery.isError || lotsQuery.isError
        ? 'error'
        : visibleInventory.length === 0
          ? 'empty'
          : 'ready'

  function toggleZone(name: string) {
    setExpanded((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]))
  }

  function handleExportCsv() {
    const rows = [
      ['Zone', 'Lawn', 'Total lots', 'Available', 'Sold or occupied', '% taken'],
      ...inventory.flatMap((z) => z.lawns.map((l) => [z.name, l.name, l.total, l.free, l.taken, l.takenPct].map(String))),
    ]
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'mt-zion-inventory-summary.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast({ type: 'success', title: 'Report exported', description: 'Downloaded mt-zion-inventory-summary.csv' })
  }

  const subtitleParts = [formatTodayLabel()]
  if (!inquiriesQuery.isLoading && !inquiriesQuery.isError) {
    subtitleParts.push(
      attentionCount > 0
        ? `${pending.length} pending · ${awaitingPayment.length} awaiting payment`
        : 'No requests waiting',
    )
  }

  return (
    <DashboardShell
      greeting={`Good morning, ${getFirstName(user?.name)}`}
      subtitle={subtitleParts.join(' · ')}
      search={{ value: search, onChange: setSearch, placeholder: 'Search zones and lawns…' }}
      headerBadge={
        !inquiriesQuery.isLoading && !inquiriesQuery.isError && attentionCount === 0 ? (
          <StatusPill tone="success" size="sm">
            All clear
          </StatusPill>
        ) : undefined
      }
      secondaryAction={
        <Button
          kind="secondary"
          leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          onClick={handleExportCsv}
          disabled={inventoryState === 'loading' || inventoryState === 'error'}
        >
          Export Report
        </Button>
      }
      primaryAction={
        <Button leftIcon={<MapIcon className="h-4 w-4" aria-hidden="true" />} onClick={() => navigate('/staff/map')}>
          Open Map Editor
        </Button>
      }
      kpis={
        <>
          <KpiStatCard
            label="Available lots"
            value={lotStats.available.toLocaleString('en-PH')}
            sub={`${lotStats.pctAvailable}% of the park`}
            icon={MapPin}
            state={lotsState === 'empty' ? 'ready' : lotsState}
            onRetry={() => void lotsQuery.refetch()}
          />
          <KpiStatCard
            label="Sold & occupied"
            value={(lotStats.sold + lotStats.occupied).toLocaleString('en-PH')}
            sub={`${lotStats.sold.toLocaleString('en-PH')} sold · ${lotStats.occupied.toLocaleString('en-PH')} occupied`}
            icon={TrendingUp}
            state={lotsState === 'empty' ? 'ready' : lotsState}
            onRetry={() => void lotsQuery.refetch()}
          />
          <KpiStatCard
            label="Reserved"
            value={lotStats.reserved.toLocaleString('en-PH')}
            sub={inquiriesQuery.isError ? 'Holds unavailable' : `${awaitingPayment.length} awaiting payment`}
            icon={Tag}
            tone={awaitingPayment.length > 0 ? 'warning' : 'default'}
            state={lotsQuery.isLoading || inquiriesQuery.isLoading ? 'loading' : lotsQuery.isError ? 'error' : 'ready'}
            onRetry={() => void lotsQuery.refetch()}
          />
          <KpiStatCard
            label="Collected total"
            value={formatPhpCompact(collectedTotal)}
            sub={`${payments.length.toLocaleString('en-PH')} receipts, all time`}
            icon={Wallet}
            state={paymentsQuery.isLoading ? 'loading' : paymentsQuery.isError ? 'error' : 'ready'}
            onRetry={() => void paymentsQuery.refetch()}
          />
        </>
      }
      main={
        <>
          {(inquiriesQuery.isLoading || inquiriesQuery.isError || attentionCount > 0) && (
            <ActionQueueCard
              title="Needs attention"
              description="Requests waiting on the team"
              count={attentionCount}
              viewAll={{ to: '/staff/inquiries', label: 'Open queue' }}
              state={queryState(inquiriesQuery)}
              onRetry={() => void inquiriesQuery.refetch()}
              skeletonRows={3}
            >
              <ActionQueueList label="Needs attention">
                {pending.slice(0, 3).map((inq) => (
                  <ActionQueueRow
                    key={inq.id}
                    title={inq.customerName}
                    subtitle={`${inq.type} · ${formatShortDate(inq.createdAt)}`}
                    meta={
                      <>
                        <LotCodeChip code={inq.lotCode} />
                        <InquiryStatusPill status={inq.status} />
                      </>
                    }
                    actions={
                      <Button size="sm" kind="secondary" onClick={() => navigate('/staff/inquiries')}>
                        Review
                      </Button>
                    }
                  />
                ))}
                {awaitingPayment.length > 0 && (
                  <ActionQueueRow
                    title={`${awaitingPayment.length} approved hold${awaitingPayment.length === 1 ? '' : 's'} awaiting payment`}
                    subtitle="A cashier records the Official Receipt"
                    actions={
                      <Button size="sm" kind="secondary" onClick={() => navigate('/staff/payments')}>
                        View payments
                      </Button>
                    }
                  />
                )}
                {pending.length > 3 && (
                  <li className="pt-3 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    +{pending.length - 3} more pending in the Inquiry Queue
                  </li>
                )}
              </ActionQueueList>
            </ActionQueueCard>
          )}

          <DashboardCard
            title="Inventory by zone"
            description="Open a zone to see its lawns · select a lawn to edit it on the map"
            headerRight={<ViewAllLink to="/staff/map">Open the map</ViewAllLink>}
            state={inventoryState}
            onRetry={() => {
              void sectionsQuery.refetch()
              void lotsQuery.refetch()
            }}
            empty={{ title: 'No lawns match your search', description: 'Try a zone or lawn name, e.g. “Memory”.' }}
            skeletonRows={5}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="text-caption uppercase tracking-wide" style={{ color: 'var(--color-ink-secondary)' }}>
                    <th scope="col" className="pb-2 font-semibold">Zone</th>
                    <th scope="col" className="pb-2 text-right font-semibold">Free</th>
                    <th scope="col" className="pb-2 pl-6 text-right font-semibold">Taken</th>
                    <th scope="col" className="w-[34%] pb-2 pl-4 font-semibold">
                      <span className="sr-only">Share taken</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visibleInventory.map((zone) => {
                    const isOpen = Boolean(q) || expanded.includes(zone.name)
                    return [
                      <tr key={zone.id}>
                        <th scope="row" className="py-2.5 pr-3 font-normal">
                          <button
                            type="button"
                            onClick={() => toggleZone(zone.name)}
                            aria-expanded={isOpen}
                            className="inline-flex min-h-[44px] items-center gap-2 text-left text-label-m lg:min-h-0 cursor-pointer"
                            style={{ color: 'var(--color-ink-primary)' }}
                          >
                            <ChevronRight
                              className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                              aria-hidden="true"
                            />
                            {zone.name}
                            <span className="text-caption font-normal" style={{ color: 'var(--color-ink-secondary)' }}>
                              {zone.lawns.length} {zone.lawns.length === 1 ? 'lawn' : 'lawns'}
                            </span>
                          </button>
                        </th>
                        <td className="py-2.5 text-right text-label-m tabular-nums">{zone.free.toLocaleString('en-PH')}</td>
                        <td className="py-2.5 pl-6 text-right text-body-s tabular-nums">{zone.takenPct}%</td>
                        <td className="py-2.5 pl-4">
                          <TakenBar pct={zone.takenPct} label={zone.name} />
                        </td>
                      </tr>,
                      ...(isOpen
                        ? zone.lawns.map((lawn) => (
                            <tr key={lawn.id} style={{ backgroundColor: 'var(--color-surface-canvas)' }}>
                              <th scope="row" className="py-2 pl-8 pr-3 font-normal">
                                <Link
                                  to={`/staff/map?section=${encodeURIComponent(lawn.id)}`}
                                  className="inline-flex min-h-[44px] items-center text-body-s hover:underline lg:min-h-0"
                                  style={{ color: 'var(--color-brand-primary)' }}
                                >
                                  {lawn.name}
                                </Link>
                              </th>
                              <td className="py-2 text-right text-body-s tabular-nums">{lawn.free.toLocaleString('en-PH')}</td>
                              <td className="py-2 pl-6 text-right text-body-s tabular-nums">{lawn.takenPct}%</td>
                              <td className="py-2 pl-4">
                                <TakenBar pct={lawn.takenPct} label={lawn.name} />
                              </td>
                            </tr>
                          ))
                        : []),
                    ]
                  })}
                </tbody>
              </table>
            </div>
          </DashboardCard>
        </>
      }
      rail={
        <DashboardCard
          title="Recent activity"
          toolbar={
            <TabList label="Recent activity" className="-mt-1 gap-5">
              <Tab active={feedTab === 'interments'} onClick={() => setFeedTab('interments')}>
                Recent interments
              </Tab>
              <Tab active={feedTab === 'collections'} onClick={() => setFeedTab('collections')}>
                Recent collections
              </Tab>
            </TabList>
          }
          state={
            feedTab === 'interments'
              ? queryState(deceasedQuery, interments.length === 0)
              : queryState(paymentsQuery, payments.length === 0)
          }
          onRetry={() => void (feedTab === 'interments' ? deceasedQuery.refetch() : paymentsQuery.refetch())}
          empty={
            feedTab === 'interments'
              ? { title: 'No interment records yet', icon: Calendar }
              : { title: 'No receipts recorded yet', icon: Receipt }
          }
          footer={
            feedTab === 'interments' ? (
              <ViewAllLink to="/staff/deceased">View all interments</ViewAllLink>
            ) : (
              <ViewAllLink to="/staff/payments">View all payments</ViewAllLink>
            )
          }
        >
          <ul className="divide-y" aria-label={feedTab === 'interments' ? 'Recent interments' : 'Recent collections'}>
            {feedTab === 'interments'
              ? interments.map((rec) => (
                  <li key={rec.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-label-m break-words" style={{ color: 'var(--color-ink-primary)' }}>
                        {rec.fullName}
                      </p>
                      <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                        {rec.section} · {rec.lotCode}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                      {formatCalendarDate(rec.intermentDate)}
                    </span>
                  </li>
                ))
              : payments.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-mono-s font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                        {p.receiptNumber}
                      </p>
                      <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                        {p.lotCode} · {p.method} · {formatShortDate(p.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-label-m tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
                      {formatPhpCompact(p.amount)}
                    </span>
                  </li>
                ))}
          </ul>
        </DashboardCard>
      }
    />
  )
}
