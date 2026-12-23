import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Building2,
  Clock,
  Hash,
  IdCard,
  KeyRound,
  Landmark,
  MapPin,
  Phone,
  Send,
  Trees,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CustomerHoldItem, InstallmentPlan } from '../../types/schemas'
import { formatDateLong, formatDayMonth, formatPhp } from './accountFormat'
import {
  HOLD_PROGRESS,
  holdCountdown,
  holdWindow,
  installmentStrip,
  OFFICE_ADDRESS,
  OFFICE_DAYS_LABEL,
  OFFICE_HOURS_LABEL,
  OFFICE_PHONE,
  officeStatus,
  planBreakdown,
  untilLabel,
  VISITING_HOURS_LABEL,
  type LocatorMark,
  type Reminder,
  type ReminderKind,
  type StripState,
} from './accountInsights'
import { VISIT_PATH } from './accountNavItems'
import type { SitePlanData } from './accountQueries'
import { SitePlanArt } from './SitePlanMaps'

/* ---------- Card ---------- */

export function AccountCard({
  children,
  className = '',
  label,
  id,
  tone = 'default',
  padded = true,
}: {
  children: ReactNode
  className?: string
  /** Names the card for screen readers when it has no visible heading. */
  label?: string
  id?: string
  tone?: 'default' | 'attention' | 'urgent'
  /** Off for cards whose rows run edge to edge. */
  padded?: boolean
}) {
  const borderColor =
    tone === 'urgent'
      ? 'var(--color-status-error)'
      : tone === 'attention'
        ? 'var(--color-brand-accent)'
        : 'var(--color-border-subtle)'
  return (
    <section
      id={id}
      aria-label={label}
      className={`min-w-0 rounded-[var(--radius-xl)] border ${padded ? 'p-5' : 'overflow-hidden'} ${className}`}
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {children}
    </section>
  )
}

/** A round icon on a soft tint: the visual anchor for tiles and checklist rows. */
export function IconBadge({
  icon: Icon,
  tone = 'brand',
  size = 'md',
}: {
  icon: LucideIcon
  tone?: 'brand' | 'accent' | 'neutral' | 'success'
  size?: 'sm' | 'md'
}) {
  const colors = {
    brand: { bg: 'var(--color-surface-subtle)', fg: 'var(--color-brand-primary)' },
    accent: { bg: 'var(--color-brand-accent-soft)', fg: 'var(--color-brand-accent-ink)' },
    neutral: { bg: 'var(--color-lot-occupied-soft)', fg: 'var(--color-lot-occupied)' },
    success: { bg: 'var(--color-status-success-soft)', fg: 'var(--color-status-success)' },
  }[tone]
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'}`}
      style={{ backgroundColor: colors.bg, color: colors.fg }}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} />
    </span>
  )
}

/* ---------- Progress ring ---------- */

