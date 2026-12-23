import { ArrowRight, Check, Clock, Phone, Trees } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { StatusPill } from '../../components/ui/StatusPill'
import type { SitePoint } from '../../data/parkNetwork'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CustomerHoldItem, InstallmentPlan } from '../../types/schemas'
import { formatDateLong, formatDayMonth, formatPhp } from './accountFormat'
import {
  buildParkLocator,
  HOLD_PROGRESS,
  holdCountdown,
  installmentStrip,
  OFFICE_DAYS_LABEL,
  OFFICE_PHONE,
  officeStatus,
  planBreakdown,
  VISITING_HOURS_LABEL,
  type LocatorMark,
  type LocatorPin,
  type StripState,
} from './accountInsights'
import { VISIT_PATH } from './accountNavItems'
import type { SitePlanData } from './accountQueries'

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

export function InstallmentStrip({ plan }: { plan: InstallmentPlan }) {
  const segments = installmentStrip(plan)
  const paid = segments.filter((s) => s.state === 'paid').length
  const overdue = segments.filter((s) => s.state === 'overdue').length
  const next = segments.find((s) => s.state === 'next')
  const summary = [
    `${paid} of ${segments.length} installments paid`,
    overdue > 0 ? `${overdue} overdue` : next ? `installment ${next.number} is next` : null,
  ]
    .filter(Boolean)
    .join(', ')
  const dueDates = new Map(plan.installments.map((i) => [i.number, i.dueDate]))

  return (
    <div
      role="img"
      aria-label={summary}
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
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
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

/* ---------- Hold tracker: countdown, next step, four-step progress ---------- */

const HOLD_STEPS = ['Sent', 'Approved', 'Pay at office', 'Lot is yours'] as const

function stepDate(hold: CustomerHoldItem, idx: number): string | null {
  if (idx === 0) return formatDayMonth(hold.submittedAt)
  if (idx === 2 && hold.expiresAt) return `by ${formatDayMonth(hold.expiresAt)}`
  return null
}

export function HoldSteps({ hold }: { hold: CustomerHoldItem }) {
  const current = HOLD_PROGRESS[hold.status].step
  return (
    <ol className="grid grid-cols-4" aria-label="Hold progress">
      {HOLD_STEPS.map((label, idx) => {
        const done = idx < current
        const isCurrent = idx === current
        const date = stepDate(hold, idx)
        return (
          <li
            key={label}
            className="relative flex flex-col items-center gap-1 text-center"
            aria-current={isCurrent ? 'step' : undefined}
          >
            {idx < HOLD_STEPS.length - 1 && (
              <span
                className="absolute left-1/2 top-[10px] h-px w-full"
                style={{ backgroundColor: done ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)' }}
                aria-hidden="true"
              />
            )}
            <span
              className="relative flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold"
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
              }}
              aria-hidden="true"
            >
              {done ? <Check className="h-3 w-3" /> : idx + 1}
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
}: {
  hold: CustomerHoldItem
  now: Date
  actions?: ReactNode
  showPrice?: boolean
}) {
  const countdown = hold.expiresAt ? holdCountdown(hold.expiresAt, now) : null
  const approved = hold.status === 'Approved - Awaiting Payment'
  const title = approved
    ? `Pay ${formatPhp(hold.downPayment)} at the park office${hold.expiresAt ? ` by ${formatDayMonth(hold.expiresAt)}` : ''}`
    : 'Waiting for the sales team to approve your hold'

  return (
    <AccountCard tone={countdown?.urgent ? 'urgent' : 'attention'} className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {countdown && (
          <StatusPill tone={countdown.urgent ? 'danger' : 'warning'} icon={Clock} size="md">
            {countdown.label}
          </StatusPill>
        )}
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </h2>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{actions}</div>}
      </div>
      <HoldSteps hold={hold} />
      <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
        Hold on <span className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>{hold.lotCode}</span>
        {' · '}
        {hold.sectionName}
        {showPrice ? ` · ${formatPhp(hold.price)} lot` : ''}
        {approved ? ' · bring a valid ID' : ''}
      </p>
    </AccountCard>
  )
}

/* ---------- Site-plan locator: where your lots are ---------- */

const SECTION_FILL = 'color-mix(in srgb, var(--color-brand-primary) 14%, var(--color-surface-card))'
const SECTION_HIGHLIGHT = 'color-mix(in srgb, var(--color-brand-primary) 48%, var(--color-surface-card))'

function toPath(points: SitePoint[]): string {
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
}

/** In the whole-park view, your lots in one section share a pin that shows how many there are. */
function clusterOwned(pins: LocatorPin[]): Array<LocatorPin & { count: number }> {
  const owned = new Map<string, LocatorPin[]>()
  const rest: Array<LocatorPin & { count: number }> = []
  for (const pin of pins) {
    if (pin.kind !== 'owned') {
      rest.push({ ...pin, count: 1 })
      continue
    }
    owned.set(pin.sectionId, [...(owned.get(pin.sectionId) ?? []), pin])
  }
  const merged = [...owned.values()].map((group) => ({
    ...group[0],
    x: group.reduce((sum, p) => sum + p.x, 0) / group.length,
    y: group.reduce((sum, p) => sum + p.y, 0) / group.length,
    count: group.length,
  }))
  return [...rest, ...merged]
}

export function ParkLocatorMap({
  sitePlan,
  marks,
  focus,
  label,
  className = '',
}: {
  /** Undefined while sections and lots load. */
  sitePlan: SitePlanData | undefined
  marks: LocatorMark[]
  focus: 'park' | 'section'
  label: string
  className?: string
}) {
  if (!sitePlan) {
    return (
      <div
        className={`animate-pulse rounded-[var(--radius-md)] ${className}`}
        style={{ backgroundColor: 'var(--color-surface-subtle)' }}
        aria-hidden="true"
      />
    )
  }

  const view = buildParkLocator(sitePlan.sections, marks, focus)
  const [vx, vy, vw, vh] = view.viewBox
  // Sizes in plan units, scaled to the zoom so pins read at about the same size in both views.
  const span = Math.max(vw, vh)
  const r = span * (focus === 'park' ? 0.038 : 0.05)
  const stroke = span * 0.004
  const pins = focus === 'park' ? clusterOwned(view.pins) : view.pins.map((p) => ({ ...p, count: 1 }))

  return (
    <svg
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      role="img"
      aria-label={label}
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <path d={toPath(view.ground)} style={{ fill: 'var(--color-surface-subtle)' }} />
      {view.sections.map((s) => (
        <path
          key={s.id}
          d={toPath(s.points)}
          style={{
            fill: s.highlighted ? SECTION_HIGHLIGHT : SECTION_FILL,
            stroke: s.highlighted ? 'var(--color-brand-primary)' : 'none',
            strokeWidth: stroke,
          }}
        />
      ))}
      {pins.map((pin) =>
        pin.kind === 'hold' ? (
          <circle
            key={pin.lotId}
            cx={pin.x}
            cy={pin.y}
            r={r * 0.85}
            style={{
              fill: 'var(--color-surface-card)',
              stroke: 'var(--color-brand-accent)',
              strokeWidth: stroke * 2.2,
              strokeDasharray: `${stroke * 3} ${stroke * 2}`,
            }}
          />
        ) : pin.kind === 'context' ? (
          <circle key={pin.lotId} cx={pin.x} cy={pin.y} r={r * 0.45} style={{ fill: 'var(--color-ink-secondary)' }} />
        ) : (
          <g key={pin.lotId}>
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pin.count > 1 ? r * 1.1 : r * 0.9}
              style={{ fill: 'var(--color-brand-accent)', stroke: 'var(--color-surface-card)', strokeWidth: stroke * 2 }}
            />
            {pin.count > 1 && (
              <text
                x={pin.x}
                y={pin.y}
                textAnchor="middle"
                dominantBaseline="central"
                style={{ fill: 'var(--color-ink-inverse)', fontSize: r * 1.2, fontWeight: 600 }}
              >
                {pin.count}
              </text>
            )}
          </g>
        ),
      )}
    </svg>
  )
}

export function LocatorLegend({ showHold }: { showHold: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }} aria-hidden="true" />
        Your lots
      </li>
      {showHold && (
        <li className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full border-[1.5px] border-dashed"
            style={{ borderColor: 'var(--color-brand-accent)' }}
            aria-hidden="true"
          />
          On hold
        </li>
      )}
    </ul>
  )
}

/* ---------- Office line ---------- */

export function OfficeStrip({ now }: { now: Date }) {
  const status = officeStatus(now)
  return (
    <section
      aria-label="Park office"
      className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[var(--radius-xl)] border px-5 py-3.5 text-body-s"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        color: 'var(--color-ink-secondary)',
      }}
    >
      <span className="flex items-center gap-2">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: status.isOpen ? 'var(--color-status-success)' : 'var(--color-ink-secondary)' }}
          aria-hidden="true"
        />
        <span style={{ color: 'var(--color-ink-primary)' }}>{status.label}</span>
        <span>· {OFFICE_DAYS_LABEL}</span>
      </span>
      <span className="flex items-center gap-2">
        <Trees className="h-4 w-4 shrink-0" aria-hidden="true" />
        {VISITING_HOURS_LABEL}
      </span>
      <a href={OFFICE_PHONE.href} className="flex items-center gap-2 hover:underline">
        <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
        {OFFICE_PHONE.label}
      </a>
      <Link
        to={VISIT_PATH}
        className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline sm:ml-auto"
        style={{ color: 'var(--color-brand-primary)' }}
      >
        Directions
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </section>
  )
}
