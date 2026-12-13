import { animate, stagger } from 'animejs'
import { MapPin, Ruler, Sparkles, Tag, Trees, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { StatusBadge } from '../../components/StatusBadge'
import type { Lot } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { formatPhp, type MapMode } from './mapConfig'

interface LotInspectorDrawerProps {
  lot: Lot | null
  mode: MapMode
  onClose: () => void
  footerSlot?: ReactNode
}

export function LotInspectorDrawer({
  lot,
  mode,
  onClose,
  footerSlot,
}: LotInspectorDrawerProps) {
  const panelRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!lot) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lot, onClose])

  useEffect(() => {
    const panel = panelRef.current
    if (!lot || !panel || prefersReducedMotion()) {
      return
    }

    const isCustomer = mode === 'customer'
    const duration = isCustomer ? 350 : 180
    const ease = isCustomer ? 'outCubic' : 'outQuad'
    const isMobile = window.matchMedia('(max-width: 767px)').matches

    const panelAnim = animate(panel, {
      opacity: [0, 1],
      ...(isMobile ? { translateY: [28, 0] } : { translateX: [28, 0] }),
      duration,
      ease,
    })

    const rows = panel.querySelectorAll('[data-inspector-row]')
    const rowsAnim =
      rows.length > 0
        ? animate(rows, {
            opacity: [0, 1],
            translateY: [8, 0],
            duration: isCustomer ? 280 : 150,
            delay: stagger(isCustomer ? 45 : 25, { start: isCustomer ? 90 : 30 }),
            ease,
          })
        : null

    return () => {
      panelAnim.revert()
      rowsAnim?.revert()
    }
  }, [lot, mode])

  if (!lot || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[1190] bg-black/25 md:hidden"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-label={`Lot ${lot.code} details`}
        className="fixed z-[1200] flex flex-col border shadow-xl inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl md:inset-y-0 md:left-auto md:right-0 md:top-0 md:bottom-0 md:max-h-none md:w-[380px] md:rounded-none md:border-l"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
        <span
          className="h-1 w-10 rounded-full"
          style={{ backgroundColor: 'var(--color-border-subtle)' }}
        />
      </div>
      <div
        className="flex shrink-0 items-start justify-between gap-3 border-b px-5 py-3.5 sm:py-4"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <div>
          <span
            className="block text-[11px] font-medium uppercase tracking-[0.12em]"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Lot Plot Details
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {lot.code}
            </h2>
            <StatusBadge status={lot.status} customerMode={mode === 'customer'} />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor:
                  lot.tier === 'Special Premium'
                    ? 'var(--color-brand-accent-soft)'
                    : lot.tier === 'Premium'
                      ? 'var(--color-surface-subtle)'
                      : 'var(--color-surface-canvas)',
                borderColor:
                  lot.tier === 'Special Premium'
                    ? 'var(--color-brand-accent)'
                    : 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {lot.tier === 'Special Premium' && (
                <Sparkles
                  className="h-3 w-3 shrink-0"
                  style={{ color: 'var(--color-brand-accent)' }}
                  aria-hidden="true"
                />
              )}
              <span>{lot.tier}</span>
            </span>

            {lot.hasTree && (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: '#DCFCE7',
                  borderColor: '#166534',
                  color: '#14532D',
                }}
              >
                <Trees className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Protected Tree</span>
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close lot inspector"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer"
          style={{
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
            backgroundColor: 'var(--color-surface-canvas)',
          }}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-5 py-4 space-y-4">
        {lot.status === 'Not for Sale' ? (
          <div
            data-inspector-row
            className="rounded-xl border p-4 space-y-1.5"
            style={{
              backgroundColor: '#DCFCE7',
              borderColor: '#166534',
              color: '#14532D',
            }}
          >
            <div className="flex items-center gap-2">
              <Trees className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Not for Sale — Park Tree
              </span>
            </div>
            <p className="text-xs leading-relaxed font-medium">
              {lot.notes || 'This plot is not for sale because it contains a protected park tree.'}
            </p>
          </div>
        ) : (
          <div
            data-inspector-row
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <span
              className="block text-xs font-medium"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              Published Plan Price
            </span>
            <span
              className="mt-1 block text-2xl font-semibold"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {formatPhp(lot.price)}
            </span>
          </div>
        )}

        <dl className="divide-y rounded-xl border" style={{ borderColor: 'var(--color-border-subtle)' }}>
          <div data-inspector-row className="flex items-start gap-3 px-4 py-3">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--color-brand-primary)' }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                Section & Block
              </dt>
              <dd className="mt-0.5 text-sm font-medium">{lot.section}</dd>
              <dd className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                {lot.block}
              </dd>
            </div>
          </div>

          <div
            data-inspector-row
            className="flex items-start gap-3 px-4 py-3"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <Tag
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--color-brand-primary)' }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                Classification
              </dt>
              <dd className="mt-0.5 text-sm font-medium">{lot.type}</dd>
            </div>
          </div>

          <div
            data-inspector-row
            className="flex items-start gap-3 px-4 py-3"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <Ruler
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--color-brand-primary)' }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                Dimensions
              </dt>
              <dd
                className="mt-0.5 text-sm font-medium"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {lot.dimensions}
              </dd>
            </div>
          </div>
        </dl>

        {mode === 'staff' && lot.notes && lot.status !== 'Not for Sale' && (
          <div
            data-inspector-row
            className="rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <span
              className="block text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              Internal Staff Notes
            </span>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--color-ink-primary)' }}>
              {lot.notes}
            </p>
          </div>
        )}
        </div>

        {footerSlot && (
          <div
            className="border-t px-5 py-4 pb-6"
            style={{
              borderColor: 'var(--color-border-subtle)',
              backgroundColor: 'var(--color-surface-canvas)',
            }}
          >
            {footerSlot}
          </div>
        )}
      </div>
      </aside>
    </>,
    document.body,
  )
}
