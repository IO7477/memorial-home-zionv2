import { Bell, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../../components/ui/Button'
import { SearchField } from '../../../components/ui/SearchField'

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

      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none [&>button]:flex-1 sm:[&>button]:flex-none">
        {onSearchChange && (
          <SearchField
            value={searchValue ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            onClear={() => onSearchChange('')}
            placeholder={searchPlaceholder}
            className="w-full sm:w-[240px]"
            containerClassName="w-full sm:w-auto"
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

