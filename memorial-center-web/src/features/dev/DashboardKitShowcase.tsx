import { AlertCircle, Clock, Plus, Receipt, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { InquiryStatusPill, StatusPill } from '../../components/ui/StatusPill'
import {
  ActionQueueCard,
  ActionQueueList,
  ActionQueueRow,
  DashboardCard,
  DashboardShell,
  KpiStatCard,
  LotCodeChip,
  type CardState,
} from '../staff/dashboards/DashboardShell'

const ROWS = [
  { name: 'Maria Clara Santos', lot: 'L0015-B', status: 'Approved - Awaiting Payment' as const, date: 'Dec 20, 2026' },
  { name: 'Ernesto Lim', lot: 'L0275-M', status: 'Approved - Awaiting Payment' as const, date: 'Dec 16, 2026' },
  { name: 'Carmela Uy', lot: 'L0433-S', status: 'Pending' as const, date: 'Dec 20, 2026' },
]

/** Dev-only preview of the shared dashboard primitives in every state. */
export function DashboardKitShowcase() {
  const [state, setState] = useState<CardState>('ready')
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const kpiState = state === 'empty' ? 'ready' : state

  return (
    <div className="space-y-4" data-testid="dashboard-kit">
      <div className="flex flex-wrap items-center gap-2">
        {(['ready', 'loading', 'empty', 'error'] as const).map((s) => (
          <Button key={s} size="sm" kind={s === state ? 'primary' : 'secondary'} onClick={() => setState(s)}>
            {s}
          </Button>
        ))}
      </div>

      <div className="rounded-[var(--radius-xl)] border p-6" style={{ backgroundColor: 'var(--color-surface-canvas)' }}>
        <DashboardShell
          greeting="Good morning, Grace"
          subtitle="Wednesday, 23 Dec · 2 approved holds awaiting payment"
          search={{ value: search, onChange: setSearch, placeholder: 'Search receipts, holds…' }}
          secondaryAction={<Button kind="secondary">Export report</Button>}
          primaryAction={<Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Record Payment</Button>}
          headerBadge={<StatusPill tone="success" size="sm">All clear</StatusPill>}
          kpis={
            <>
              <KpiStatCard label="Awaiting payment" value="2" sub="₱190,000" icon={Clock} state={kpiState} onRetry={() => setState('ready')} />
              <KpiStatCard label="Collected today" value="₱0" sub="0 receipts issued" icon={Receipt} state={kpiState} />
              <KpiStatCard label="Collected this month" value="₱2.48M" sub="139 receipts this month" icon={Wallet} tone="warning" state={kpiState} />
              <KpiStatCard label="Overdue installments" value="11" sub="₱55,222 due" icon={AlertCircle} tone="danger" state={kpiState} />
            </>
          }
          main={
            <ActionQueueCard
              title="Approved holds awaiting payment"
              description="Ready for Official Receipt"
              count={state === 'empty' ? 0 : ROWS.length}
              tabs={[
                { id: 'all', label: 'All', count: 3 },
                { id: 'hold', label: 'Hold Requests', count: 2 },
                { id: 'await', label: 'Awaiting Payment', count: 2 },
              ]}
              activeTab={tab}
              onTabChange={setTab}
              viewAll={{ to: '/staff/payments' }}
              state={state}
              onRetry={() => setState('ready')}
              empty={{ title: 'No holds awaiting payment', description: 'Approved holds appear here for the cashier.' }}
            >
              <ActionQueueList label="Holds awaiting payment">
                {ROWS.map((r) => (
                  <ActionQueueRow
                    key={r.lot}
                    title={r.name}
                    subtitle={`Lawn Lot · ${r.date}`}
                    meta={
                      <>
                        <LotCodeChip code={r.lot} />
                        <InquiryStatusPill status={r.status} />
                        <span className="text-label-m tabular-nums">₱95,000</span>
                      </>
                    }
                    actions={<Button size="sm">Record Payment</Button>}
                  />
                ))}
              </ActionQueueList>
            </ActionQueueCard>
          }
          rail={
            <DashboardCard
              title="Recent receipts issued"
              state={state}
              onRetry={() => setState('ready')}
              empty={{ title: 'No receipts yet', description: 'Recorded payments show here.' }}
            >
              <p className="text-body-s tabular-nums">OR-0004828 · L0339-O · ₱19,000</p>
            </DashboardCard>
          }
        />
      </div>
    </div>
  )
}