export function RingProgress({
  value,
  label,
  size = 104,
  stroke = 10,
  color = 'var(--color-brand-primary)',
  children,
}: {
  /** 0 to 1 */
  value: number
  /** Read out instead of the ring. */
  label: string
  size?: number
  stroke?: number
  color?: string
  children: ReactNode
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const filled = Math.max(0, Math.min(1, value)) * circumference
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--color-surface-subtle)' }} />
        {filled > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
            style={{ stroke: color }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
        {children}
      </div>
    </div>
  )
}

/* ---------- Installment strip: one block per month ---------- */

const STRIP_FILL: Record<StripState, string> = {
  paid: 'var(--color-brand-primary)',
  next: 'var(--color-brand-accent)',
  overdue: 'var(--color-status-error)',
  upcoming: 'var(--color-surface-subtle)',
}

const STRIP_LABEL: Record<StripState, string> = {
  paid: 'Paid',
  next: 'Next',
  overdue: 'Overdue',
  upcoming: 'Upcoming',
}

function stripSummary(plan: InstallmentPlan): string {
  const segments = installmentStrip(plan)
  const paid = segments.filter((s) => s.state === 'paid').length
  const overdue = segments.filter((s) => s.state === 'overdue').length
  const next = segments.find((s) => s.state === 'next')
  return [
    `${paid} of ${segments.length} installments paid`,
    overdue > 0 ? `${overdue} overdue` : next ? `installment ${next.number} is next` : null,
  ]
    .filter(Boolean)
    .join(', ')
}

export function InstallmentStrip({ plan }: { plan: InstallmentPlan }) {
  const segments = installmentStrip(plan)
  const dueDates = new Map(plan.installments.map((i) => [i.number, i.dueDate]))
  return (
    <div
      role="img"
      aria-label={stripSummary(plan)}
      className="grid gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}
    >
      {segments.map((s) => (
        <span
          key={s.number}
          title={`#${s.number} · ${formatDateLong(dueDates.get(s.number) ?? '')} · ${STRIP_LABEL[s.state]}`}
          className="h-2 rounded-[2px]"
          style={{
            backgroundColor: STRIP_FILL[s.state],
            boxShadow: s.state === 'upcoming' ? 'inset 0 0 0 1px var(--color-border-subtle)' : undefined,
          }}
        />
      ))}
    </div>
  )
}

/** The strip with its one-line summary: "13 of 36 paid · ₱43,444.43 left". */
export function PlanProgress({
  plan,
  totals,
}: {
  plan: InstallmentPlan
  totals: Pick<ComputedPlanTotals, 'paidCount' | 'totalCount' | 'balance'>
}) {
  return (
    <div className="space-y-1.5">
      <InstallmentStrip plan={plan} />
      <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
        {totals.paidCount} of {totals.totalCount} paid · {formatPhp(totals.balance)} left
      </p>
    </div>
  )
}

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const TIMELINE_GRID = 'grid grid-cols-[2.75rem_repeat(12,minmax(0,1fr))] items-center gap-1'

/** The plan as a calendar: one row per year, one block per month, coloured by status. */
export function PlanTimeline({ plan }: { plan: InstallmentPlan }) {
  const stateByNumber = new Map(installmentStrip(plan).map((s) => [s.number, s.state]))
  const years = new Map<number, Map<number, { number: number; dueDate: string; state: StripState }>>()
  for (const i of plan.installments) {
    const [y, m] = i.dueDate.split('-').map(Number)
    if (!y || !m) continue
    const row = years.get(y) ?? new Map()
    row.set(m - 1, { number: i.number, dueDate: i.dueDate, state: stateByNumber.get(i.number) ?? 'upcoming' })
    years.set(y, row)
  }

  return (
    <div className="space-y-1.5">
      <div role="img" aria-label={`Payment calendar: ${stripSummary(plan)}`} className="space-y-1.5">
        <div className={`${TIMELINE_GRID} text-[10px] font-semibold`} style={{ color: 'var(--color-ink-secondary)' }} aria-hidden="true">
          <span />
          {MONTH_INITIALS.map((m, idx) => (
            <span key={idx} className="text-center">
              {m}
            </span>
          ))}
        </div>
        {[...years.entries()].map(([year, months]) => (
          <div key={year} className={TIMELINE_GRID} aria-hidden="true">
            <span className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
              {year}
            </span>
            {MONTH_INITIALS.map((_, month) => {
              const cell = months.get(month)
              return cell ? (
                <span
                  key={month}
                  title={`#${cell.number} · ${formatDateLong(cell.dueDate)} · ${STRIP_LABEL[cell.state]}`}
                  className="h-6 rounded-[5px]"
                  style={{
                    backgroundColor: STRIP_FILL[cell.state],
                    boxShadow: cell.state === 'upcoming' ? 'inset 0 0 0 1px var(--color-border-subtle)' : undefined,
                  }}
                />
              ) : (
                <span key={month} className="h-6 rounded-[5px] border border-dashed" style={{ borderColor: 'var(--color-border-subtle)' }} />
              )
            })}
          </div>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 pl-12 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
        {(['paid', 'next', 'overdue', 'upcoming'] as const)
          .filter((state) => state !== 'overdue' || [...stateByNumber.values()].includes('overdue'))
          .map((state) => (
            <li key={state} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{
                  backgroundColor: STRIP_FILL[state],
                  boxShadow: state === 'upcoming' ? 'inset 0 0 0 1px var(--color-border-subtle)' : undefined,
                }}
                aria-hidden="true"
              />
              {STRIP_LABEL[state]}
            </li>
          ))}
      </ul>
    </div>
  )
}

/* ---------- Plan bar: down payment, installments paid, left to pay ---------- */

const PAID_INSTALLMENTS_FILL = 'color-mix(in srgb, var(--color-brand-primary) 45%, var(--color-surface-card))'

export function PlanBar({ plan, totals }: { plan: InstallmentPlan; totals: ComputedPlanTotals }) {
  const b = planBreakdown(plan, totals)
  const parts = [
    { key: 'down', label: 'Down payment', amount: b.downPayment, share: b.shares.downPayment, fill: 'var(--color-brand-primary)' },
    {
      key: 'paid',
      label: `${b.paidCount} installment${b.paidCount === 1 ? '' : 's'}`,
      amount: b.installmentsPaid,
      share: b.shares.installmentsPaid,
      fill: PAID_INSTALLMENTS_FILL,
    },
    { key: 'left', label: 'Left to pay', amount: b.remaining, share: b.shares.remaining, fill: 'var(--color-surface-subtle)' },
  ]
  const outline = (key: string) => (key === 'left' ? 'inset 0 0 0 1px var(--color-border-subtle)' : undefined)

  return (
    <div className="space-y-2.5">
      <div className="flex h-3.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
        {parts
          .filter((p) => p.share > 0)
          .map((p) => (
            <span
              key={p.key}
              style={{ flexGrow: p.share, flexBasis: 0, backgroundColor: p.fill, boxShadow: outline(p.key) }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-caption">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: p.fill, boxShadow: outline(p.key) }}
              aria-hidden="true"
            />
            <span style={{ color: 'var(--color-ink-secondary)' }}>{p.label}</span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--color-ink-primary)' }}>
              {formatPhp(p.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- Hold tracker: countdown ring, next step, four-step progress ---------- */

const HOLD_STEPS: ReadonlyArray<{ label: string; icon: LucideIcon }> = [
  { label: 'Sent', icon: Send },
  { label: 'Approved', icon: BadgeCheck },
  { label: 'Pay at office', icon: Wallet },
  { label: 'Lot is yours', icon: KeyRound },
]

function stepDate(hold: CustomerHoldItem, idx: number): string | null {
  if (idx === 0) return formatDayMonth(hold.submittedAt)
  if (idx === 2 && hold.expiresAt) return `by ${formatDayMonth(hold.expiresAt)}`
  return null
}

export function HoldSteps({ hold }: { hold: CustomerHoldItem }) {
  const current = HOLD_PROGRESS[hold.status].step
  return (
    <ol className="grid grid-cols-4" aria-label="Hold progress">
      {HOLD_STEPS.map(({ label, icon: Icon }, idx) => {
        const done = idx < current
        const isCurrent = idx === current
        const date = stepDate(hold, idx)
        return (
          <li
            key={label}
            className="relative flex flex-col items-center gap-1.5 text-center"
            aria-current={isCurrent ? 'step' : undefined}
          >
            {idx < HOLD_STEPS.length - 1 && (
              <span
                className="absolute left-1/2 top-4 h-[2px] w-full"
                style={{ backgroundColor: done ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)' }}
                aria-hidden="true"
              />
            )}
            <span
              className="relative flex h-8 w-8 items-center justify-center rounded-full border"
              style={{
                backgroundColor: done
                  ? 'var(--color-brand-primary)'
                  : isCurrent
                    ? 'var(--color-brand-accent)'
                    : 'var(--color-surface-card)',
                borderColor: done
                  ? 'var(--color-brand-primary)'
                  : isCurrent
                    ? 'var(--color-brand-accent)'
                    : 'var(--color-border-subtle)',
                color: done || isCurrent ? 'var(--color-ink-inverse)' : 'var(--color-ink-secondary)',
                boxShadow: isCurrent ? '0 0 0 4px var(--color-brand-accent-soft)' : undefined,
              }}
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </span>
            <span
              className="text-caption"
              style={{
                color: isCurrent ? 'var(--color-ink-primary)' : 'var(--color-ink-secondary)',
                fontWeight: isCurrent ? 600 : 400,
              }}
            >
              {label}
              {date && <span className="block font-normal">{date}</span>}
              <span className="sr-only">{done ? ', done' : isCurrent ? ', current step' : ''}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function HoldTrackerCard({
  hold,
  now,
  actions,
  showPrice = false,
  className = '',
}: {
  hold: CustomerHoldItem
  now: Date
  actions?: ReactNode
  showPrice?: boolean
  className?: string
}) {
  const countdown = hold.expiresAt ? holdCountdown(hold.expiresAt, now) : null
  const holdSpan = hold.expiresAt ? holdWindow(hold.submittedAt, hold.expiresAt, now) : null
  const urgent = countdown?.urgent ?? false
  const approved = hold.status === 'Approved - Awaiting Payment'
  const title = approved
    ? `Pay ${formatPhp(hold.downPayment)} at the park office${hold.expiresAt ? ` by ${formatDayMonth(hold.expiresAt)}` : ''}`
    : 'Waiting for the sales team to approve your hold'

  return (
    <AccountCard tone={urgent ? 'urgent' : 'attention'} className={`flex flex-col justify-between gap-5 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {countdown && holdSpan && (
          <RingProgress
            value={holdSpan.daysLeft / holdSpan.totalDays}
            size={88}
            stroke={8}
            color={urgent ? 'var(--color-status-error)' : 'var(--color-brand-accent)'}
            label={`${countdown.label} of a ${holdSpan.totalDays}-day hold`}
          >
            {countdown.daysLeft > 0 ? (
              <>
                <span className="text-display-m tabular-nums leading-none" style={{ color: 'var(--color-ink-primary)' }}>
                  {countdown.daysLeft}
                </span>
                <span className="mt-1 text-[11px] leading-none" style={{ color: 'var(--color-ink-secondary)' }}>
                  {countdown.daysLeft === 1 ? 'day left' : 'days left'}
                </span>
              </>
            ) : (
              <span className="text-label-s font-semibold" style={{ color: 'var(--color-status-error)' }}>
                {countdown.daysLeft === 0 ? 'Today' : 'Ended'}
              </span>
            )}
          </RingProgress>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p
            className="text-overline"
            style={{ color: urgent ? 'var(--color-status-error)' : 'var(--color-brand-accent-ink)' }}
          >
            {approved ? 'Next step' : 'Hold request'}
          </p>
          <h2 className="text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
            {title}
          </h2>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            Hold on <span className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>{hold.lotCode}</span>
            {' · '}
            {hold.sectionName}
            {showPrice ? ` · ${formatPhp(hold.price)} lot` : ''}
            {approved ? ' · bring a valid ID' : ''}
          </p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <HoldSteps hold={hold} />
    </AccountCard>
  )
}

const HOLD_STEP_DETAILS = [
  'Pick an available lot on the park map and request a 7-day hold.',
  'The sales team checks the lot and approves the hold.',
  'Pay the down payment at the park office within the 7 days.',
  'The lot is added to your account.',
]

/** The four hold steps, explained, for when there is no hold to track. */
export function HowHoldsWorkCard({ className = '' }: { className?: string }) {
  return (
    <AccountCard className={`space-y-4 ${className}`}>
      <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
        How a 7-day hold works
      </h2>
      <ol className="space-y-3">
        {HOLD_STEPS.map(({ label, icon }, idx) => (
          <li key={label} className="flex items-start gap-3">
            <IconBadge icon={icon} tone={idx === HOLD_STEPS.length - 1 ? 'accent' : 'brand'} />
            <div className="min-w-0">
              <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                {idx + 1}. {label}
              </p>
              <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                {HOLD_STEP_DETAILS[idx]}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </AccountCard>
  )
}

/** What to bring when paying for an approved hold, plus whether the office is open now. */
export function BringToOfficeCard({ hold, now }: { hold: CustomerHoldItem; now: Date }) {
  const status = officeStatus(now)
  const items: ReadonlyArray<{ icon: LucideIcon; title: string; detail?: string }> = [
    { icon: IdCard, title: 'A valid ID' },
    { icon: Banknote, title: `${formatPhp(hold.downPayment)} down payment`, detail: 'Cash or check' },
    { icon: Hash, title: `Lot code ${hold.lotCode}`, detail: hold.sectionName },
  ]
  return (
    <AccountCard className="space-y-4">
      <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
        Bring to the office
      </h2>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.title} className="flex items-center gap-3">
            <IconBadge icon={item.icon} tone="accent" />
            <div className="min-w-0">
              <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                {item.title}
              </p>
              {item.detail && (
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {item.detail}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-3 text-body-s"
        style={{ borderColor: 'var(--color-border-subtle)', color: 'var(--color-ink-secondary)' }}
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: status.isOpen ? 'var(--color-status-success)' : 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />
        <span style={{ color: 'var(--color-ink-primary)' }}>{status.label}</span>
        <Link
          to={VISIT_PATH}
          className="ml-auto inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          Directions
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </AccountCard>
  )
}

/* ---------- Dates to remember ---------- */

const REMINDER_TONE: Record<ReminderKind, { bg: string; fg: string }> = {
  hold: { bg: 'var(--color-brand-accent-soft)', fg: 'var(--color-brand-accent-ink)' },
  installment: { bg: 'var(--color-surface-subtle)', fg: 'var(--color-brand-primary)' },
  anniversary: { bg: 'var(--color-lot-occupied-soft)', fg: 'var(--color-lot-occupied)' },
  'plan-end': { bg: 'var(--color-status-info-soft)', fg: 'var(--color-status-info)' },
}

export function DatesCard({ reminders, now, className = '' }: { reminders: Reminder[]; now: Date; className?: string }) {
  return (
    <AccountCard className={`space-y-4 ${className}`}>
      <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
        Dates to remember
      </h2>
      {reminders.length === 0 ? (
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          Nothing coming up.
        </p>
      ) : (
        <ol className="space-y-3">
          {reminders.map((r) => {
            const tone = REMINDER_TONE[r.kind]
            const date = new Date(`${r.date}T00:00:00`)
            return (
              <li key={`${r.kind}-${r.date}-${r.title}`} className="flex items-center gap-3">
                <span
                  className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)]"
                  style={{ backgroundColor: tone.bg, color: tone.fg }}
                  aria-hidden="true"
                >
                  <span className="text-[10px] font-semibold uppercase leading-none tracking-wide">
                    {date.toLocaleDateString('en-PH', { month: 'short' })}
                  </span>
                  <span className="text-display-s leading-tight tabular-nums">{date.getDate()}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                    {r.title}
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    <span className="sr-only">{formatDateLong(r.date)} · </span>
                    {r.detail}
                  </p>
                </div>
                <span className="shrink-0 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {untilLabel(r.date, now)}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </AccountCard>
  )
}

/* ---------- Office: four tiles ---------- */

export function OfficeTiles({ now }: { now: Date }) {
  const status = officeStatus(now)
  // Phones: 2 × 2 with the icon above the text. Wider: icon beside the text, 4 across on wide screens.
  const tileClass =
    'flex min-w-0 flex-col items-start gap-2.5 rounded-[var(--radius-xl)] border p-4 transition-colors sm:flex-row sm:items-center sm:gap-3'
  const tileStyle = { backgroundColor: 'var(--color-surface-card)', borderColor: 'var(--color-border-subtle)' }
  const text = (title: string, detail: ReactNode) => (
    <span className="min-w-0">
      <span className="block text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
        {title}
      </span>
      <span className="block text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
        {detail}
      </span>
    </span>
  )
  return (
    <section aria-label="Park office" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <div className={tileClass} style={tileStyle}>
        <IconBadge icon={Clock} tone={status.isOpen ? 'success' : 'neutral'} />
        {text(status.label, OFFICE_HOURS_LABEL)}
      </div>
      <div className={tileClass} style={tileStyle}>
        <IconBadge icon={Trees} />
        {text('Visiting hours', VISITING_HOURS_LABEL)}
      </div>
      <a href={OFFICE_PHONE.href} className={`${tileClass} hover:bg-[var(--color-surface-hover)]`} style={tileStyle}>
        <IconBadge icon={Phone} />
        {text(OFFICE_PHONE.label, 'Call the office')}
      </a>
      <Link to={VISIT_PATH} className={`${tileClass} hover:bg-[var(--color-surface-hover)]`} style={tileStyle}>
        <IconBadge icon={MapPin} />
        {text(OFFICE_ADDRESS, (
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
            Directions <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        ))}
      </Link>
    </section>
  )
}

/** How to pay installments and holds, for the Payments page. */
export function HowToPayCard({ now, className = '' }: { now: Date; className?: string }) {
  const status = officeStatus(now)
  return (
    <AccountCard id="how-to-pay" className={`space-y-4 ${className}`}>
      <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
        How to pay
      </h2>
      <div className="flex items-start gap-3">
        <IconBadge icon={Building2} />
        <div className="min-w-0">
          <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
            At the park office
          </p>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            Cash or check · {OFFICE_HOURS_LABEL} · official receipt on the spot
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <IconBadge icon={Landmark} />
        <div className="min-w-0">
          <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
            Bank transfer
          </p>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            To the account on your Contract to Sell; email the slip and lot code to care@memorialhomezion.ph
          </p>
        </div>
      </div>
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-3 text-body-s"
        style={{ borderColor: 'var(--color-border-subtle)', color: 'var(--color-ink-secondary)' }}
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: status.isOpen ? 'var(--color-status-success)' : 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />
        <span style={{ color: 'var(--color-ink-primary)' }}>{status.label}</span>
        <span>· {OFFICE_DAYS_LABEL}</span>
        <a href={OFFICE_PHONE.href} className="ml-auto inline-flex items-center gap-1.5 hover:underline">
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          {OFFICE_PHONE.label}
        </a>
      </div>
    </AccountCard>
  )
}

/* ---------- Welcome band ---------- */

const HERO_ART_FADE = 'linear-gradient(to right, transparent, black 45%)'

export function AccountHero({
  title,
  subtitle,
  sitePlan,
  ownedMarks,
}: {
  title: string
  subtitle: string
  sitePlan: SitePlanData | undefined
  ownedMarks: LocatorMark[]
}) {
  return (
    <section
      className="relative overflow-hidden rounded-[var(--radius-xl)] px-6 py-7 sm:px-8"
      style={{ backgroundColor: 'var(--color-brand-primary)', color: 'var(--color-ink-inverse)' }}
    >
      <div className="relative z-[1] space-y-1.5 sm:max-w-[60%]">
        <p className="text-overline" style={{ color: 'var(--color-brand-accent)' }}>
          Your account
        </p>
        <h1 className="text-display-l">{title}</h1>
        <p className="text-body-s" style={{ color: 'var(--color-sidebar-ink-muted)' }}>
          {subtitle}
        </p>
      </div>
      <div
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] sm:block"
        style={{ maskImage: HERO_ART_FADE, WebkitMaskImage: HERO_ART_FADE }}
        aria-hidden="true"
      >
        <SitePlanArt sitePlan={sitePlan} ownedMarks={ownedMarks} className="h-full w-full" />
      </div>
    </section>
  )
}
