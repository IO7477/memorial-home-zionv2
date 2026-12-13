import { Layers } from 'lucide-react'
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
  const statusItems =
    mode === 'customer' ? CUSTOMER_STATUS_LEGEND_ITEMS : STAFF_STATUS_LEGEND_ITEMS

  return (
    <div
      role="region"
      aria-label="Map legend"
      className="pointer-events-auto rounded-xl border shadow-md backdrop-blur-sm overflow-hidden min-w-[190px]"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div
        className="flex items-center gap-1.5 border-b px-2.5 py-1.5"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <Layers className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
        <span
          className="text-xs font-semibold"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Map Legend
        </span>
      </div>

      <div className="px-2.5 py-2 space-y-2">
        <div className="space-y-1">
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Available by Type / Tier
          </p>
          <ul className="space-y-1">
            {AVAILABLE_TIER_LEGEND_ITEMS.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-[11px]">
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
          </ul>
        </div>

        <div
          className="border-t pt-1.5 space-y-1"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Lot Status
          </p>
          <ul className="space-y-1">
            {statusItems.map((item) => {
              const isTreeStatus = item.label.startsWith('Not for Sale')
              return (
                <li key={item.label} className="flex items-center gap-2 text-[11px]">
                  <svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" className="shrink-0">
                    <rect
                      x="1.5"
                      y="1.5"
                      width="21"
                      height="11"
                      rx="2.5"
                      fill={item.fillColor}
                      fillOpacity={isTreeStatus ? '0.78' : '0.38'}
                      stroke={item.strokeColor}
                      strokeWidth={isTreeStatus ? '2.1' : '1.8'}
                      strokeDasharray={item.dashArray}
                    />
                    {isTreeStatus && (
                      <>
                        <line x1="4" y1="12" x2="11" y2="2" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.1" />
                        <line x1="12" y1="12" x2="19" y2="2" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.1" />
                        <circle cx="12" cy="7" r="3.2" fill="#14532D" stroke="#FDE68A" strokeWidth="1" />
                      </>
                    )}
                  </svg>
                  <span
                    className={isTreeStatus ? 'font-semibold' : undefined}
                    style={{ color: isTreeStatus ? '#14532D' : 'var(--color-ink-primary)' }}
                  >
                    {item.label}
                  </span>
                </li>
              )
            })}

            <li className="flex items-center gap-2 text-[11px]">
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
