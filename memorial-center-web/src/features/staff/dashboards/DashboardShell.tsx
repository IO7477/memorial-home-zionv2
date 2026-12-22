/**
 * Shared layout and widgets for the four staff dashboards (Admin, Manager, Sales Agent,
 * Cashier). Same card surface, tokens and type as the rest of the staff portal — this file
 * only fixes the structure:
 *
 *   Header  greeting · 1-line subtitle · search · secondary + primary CTA
 *   Zone A  4 KPI cards                       grid-cols-1 sm:grid-cols-2 xl:grid-cols-4
 *   Zone B  main worklist / chart             lg:col-span-8   ┐ grid-cols-1 lg:grid-cols-12
 *   Zone C  secondary rail                    lg:col-span-4   ┘
 *
 * Every card takes a `state` ('loading' | 'error' | 'empty' | 'ready') and renders the
 * matching inline body, so one failed query never blanks the page.
 */
import { AlertCircle, ArrowRight, Inbox, RotateCw, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { statusToneText } from '../../../components/ui/statusPillTones'
import { Tab, TabList } from '../../../components/ui/Tab'
import { DashboardHeader, type AttentionItem } from './DashboardPrimitives'

export type CardState = 'loading' | 'error' | 'empty' | 'ready'

const CARD_SURFACE = {
  backgroundColor: 'var(--color-surface-card)',
  borderColor: 'var(--color-border-subtle)',
  boxShadow: 'var(--shadow-card)',
} as const

/* ───────────────────────────── Shell ───────────────────────────── */

export interface DashboardShellProps {
  greeting: string
  /** One line, e.g. "Tuesday, 22 Dec · 2 holds awaiting payment". */
  subtitle: string
  search?: { value: string; onChange: (value: string) => void; placeholder?: string }
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  headerBadge?: ReactNode
  bell?: { items: AttentionItem[]; onMarkAllRead?: () => void }
  /** Page-level notice under the header, e.g. a partial-load warning. */
  banner?: ReactNode
  /** Zone A: up to four KpiStatCards. */
  kpis: ReactNode
  /** Zone B: the role's main worklist or chart. */
  main: ReactNode
  /** Zone C: secondary rail. Omit and Zone B spans the full width. */
  rail?: ReactNode
}

export function DashboardShell({
  greeting,
  subtitle,
  search,
  primaryAction,
  secondaryAction,
  headerBadge,
  bell,
  banner,
  kpis,
  main,
  rail,
}: DashboardShellProps) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <DashboardHeader
        greeting={greeting}
        subtitle={subtitle}
        searchValue={search?.value}
        onSearchChange={search?.onChange}
        searchPlaceholder={search?.placeholder}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        headerBadge={headerBadge}
        showBell={Boolean(bell)}
        attentionItems={bell?.items}
        onMarkAllRead={bell?.onMarkAllRead}
      />

      {banner}

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={`min-w-0 space-y-5 ${rail ? 'lg:col-span-8' : 'lg:col-span-12'}`}>{main}</div>
        {rail && <aside className="min-w-0 space-y-5 lg:col-span-4">{rail}</aside>}
      </div>
    </div>
  )
}

/* ─────────────────────────── KPI card ─────────────────────────── */

export type KpiTone = 'default' | 'warning' | 'danger'

export interface KpiStatCardProps {
  label: string
  /** The figure; rendered with tabular numerals. */
  value: ReactNode
  /** One concise sub-label or delta. */
  sub?: ReactNode
  tone?: KpiTone
  icon?: LucideIcon
  state?: Exclude<CardState, 'empty'>
  onRetry?: () => void
}

const KPI_TONE = {
  default: {
    border: 'var(--color-border-subtle)',
    iconBg: 'var(--color-surface-subtle)',
    iconFg: 'var(--color-brand-primary)',
    sub: 'var(--color-ink-secondary)',
  },
  warning: {
    border: 'color-mix(in srgb, var(--color-status-warning) 35%, var(--color-border-subtle))',
    iconBg: 'var(--color-status-warning-soft)',
    iconFg: 'var(--color-status-warning)',
    sub: statusToneText('warning'),
  },
  danger: {
    border: 'color-mix(in srgb, var(--color-status-error) 35%, var(--color-border-subtle))',
    iconBg: 'var(--color-status-error-soft)',
    iconFg: 'var(--color-status-error)',
    sub: statusToneText('danger'),
  },
} as const

