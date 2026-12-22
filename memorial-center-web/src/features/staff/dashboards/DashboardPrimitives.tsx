import { animate } from 'animejs'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../../components/ui/Button'
import { SearchField } from '../../../components/ui/SearchField'
import { prefersReducedMotion } from '../../../utils/motion'

export function AnimatedNumber({
  value,
  format,
}: {
  value: number
  format?: (val: number) => string
}) {
  const reducedMotion = prefersReducedMotion()
  const [displayValue, setDisplayValue] = useState(value)
  const currentRef = useRef(value)

  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = value
      return
    }

    const counter = { val: currentRef.current }
    const anim = animate(counter, {
      val: value,
      duration: 380,
      ease: 'outCubic',
      onUpdate: () => {
        const rounded = Math.round(counter.val)
        currentRef.current = rounded
        setDisplayValue(rounded)
      },
    })

    return () => {
      anim.revert()
    }
  }, [value, reducedMotion])

  const shown = reducedMotion ? value : displayValue
  return <>{format ? format(shown) : shown.toLocaleString('en-PH')}</>
}

export interface AttentionItem {
  id: string
  title: string
  subtitle: string
  tone: 'error' | 'warning' | 'info'
  icon: LucideIcon
  actionLabel: string
  onAction: () => void
  actionBusy?: boolean
}

export function DashboardHeader({
  greeting,
  subtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search people, lots, receipts…',
  primaryAction,
  secondaryAction,
  headerBadge,
  attentionItems,
  showBell = false,
  onMarkAllRead,
}: {
  greeting: string
  subtitle: string
  /** Omit both to hide the search field. */
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  /** Small status next to the greeting, e.g. an "All clear" pill. */
  headerBadge?: ReactNode
  attentionItems?: AttentionItem[]
  showBell?: boolean
  onMarkAllRead?: () => void
}) {
  const [bellOpen, setBellOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!bellOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setBellOpen(false)
    }
    function onClick(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setBellOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [bellOpen])

  const unreadCount = attentionItems?.length ?? 0

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1
            className="text-display-l leading-tight"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            {greeting}
          </h1>
          {headerBadge}
        </div>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {subtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {onSearchChange && (
          <SearchField
            value={searchValue ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            onClear={() => onSearchChange('')}
            placeholder={searchPlaceholder}
            className="w-full sm:w-[240px]"
          />
        )}

        {showBell && (
          <div ref={popoverRef} className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={bellOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--color-status-error)',
                    color: 'var(--color-ink-inverse)',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div
                role="dialog"
                aria-label="Needs attention notifications"
                className="absolute right-0 top-12 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-[var(--radius-xl)] border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                  boxShadow: 'var(--shadow-popover)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                    Needs attention
                  </span>
                  {onMarkAllRead && unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onMarkAllRead()
                        setBellOpen(false)
                      }}
                      className="text-caption font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--color-brand-primary)' }}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {unreadCount === 0 ? (
                  <p className="py-4 text-center text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                    All caught up. No pending alerts right now.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {attentionItems?.map((item) => {
                      const Icon = item.icon
                      const iconColor =
                        item.tone === 'error'
                          ? 'var(--color-status-error)'
                          : item.tone === 'warning'
                            ? 'var(--color-status-warning)'
                            : 'var(--color-brand-primary)'
                      const iconBg =
                        item.tone === 'error'
                          ? 'var(--color-status-error-soft)'
                          : item.tone === 'warning'
                            ? 'var(--color-status-warning-soft)'
                            : 'var(--color-surface-subtle)'
                      return (
                        <li
                          key={item.id}
                          className="flex items-center gap-2.5 rounded-[var(--radius-md)] border p-2.5"
                          style={{
                            borderColor: 'var(--color-border-subtle)',
                            backgroundColor: 'var(--color-surface-canvas)',
                          }}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: iconBg, color: iconColor }}
                            aria-hidden="true"
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                              {item.title}
                            </p>
                            <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                              {item.subtitle}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            kind="secondary"
                            loading={item.actionBusy}
                            onClick={() => {
                              item.onAction()
                              setBellOpen(false)
                            }}
                          >
                            {item.actionLabel}
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                )}

                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Same items as the strip on Dashboard. Clearing one clears both.
                </p>
              </div>
            )}
          </div>
        )}

        {secondaryAction}
        {primaryAction}
      </div>
    </header>
  )
}

export function DashboardErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border px-4 py-3"
      style={{
        backgroundColor: 'var(--color-status-error-soft)',
        borderColor: 'var(--color-lot-maintenance-border)',
        color: 'var(--color-status-error)',
      }}
    >
      <div className="flex items-center gap-2.5 text-body-s font-medium">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      <Button
        kind="secondary"
        size="sm"
        onClick={onRetry}
        leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        Retry
      </Button>
    </div>
  )
}

