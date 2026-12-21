import { Inbox, RefreshCw, SearchX, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

export type DataStateKind = 'empty' | 'no-results' | 'error' | 'loading'

export interface DataStateProps {
  kind: DataStateKind
  title?: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  actionSlot?: ReactNode
  rows?: number
  className?: string
}

export function DataState({
  kind,
  title,
  description,
  actionLabel,
  onAction,
  actionSlot,
  rows = 3,
  className = '',
}: DataStateProps) {
  if (kind === 'loading') {
    return (
      <div
        role="status"
        aria-label={title ?? 'Loading'}
        className={`flex flex-col gap-4 px-6 py-6 ${className}`}
      >
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center gap-4">
            <div className="h-4 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
            <div className="h-4 flex-1 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
            <div className="h-4 w-24 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)]" />
          </div>
        ))}
      </div>
    )
  }

  const defaults = {
    empty: {
      icon: Inbox,
      title: 'No records yet',
      description: 'New entries will appear here once they are added.',
      iconBg: 'var(--color-surface-subtle)',
      iconColor: 'var(--color-brand-primary)',
    },
    'no-results': {
      icon: SearchX,
      title: 'No matching results',
      description: 'Try a different search or filter, or clear your current filters.',
      iconBg: 'var(--color-lot-occupied-soft)',
      iconColor: 'var(--color-lot-occupied)',
    },
    error: {
      icon: TriangleAlert,
      title: 'Unable to load right now.',
      description: 'Please check your connection, then try again.',
      iconBg: 'var(--color-status-error-soft)',
      iconColor: 'var(--color-status-error)',
    },
  }[kind]

  const Icon = defaults.icon

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex flex-col items-center justify-center gap-3 px-8 py-10 text-center ${className}`}
    >
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full"
        style={{ backgroundColor: defaults.iconBg, color: defaults.iconColor }}
        aria-hidden="true"
      >
        <Icon className="h-5 w-5" />
      </span>

      <div className="space-y-1 max-w-md">
        <p className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          {title ?? defaults.title}
        </p>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {description ?? defaults.description}
        </p>
      </div>

      {actionSlot ? (
        <div className="pt-1">{actionSlot}</div>
      ) : onAction ? (
        <div className="pt-1">
          <Button
            kind="secondary"
            size="sm"
            onClick={onAction}
            leftIcon={kind === 'error' ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
          >
            {actionLabel ?? (kind === 'error' ? 'Retry' : 'Clear filters')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