/** Label, one figure, one sub-label. No sparklines. */
export function KpiStatCard({ label, value, sub, tone = 'default', icon: Icon, state = 'ready', onRetry }: KpiStatCardProps) {
  const t = KPI_TONE[tone]
  return (
    <div
      className="flex min-h-[104px] min-w-0 flex-col justify-between gap-2 rounded-[var(--radius-xl)] border p-3.5 sm:min-h-[112px] sm:gap-3 sm:p-5"
      style={{ ...CARD_SURFACE, borderColor: t.border }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {label}
        </p>
        {Icon && (
          <span
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] sm:flex"
            style={{ backgroundColor: t.iconBg, color: t.iconFg }}
            aria-hidden="true"
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>

      {state === 'loading' ? (
        <div className="space-y-2" role="status" aria-label={`Loading ${label}`}>
          <div className="h-8 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
          <div className="h-3 w-20 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
        </div>
      ) : state === 'error' ? (
        <div className="space-y-1">
          <p
            className="text-[28px] leading-8 font-medium"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink-secondary)' }}
          >
            —
          </p>
          <p className="flex flex-wrap items-center gap-x-2 text-caption" style={{ color: statusToneText('danger') }}>
            Couldn’t load
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="font-semibold underline-offset-2 hover:underline cursor-pointer"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                Retry
              </button>
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <div
            className="text-[22px] leading-7 font-medium tabular-nums sm:text-[28px] sm:leading-8"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink-primary)' }}
          >
            {value}
          </div>
          {sub && (
            <p className="text-caption font-medium tabular-nums" style={{ color: t.sub }}>
              {sub}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/* ────────────────────── Card + state bodies ───────────────────── */

export function ViewAllLink({ to, children = 'View all' }: { to: string; children?: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-label-s font-semibold hover:underline pointer-coarse:min-h-11"
      style={{ color: 'var(--color-brand-primary)' }}
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  )
}

export function CardSkeletonRows({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <div className="space-y-3 py-1" role="status" aria-label={`Loading ${label}`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-9 flex-1 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
          <div className="h-9 w-20 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        </div>
      ))}
    </div>
  )
}

export function CardEmptyState({
  title,
  description,
  icon: Icon = Inbox,
}: {
  title: string
  description?: string
  icon?: LucideIcon
}) {
  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-md)] px-1 py-3">
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-brand-primary)' }}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </p>
        {description && (
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

export function CardErrorState({ what, onRetry }: { what: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3 py-2.5"
      style={{
        backgroundColor: 'var(--color-status-error-soft)',
        borderColor: 'color-mix(in srgb, var(--color-status-error) 25%, transparent)',
      }}
    >
      <p className="flex items-center gap-2 text-body-s" style={{ color: statusToneText('danger') }}>
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Couldn’t load {what}.
      </p>
      {onRetry && (
        <Button
          size="sm"
          kind="secondary"
          leftIcon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={onRetry}
          className="min-h-[44px] lg:min-h-0"
        >
          Try again
        </Button>
      )}
    </div>
  )
}

export interface DashboardCardProps {
  title: string
  description?: ReactNode
  /** Right side of the header: a link, a toggle, a badge. */
  headerRight?: ReactNode
  /** Sits under the header, above the body (e.g. filter tabs). */
  toolbar?: ReactNode
  footer?: ReactNode
  state?: CardState
  onRetry?: () => void
  empty?: { title: string; description?: string; icon?: LucideIcon }
  skeletonRows?: number
  children?: ReactNode
  className?: string
}

/** The standard dashboard card: header, optional toolbar, a body that follows `state`, footer. */
export function DashboardCard({
  title,
  description,
  headerRight,
  toolbar,
  footer,
  state = 'ready',
  onRetry,
  empty,
  skeletonRows = 4,
  children,
  className = '',
}: DashboardCardProps) {
  return (
    <section
      className={`flex min-w-0 flex-col gap-4 rounded-[var(--radius-xl)] border p-4 sm:p-6 ${className}`}
      style={CARD_SURFACE}
      aria-busy={state === 'loading' || undefined}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
            {title}
          </h2>
          {description && (
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              {description}
            </p>
          )}
        </div>
        {headerRight && <div className="flex shrink-0 flex-wrap items-center gap-2">{headerRight}</div>}
      </header>

      {toolbar}

      <div className="min-w-0">
        {state === 'loading' ? (
          <CardSkeletonRows rows={skeletonRows} label={title} />
        ) : state === 'error' ? (
          <CardErrorState what={title.toLowerCase()} onRetry={onRetry} />
        ) : state === 'empty' ? (
          <CardEmptyState title={empty?.title ?? 'Nothing here yet'} description={empty?.description} icon={empty?.icon} />
        ) : (
          children
        )}
      </div>

      {footer && state === 'ready' && (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">{footer}</footer>
      )}
    </section>
  )
}

/* ─────────────────────── Action queue card ────────────────────── */

export interface QueueTab {
  id: string
  label: string
  count?: number
}

export interface ActionQueueCardProps extends Omit<DashboardCardProps, 'toolbar' | 'headerRight'> {
  /** Shown as a badge next to the title. */
  count?: number
  tabs?: QueueTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
  viewAll?: { to: string; label?: string }
  /** Extra header items, placed before View all. */
  headerExtra?: ReactNode
}

/** A worklist: title + count badge, optional filter tabs, dense rows, View all. */
export function ActionQueueCard({
  title,
  count,
  tabs,
  activeTab,
  onTabChange,
  viewAll,
  headerExtra,
  children,
  ...card
}: ActionQueueCardProps) {
  return (
    <DashboardCard
      {...card}
      title={title}
      headerRight={
        <>
          {typeof count === 'number' && (card.state ?? 'ready') === 'ready' && (
            <span
              className="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-label-s font-semibold tabular-nums"
              style={{ backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-brand-primary)' }}
              aria-label={`${count} items`}
            >
              {count}
            </span>
          )}
          {headerExtra}
          {viewAll && <ViewAllLink to={viewAll.to}>{viewAll.label ?? 'View all'}</ViewAllLink>}
        </>
      }
      toolbar={
        tabs && tabs.length > 0 && (card.state ?? 'ready') !== 'loading' && card.state !== 'error' ? (
          <TabList label={`${title} filters`} className="-mt-1 gap-5 overflow-x-auto">
            {tabs.map((tab) => (
              <Tab key={tab.id} active={tab.id === activeTab} onClick={() => onTabChange?.(tab.id)}>
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span className="tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
                    ({tab.count})
                  </span>
                )}
              </Tab>
            ))}
          </TabList>
        ) : undefined
      }
    >
      {children}
    </DashboardCard>
  )
}

export function ActionQueueList({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ul className="divide-y" aria-label={label}>
      {children}
    </ul>
  )
}

export interface ActionQueueRowProps {
  /** Full name — never truncated; the row wraps instead. */
  title: ReactNode
  subtitle?: ReactNode
  /** Lot code, status pill, amount… laid out in a wrapping cluster. */
  meta?: ReactNode
  /** Right-aligned buttons; 44px tall below desktop for touch. */
  actions?: ReactNode
}

export function ActionQueueRow({ title, subtitle, meta, actions }: ActionQueueRowProps) {
  // Three fixed columns from md up — who · details · action — so the action never drops
  // onto its own line. Below md the details move to a second row under the name.
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[minmax(9rem,1fr)_minmax(0,auto)_auto]">
      <div className="min-w-0">
        <p className="text-label-m break-words" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </p>
        {subtitle && (
          <p className="text-caption tabular-nums" style={{ color: 'var(--color-ink-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {meta && (
        <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-2 tabular-nums md:col-span-1 md:row-start-auto md:justify-end">
          {meta}
        </div>
      )}
      {actions && (
        <div
          className="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-2 md:col-start-3 [&_button]:min-h-[44px] lg:[&_button]:min-h-0"
        >
          {actions}
        </div>
      )}
    </li>
  )
}

/** Lot code chip used across queues (mono, tabular). */
export function LotCodeChip({ code }: { code: string }) {
  return (
    <span
      className="inline-flex min-w-fit whitespace-nowrap rounded-[var(--radius-sm)] px-2 py-0.5 text-mono-s font-semibold tabular-nums"
      style={{ backgroundColor: 'var(--color-surface-subtle)', color: 'var(--color-brand-primary)' }}
    >
      {code}
    </span>
  )
}
