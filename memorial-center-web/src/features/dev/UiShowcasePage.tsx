import { DashboardKitShowcase } from './DashboardKitShowcase'
import type { ColumnDef } from '@tanstack/react-table'
import { Mail, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  CustomerAccountHeader,
  CustomerTopNav,
  PhoneTopBar,
} from '../../components/AppShellCustomer'
import { StaffSidebar } from '../../components/AppShellStaff'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { InquiryStatusBadge } from '../../components/InquiryStatusBadge'
import { PaymentStatusBadge } from '../../components/PaymentStatusBadge'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { FilterSelect } from '../../components/ui/FilterSelect'
import { Modal } from '../../components/ui/Modal'
import { SearchField } from '../../components/ui/SearchField'
import { Tab, TabList } from '../../components/ui/Tab'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/toastContext'
import type { InquiryStatus, LotStatus } from '../../types/schemas'
import { AccountTabs, PhoneAccountTabBar, type AccountTabKey } from '../account/AccountNav'
import { PackageCard } from '../customer/PackageCard'
import { MapLegend } from '../map/MapLegend'
import type { StaffRole } from '../staff/staffPermissions'

interface SampleRow {
  id: string
  lotCode: string
  customer: string
  email: string
  status: LotStatus
  price: number
}

const SAMPLE_ROWS: SampleRow[] = [
  {
    id: '1',
    lotCode: 'L0142-B',
    customer: 'Maria Clara Santos',
    email: 'maria.santos@gmail.com',
    status: 'Sold',
    price: 95000,
  },
  {
    id: '2',
    lotCode: 'L0087-A',
    customer: 'Jose Rizal Mercado',
    email: 'j.mercado@example.com',
    status: 'Reserved',
    price: 120000,
  },
  {
    id: '3',
    lotCode: 'L0014-C',
    customer: 'Elena Bautista',
    email: 'elena.b@example.com',
    status: 'Available',
    price: 95000,
  },
  {
    id: '4',
    lotCode: 'L0002-T',
    customer: 'Protected Park Tree',
    email: 'grounds@mtzion.ph',
    status: 'Not for Sale',
    price: 0,
  },
]

