import { ChevronDown, ChevronUp, Layers } from 'lucide-react'
import { useState } from 'react'
import {
  CUSTOMER_LEGEND_ITEMS,
  STAFF_LEGEND_ITEMS,
  type MapMode,
} from './mapConfig'

interface MapLegendProps {
  mode: MapMode
}

export function MapLegend({ mode }: MapLegendProps) {
  const [isOpen, setIsOpen] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia('(max-width: 639px)').matches
      : true,
  )
  const items = mode === 'customer' ? CUSTOMER_LEGEND_ITEMS : STAFF_LEGEND_ITEMS

  return (
    <div
      className="pointer-events-auto rounded-xl border shadow-sm backdrop-blur-sm overflow-hidden"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-xs font-semibold cursor-pointer"
        style={{ color: 'var(--color-ink-primary)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-primary)' }} />
          <span>Map Legend</span>
        </span>
        {isOpen ? (
          <ChevronDown className="h-3.5 w-3.5" style={{ color: 'var(--color-ink-secondary)' }} />
        ) : (
          <ChevronUp className="h-3.5 w-3.5" style={{ color: 'var(--color-ink-secondary)' }} />
        )}
      </button>

      {isOpen && (
        <ul
          className="border-t px-3 py-2 space-y-1.5"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-2 text-xs">
              <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                <rect
                  x="1.5"
                  y="1.5"
                  width="21"
                  height="11"
                  rx="2.5"
                  fill={item.color}
                  fillOpacity="0.34"
                  stroke={item.color}
                  strokeWidth="2"
                  strokeDasharray={item.dashArray}
                />
              </svg>
              <span style={{ color: 'var(--color-ink-primary)' }}>{item.label}</span>
            </li>
          ))}

          <li className="flex items-center gap-2 pt-1 border-t text-xs" style={{ borderColor: 'var(--color-border-subtle)' }}>
            <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="11"
                rx="2.5"
                fill="#C5A059"
                fillOpacity="0.3"
                stroke="#C5A059"
                strokeWidth="2.5"
              />
            </svg>
            <span style={{ color: 'var(--color-ink-secondary)' }}>Selected / Highlighted</span>
          </li>
        </ul>
      )}
    </div>
  )
}