export function NeedsAttentionStrip({
  label = 'Needs attention',
  sublabel,
  items,
  emptyMessage,
}: {
  label?: string
  sublabel: string
  items: AttentionItem[]
  emptyMessage: string
}) {
  return (
    <section
      aria-label={label}
      className="rounded-[var(--radius-xl)] border px-4 py-3.5"
      style={{
        backgroundColor: 'var(--color-brand-accent-soft)',
        borderColor: 'var(--color-lot-reserved-border)',
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[150px] shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
              {label}
            </span>
            {items.length > 0 && (
              <span
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--color-status-error)',
                  color: 'var(--color-ink-inverse)',
                }}
              >
                {items.length}
              </span>
            )}
          </div>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            {sublabel}
          </p>
        </div>

        {items.length === 0 ? (
          <div
            className="flex flex-1 items-center gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-body-s"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-brand-primary)',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{emptyMessage}</span>
          </div>
        ) : (
          <div className="grid flex-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const Icon = item.icon
              const iconColor =
                item.tone === 'error'
                  ? 'var(--color-status-error)'
                  : item.tone === 'warning'
                    ? 'var(--color-status-warning)'
                    : 'var(--color-brand-primary)'
              const iconBg =
                item.tone === 'error'
                  ? 'var(--color-status-error-soft)'
                  : item.tone === 'warning'
                    ? 'var(--color-status-warning-soft)'
                    : 'var(--color-surface-subtle)'
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 rounded-[var(--radius-lg)] border px-3 py-2.5"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: iconBg, color: iconColor }}
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-label-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                        {item.title}
                      </p>
                      <p className="truncate text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    kind="primary"
                    loading={item.actionBusy}
                    onClick={item.onAction}
                  >
                    {item.actionLabel}
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

export function StatCard({
  label,
  value,
  subtext,
  subtextTone = 'default',
  icon: Icon,
  iconTone = 'brand',
  sparkPoints,
  sparkColor = 'var(--color-brand-primary)',
  isLoading = false,
}: {
  label: string
  value: ReactNode
  subtext: string
  subtextTone?: 'default' | 'positive' | 'warning' | 'error'
  icon: LucideIcon
  iconTone?: 'brand' | 'warning' | 'error' | 'info'
  sparkPoints?: number[]
  sparkColor?: string
  isLoading?: boolean
}) {
  const iconStyle = {
    brand: { bg: 'var(--color-surface-subtle)', fg: 'var(--color-brand-primary)' },
    warning: { bg: 'var(--color-status-warning-soft)', fg: 'var(--color-status-warning)' },
    error: { bg: 'var(--color-status-error-soft)', fg: 'var(--color-status-error)' },
    info: { bg: 'var(--color-status-info-soft)', fg: 'var(--color-status-info)' },
  }[iconTone]

  const subColor = {
    default: 'var(--color-ink-secondary)',
    positive: 'var(--color-status-success)',
    warning: 'var(--color-status-warning)',
    error: 'var(--color-status-error)',
  }[subtextTone]

  const points = sparkPoints && sparkPoints.length >= 2 ? sparkPoints : [12, 18, 16, 22, 20, 26, 28]
  const maxVal = Math.max(...points, 1)
  const minVal = Math.min(...points, 0)
  const range = Math.max(maxVal - minVal, 1)
  const width = 120
  const height = 28
  const polyline = points
    .map((pt, idx) => {
      const x = (idx / (points.length - 1)) * width
      const y = height - 2 - ((pt - minVal) / range) * (height - 6)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <div
      className="flex flex-col justify-between gap-3 rounded-[var(--radius-xl)] border p-5"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5 min-w-0">
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {label}
          </p>
          {isLoading ? (
            <div className="h-8 w-24 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
          ) : (
            <div
              className="text-[28px] leading-8 font-medium tabular-nums truncate"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {value}
            </div>
          )}
        </div>

        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
          style={{ backgroundColor: iconStyle.bg, color: iconStyle.fg }}
          aria-hidden="true"
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>

      <div className="flex items-end justify-between gap-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-7 w-[110px] shrink-0" aria-hidden="true">
          <polyline
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: sparkColor }}
            points={polyline}
          />
        </svg>
        <span className="text-caption font-medium text-right" style={{ color: subColor }}>
          {subtext}
        </span>
      </div>
    </div>
  )
}

export function DonutRing({
  segments,
  size = 128,
  strokeWidth = 16,
  centerPrimary,
  centerSecondary,
}: {
  segments: Array<{ label: string; value: number; color: string }>
  size?: number
  strokeWidth?: number
  centerPrimary: string
  centerSecondary: string
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0)

  const computedSegments = segments.reduce<{
    offset: number
    items: Array<{ label: string; color: string; dashLength: number; offset: number }>
  }>(
    (acc, seg) => {
      const value = Math.max(0, seg.value)
      if (value <= 0 || total <= 0) return acc
      const dashLength = (value / total) * circumference
      return {
        offset: acc.offset + dashLength,
        items: [
          ...acc.items,
          { label: seg.label, color: seg.color, dashLength, offset: acc.offset },
        ],
      }
    },
    { offset: 0, items: [] },
  ).items

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          style={{ stroke: 'var(--color-surface-subtle)' }}
        />
        {total > 0 &&
          computedSegments.map((seg) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              strokeDasharray={`${seg.dashLength} ${circumference - seg.dashLength}`}
              strokeDashoffset={-seg.offset}
              style={{ stroke: seg.color }}
            />
          ))}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span
          className="text-display-s font-medium leading-tight tabular-nums"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          {centerPrimary}
        </span>
        <span className="text-caption leading-tight" style={{ color: 'var(--color-ink-secondary)' }}>
          {centerSecondary}
        </span>
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-[132px] animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          />
        ))}
      </div>
      <div
        className="h-16 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/40"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <div
          className="h-[300px] lg:col-span-2 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        />
        <div
          className="h-[300px] animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        />
      </div>
    </div>
  )
}