const SAMPLE_COLUMNS: ReadonlyArray<ColumnDef<StaffTableFeatures, SampleRow, unknown>> = [
  {
    accessorKey: 'lotCode',
    header: 'Lot Code',
    cell: (info) => <span className="text-mono-s">{String(info.getValue())}</span>,
  },
  {
    accessorKey: 'customer',
    header: 'Customer',
    cell: ({ row }) => (
      <div className="leading-tight">
        <p className="text-label-m">{row.original.customer}</p>
        <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
          {row.original.email}
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: (info) => <StatusBadge status={info.getValue() as LotStatus} size="sm" />,
  },
  {
    accessorKey: 'price',
    header: 'Price',
    cell: (info) => {
      const value = info.getValue() as number
      return (
        <span className="text-label-m tabular-nums">
          {value > 0 ? `₱ ${value.toLocaleString('en-PH')}` : '—'}
        </span>
      )
    },
  },
]

const COLOR_SWATCHES = [
  { label: 'surface/canvas', varName: '--color-surface-canvas' },
  { label: 'surface/card', varName: '--color-surface-card' },
  { label: 'surface/subtle', varName: '--color-surface-subtle' },
  { label: 'brand/primary', varName: '--color-brand-primary' },
  { label: 'brand/primary-hover', varName: '--color-brand-primary-hover' },
  { label: 'brand/accent', varName: '--color-brand-accent' },
  { label: 'brand/accent-soft', varName: '--color-brand-accent-soft' },
  { label: 'lot/available', varName: '--color-lot-available' },
  { label: 'lot/reserved', varName: '--color-lot-reserved' },
  { label: 'lot/sold', varName: '--color-lot-sold' },
  { label: 'lot/occupied', varName: '--color-lot-occupied' },
  { label: 'lot/maintenance', varName: '--color-lot-maintenance' },
  { label: 'lot/not-for-sale', varName: '--color-lot-not-for-sale' },
  { label: 'status/warning', varName: '--color-status-warning' },
  { label: 'status/error', varName: '--color-status-error' },
]

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section
      className="rounded-[var(--radius-xl)] border p-6 space-y-5"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="space-y-1 border-b pb-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
        <h2 className="text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </h2>
        {subtitle && (
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

export function UiShowcasePage() {
  const { toast } = useToast()
  const [searchValue, setSearchValue] = useState('Santos')
  const [statusFilter, setStatusFilter] = useState('All')
  const [activeTab, setActiveTab] = useState<'browse' | 'locator'>('browse')
  const [accountTab, setAccountTab] = useState<AccountTabKey>('overview')
  const [sidebarRole, setSidebarRole] = useState<StaffRole>('Admin')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [destructiveOpen, setDestructiveOpen] = useState(false)

  const lotStatuses: LotStatus[] = [
    'Available',
    'Reserved',
    'Sold',
    'Occupied',
    'Maintenance',
    'Not for Sale',
  ]
  const inquiryStatuses: InquiryStatus[] = [
    'Pending',
    'Approved - Awaiting Payment',
    'Completed',
    'Released',
  ]

  return (
    <div
      className="min-h-screen px-4 py-8 sm:px-8 lg:px-12"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-6">
        <header className="space-y-2">
          <p className="text-overline" style={{ color: 'var(--color-brand-primary)' }}>
            Dev-only · Phase 0 Verification
          </p>
          <h1 className="text-display-xl">Memorial Home Zion · UI Foundations</h1>
          <p className="text-body-m max-w-2xl" style={{ color: 'var(--color-ink-secondary)' }}>
            Tokens, typography scale, elevations, badges, controls, overlays, data states, table,
            navigation shells, and package cards matching Figma Foundations (109:394) and Components
            (102:42).
          </p>
        </header>

        <SectionCard title="1. Colour Tokens" subtitle="All CSS custom properties from src/styles/design-tokens.css">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {COLOR_SWATCHES.map((sw) => (
              <div
                key={sw.label}
                className="overflow-hidden rounded-[var(--radius-md)] border"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <div className="h-12 w-full" style={{ backgroundColor: `var(${sw.varName})` }} />
                <div className="px-2.5 py-2">
                  <p className="text-label-s truncate">{sw.label}</p>
                  <p className="text-mono-s truncate" style={{ color: 'var(--color-ink-secondary)' }}>
                    {sw.varName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="2. Typography & Elevations" subtitle="Newsreader display, Inter UI, JetBrains Mono codes">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <p className="text-display-xl">Display/XL — Mt. Zion</p>
              <p className="text-display-l">Display/L — Memorial Grounds</p>
              <p className="text-display-m">Display/M — Family Estate</p>
              <p className="text-display-s">Display/S — Record Lot Payment</p>
              <p className="text-heading-m">Heading/M — Recent inquiries</p>
              <p className="text-heading-s">Heading/S — Payment recorded</p>
              <p className="text-body-m">Body/M — Calm editorial body copy at 14/22.</p>
              <p className="text-body-s">Body/S — Secondary compact table copy at 13/20.</p>
              <p className="text-label-m">Label/M — Button &amp; input label</p>
              <p className="text-label-s">Label/S — Badge &amp; compact label</p>
              <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                Caption — Helper text at 12/16
              </p>
              <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
                Overline — Staff Portal
              </p>
              <p className="text-mono-s">Mono/S — L0142-B · HR-2026-00418 · OR-0004821</p>
            </div>

            <div className="flex flex-col gap-4">
              {(['--shadow-card', '--shadow-popover', '--shadow-modal'] as const).map((token) => (
                <div
                  key={token}
                  className="rounded-[var(--radius-lg)] border p-4"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: 'var(--color-border-subtle)',
                    boxShadow: `var(${token})`,
                  }}
                >
                  <p className="text-heading-s">{token}</p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    Elevation preview surface
                  </p>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="3. Status Badges" subtitle="Icon + text label on every status (never color alone)">
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
                Lot Status Badge (Staff &amp; Customer)
              </p>
              <div className="flex flex-wrap gap-2">
                {lotStatuses.map((st) => (
                  <StatusBadge key={st} status={st} />
                ))}
                <StatusBadge status="Sold" customerMode />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
                Inquiry Status Badge
              </p>
              <div className="flex flex-wrap gap-2">
                {inquiryStatuses.map((st) => (
                  <InquiryStatusBadge key={st} status={st} />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-overline" style={{ color: 'var(--color-ink-secondary)' }}>
                Payment Status Badge
              </p>
              <div className="flex flex-wrap gap-2">
                {(['Paid', 'Due', 'Upcoming', 'Overdue'] as const).map((st) => (
                  <PaymentStatusBadge key={st} status={st} />
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="4. Buttons & Form Controls" subtitle="Action Button (M 40px / S 32px), TextField, TextArea, SearchField, FilterSelect, Tab">
          <div className="flex flex-wrap items-center gap-3">
            <Button kind="primary" leftIcon={<Plus className="h-4 w-4" />}>Primary M</Button>
            <Button kind="secondary">Secondary M</Button>
            <Button kind="destructive" leftIcon={<Trash2 className="h-4 w-4" />}>Destructive M</Button>
            <Button kind="ghost">Ghost M</Button>
            <Button kind="primary" loading>Loading</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button kind="primary" size="sm">Primary S</Button>
            <Button kind="secondary" size="sm">Secondary S</Button>
            <Button kind="destructive" size="sm">Destructive S</Button>
            <Button kind="ghost" size="sm">Ghost S</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <TextField
              label="Email address"
              placeholder="name@mtzion.ph"
              leftIcon={<Mail className="h-4 w-4" />}
              helperText="Use your registered Mt. Zion account email."
            />
            <TextField
              label="Phone number"
              defaultValue="0917"
              error="Enter a valid +63 mobile number."
            />
            <TextArea
              label="Message"
              placeholder="Preferred schedule for site visit or questions"
              helperText="Optional. Our Rosales advisor replies within 1 business day."
            />
            <TextArea
              label="Message (Error)"
              defaultValue=""
              placeholder="Preferred schedule for site visit or questions"
              error="Please tell us your preferred visit date."
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <SearchField
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onClear={() => setSearchValue('')}
              placeholder="Search name, section or lot code (e.g. L0001-A)"
              containerClassName="w-full max-w-sm"
            />
            <FilterSelect
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              isActive={statusFilter !== 'All'}
              options={[
                { value: 'All', label: 'All Statuses' },
                { value: 'Available', label: 'Available' },
                { value: 'Reserved', label: 'Reserved' },
                { value: 'Sold', label: 'Sold' },
              ]}
            />
            <TabList label="Map panel tabs">
              <Tab active={activeTab === 'browse'} onClick={() => setActiveTab('browse')}>
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Browse
              </Tab>
              <Tab active={activeTab === 'locator'} onClick={() => setActiveTab('locator')}>
                Locator
              </Tab>
            </TabList>
          </div>
        </SectionCard>

        <SectionCard title="5. Modals & Toasts" subtitle="Focus-trapped Modal (Confirm & Destructive) + ToastProvider">
          <div className="flex flex-wrap gap-3">
            <Button kind="primary" onClick={() => setConfirmOpen(true)}>
              Open Confirm Modal
            </Button>
            <Button kind="destructive" onClick={() => setDestructiveOpen(true)}>
              Open Destructive Modal
            </Button>
            <Button
              kind="secondary"
              onClick={() =>
                toast({
                  type: 'success',
                  title: 'Payment recorded',
                  description: 'Receipt OR-0004821 logged. Lot L0142-B is now Sold.',
                })
              }
            >
              Success Toast
            </Button>
            <Button
              kind="secondary"
              onClick={() =>
                toast({
                  type: 'error',
                  title: "Couldn't save changes",
                  description: 'Check your connection and try again.',
                })
              }
            >
              Error Toast
            </Button>
            <Button
              kind="secondary"
              onClick={() =>
                toast({
                  type: 'warning',
                  title: 'Hold expires tomorrow',
                  description: 'Lot L0087-A is held for Maria Santos until 21 Dec.',
                })
              }
            >
              Warning Toast
            </Button>
            <Button
              kind="secondary"
              onClick={() =>
                toast({
                  type: 'info',
                  title: 'Map updated',
                  description: '2 lots changed status since you opened this page.',
                })
              }
            >
              Info Toast
            </Button>
          </div>

          <Modal
            open={confirmOpen}
            kind="confirm"
            title="Record Lot Payment"
            subtitle="Logs the receipt, marks the inquiry Completed, and updates the lot to Sold."
            onClose={() => setConfirmOpen(false)}
            footer={
              <>
                <Button kind="secondary" onClick={() => setConfirmOpen(false)}>
                  Cancel
                </Button>
                <Button
                  kind="primary"
                  onClick={() => {
                    setConfirmOpen(false)
                    toast({
                      type: 'success',
                      title: 'Payment recorded',
                      description: 'Receipt OR-0004821 logged. Lot L0142-B is now Sold.',
                    })
                  }}
                >
                  Confirm Payment
                </Button>
              </>
            }
          >
            <p className="text-label-m">₱ 85,000.00 · Cash · Maria Clara Santos</p>
          </Modal>

          <Modal
            open={destructiveOpen}
            kind="destructive"
            title="Delete Deceased Record"
            subtitle="This removes the interment entry from the public locator."
            onClose={() => setDestructiveOpen(false)}
            footer={
              <>
                <Button kind="secondary" onClick={() => setDestructiveOpen(false)}>
                  Cancel
                </Button>
                <Button kind="destructive" onClick={() => setDestructiveOpen(false)}>
                  Delete Record
                </Button>
              </>
            }
          >
            <p className="text-label-m">Mateo Gabriel Bautista · Memory Lawns 3 · L0214-A</p>
          </Modal>
        </SectionCard>

        <SectionCard title="6. Data States & Table" subtitle="Empty, No results, Error with Retry, Loading skeleton, and DataTable">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <DataState
                kind="empty"
                title="No inquiries yet"
                description="New inquiries and hold requests from the customer site will appear here."
              />
            </div>
            <div className="rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <DataState
                kind="no-results"
                title="No lots match these filters"
                actionLabel="Clear filters"
                onAction={() => setStatusFilter('All')}
              />
            </div>
            <div className="rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <DataState
                kind="error"
                title="Unable to load the lot registry right now."
                actionLabel="Retry"
                onAction={() => toast({ type: 'info', title: 'Retrying request…' })}
              />
            </div>
            <div className="rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <DataState kind="loading" rows={3} />
            </div>
          </div>

          <DataTable
            data={SAMPLE_ROWS}
            columns={SAMPLE_COLUMNS}
            searchPlaceholder="Search sample lots…"
            pageSize={4}
            rowHeight="comfortable"
          />
        </SectionCard>

        <SectionCard title="7. Navigation Shells & Package Cards" subtitle="StaffSidebar (role-gated), CustomerTopNav, CustomerAccountHeader, PhoneTopBar, AccountTabs, PackageCard">
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <CustomerTopNav activeKey="home" />
            </div>
            <div className="overflow-x-auto rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <CustomerAccountHeader
                activeKey="account"
                userName="Maria Clara Santos"
                notificationCount={2}
              />
            </div>
            <div className="max-w-[390px] overflow-hidden rounded-[var(--radius-lg)] border" style={{ borderColor: 'var(--color-border-subtle)' }}>
              <PhoneTopBar />
              <div className="p-4 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                Phone account bottom bar preview:
              </div>
              <PhoneAccountTabBar active={accountTab} onSelect={setAccountTab} />
            </div>

            <AccountTabs active={accountTab} onSelect={setAccountTab} />

            <div className="flex flex-wrap gap-2 items-center pt-2">
              <span className="text-label-s" style={{ color: 'var(--color-ink-secondary)' }}>
                StaffSidebar role preview:
              </span>
              {(['Admin', 'Manager', 'Sales Agent', 'Cashier'] as const).map((r) => (
                <Button
                  key={r}
                  size="sm"
                  kind={sidebarRole === r ? 'primary' : 'secondary'}
                  onClick={() => setSidebarRole(r)}
                >
                  {r}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-6 items-start">
              <div className="overflow-hidden rounded-[var(--radius-lg)] h-[460px] flex">
                <StaffSidebar
                  role={sidebarRole}
                  userName="Sample Staff User"
                  activeTo="/staff"
                  onLogout={() => toast({ type: 'info', title: 'Sign out clicked' })}
                />
              </div>
              <MapLegend mode="staff" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-2">
              <PackageCard
                type="Lawn Lot"
                eyebrow="Regular / Premium"
                priceLabel="₱ 85,000"
                dimensionsAndTerms="1.0 × 2.5 m · Cash or 36 months"
                inclusions={['Double-depth interment', 'Perpetual grounds care', 'Flat bronze marker']}
              />
              <PackageCard
                type="Garden Lot"
                eyebrow="Deep Botanical Teal"
                priceLabel="₱ 240,000"
                dimensionsAndTerms="2.5 × 2.5 m · Cash or 48 months"
                inclusions={['4 lawn lot footprint', 'Corner garden accent', 'Flexible terms']}
              />
              <PackageCard
                type="Family Estate"
                eyebrow="Cypress · Special Gold"
                priceLabel="₱ 950,000"
                dimensionsAndTerms="5.0 × 5.0 m · Cash or 60 months"
                inclusions={['Private mausoleum build', 'Roadside frontage', 'Priority concierge']}
              />
              <PackageCard
                type="Columbarium Niche"
                eyebrow="Warm Bronze Sanctuary"
                priceLabel="₱ 55,000"
                dimensionsAndTerms="Indoor sanctuary · Flexible terms"
                inclusions={['Climate-controlled hall', 'Engraved plaque', 'Daily visiting access']}
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Dashboard kit"
          subtitle="DashboardShell · KpiStatCard · ActionQueueCard · StatusPill — switch states to check loading, empty and error"
        >
          <DashboardKitShowcase />
        </SectionCard>
      </div>
    </div>
  )
}
