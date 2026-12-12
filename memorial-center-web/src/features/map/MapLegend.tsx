import { Layers, X } from 'lucide-react'
import { useState } from 'react'
import {
  AVAILABLE_TIER_LEGEND_ITEMS,
  CUSTOMER_STATUS_LEGEND_ITEMS,
  STAFF_STATUS_LEGEND_ITEMS,
  type MapMode,
} from './mapConfig'

interface MapLegendProps {
  mode: MapMode
}

export function MapLegend({ mode }: MapLegendProps) {
  const [isOpen, setIsOpen] = useState(false)
  const statusItems =
    mode === 'customer' ? CUSTOMER_STATUS_LEGEND_ITEMS : STAFF_STATUS_LEGEND_ITEMS

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={false}
        aria-label="Show map legend"
        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-sm transition-colors cursor-pointer hover:bg-white"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
        }}
      >
        <Layers className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
        <span>Legend</span>
      </button>
    )
  }

  return (
    <div
      className="pointer-events-auto rounded-xl border shadow-md backdrop-blur-sm overflow-hidden min-w-[205px]"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div
        className="flex items-center justify-between gap-3 border-b px-3 py-2"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <span
          className="inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          <Layers className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
          <span>Map Legend</span>
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-expanded
          aria-label="Hide map legend"
          className="rounded p-0.5 cursor-pointer hover:bg-black/5"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-3 py-2.5 space-y-2.5">
        <div className="space-y-1.5">
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Available by Type / Tier
          </p>
          <ul className="space-y-1.5">
            {AVAILABLE_TIER_LEGEND_ITEMS.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-xs">
                <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                  <rect
                    x="1.5"
                    y="1.5"
                    width="21"
                    height="11"
                    rx="2.5"
                    fill={item.fillColor}
                    fillOpacity="0.45"
                    stroke={item.strokeColor}
                    strokeWidth="1.8"
                  />
                </svg>
                <span style={{ color: 'var(--color-ink-primary)' }}>{item.label}</span>
              </li>
            ))}

            <li className="flex items-center gap-2 text-xs">
              <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                <rect
                  x="1.5"
                  y="1.5"
                  width="21"
                  height="11"
                  rx="2.5"
                  fill="#3A7D5C"
                  fillOpacity="0.32"
                  stroke="#265940"
                  strokeWidth="1.4"
                />
                <circle cx="18.5" cy="4.8" r="2.6" fill="#1B4332" stroke="#FFFFFF" strokeWidth="1" />
              </svg>
              <span style={{ color: 'var(--color-ink-primary)' }}>Includes Tree</span>
            </li>
          </ul>
        </div>

        <div
          className="border-t pt-2 space-y-1.5"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Lot Status
          </p>
          <ul className="space-y-1.5">
            {statusItems.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-xs">
                <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                  <rect
                    x="1.5"
                    y="1.5"
                    width="21"
                    height="11"
                    rx="2.5"
                    fill={item.fillColor}
                    fillOpacity="0.38"
                    stroke={item.strokeColor}
                    strokeWidth="1.8"
                    strokeDasharray={item.dashArray}
                  />
                </svg>
                <span style={{ color: 'var(--color-ink-primary)' }}>{item.label}</span>
              </li>
            ))}

            <li className="flex items-center gap-2 text-xs">
              <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                <rect
                  x="1.5"
                  y="1.5"
                  width="21"
                  height="11"
                  rx="2.5"
                  fill="#C5A059"
                  fillOpacity="0.35"
                  stroke="#C5A059"
                  strokeWidth="2.4"
                />
              </svg>
              <span style={{ color: 'var(--color-ink-secondary)' }}>Selected / Highlighted</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
