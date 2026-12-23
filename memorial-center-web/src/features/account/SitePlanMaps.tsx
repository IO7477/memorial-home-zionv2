import type { SitePoint } from '../../data/parkNetwork'
import {
  buildParkLocator,
  type LocatorMark,
  type LocatorPin,
  type LotCloseupView,
} from './accountInsights'
import type { SitePlanData } from './accountQueries'

/*
 * The account pages' site-plan drawings: the park/section locator, the lot close-up and the
 * welcome band's art. Same outlines and lot placement as the park map, drawn as plain SVG.
 */

const SECTION_FILL = 'color-mix(in srgb, var(--color-brand-primary) 14%, var(--color-surface-card))'
const SECTION_HIGHLIGHT = 'color-mix(in srgb, var(--color-brand-primary) 48%, var(--color-surface-card))'
const PLOT_STROKE = 'color-mix(in srgb, var(--color-brand-primary) 24%, var(--color-surface-card))'

function toPath(points: SitePoint[]): string {
  return `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
}

function centreOf(points: SitePoint[]): SitePoint {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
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

/** The park, or the sections holding your lots, with a pin per lot (dashed for a hold). */
export function ParkLocatorMap({
  sitePlan,
  marks,
  focus,
  label,
  className = '',
  pinLabels,
}: {
  /** Undefined while sections and lots load. */
  sitePlan: SitePlanData | undefined
  marks: LocatorMark[]
  focus: 'park' | 'section'
  label: string
  className?: string
  /** Text inside each owned pin, by lot id (e.g. "1", "2"); count pins otherwise. */
  pinLabels?: Record<string, string>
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
  const r = span * (focus === 'park' ? 0.038 : 0.045)
  const stroke = span * 0.004
  const pins = focus === 'park' && !pinLabels ? clusterOwned(view.pins) : view.pins.map((p) => ({ ...p, count: 1 }))

  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} role="img" aria-label={label} className={className} preserveAspectRatio="xMidYMid meet">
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
      {pins.map((pin) => {
        if (pin.kind === 'hold') {
          return (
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
          )
        }
        if (pin.kind === 'context') {
          return <circle key={pin.lotId} cx={pin.x} cy={pin.y} r={r * 0.45} style={{ fill: 'var(--color-ink-secondary)' }} />
        }
        const text = pinLabels?.[pin.lotId] ?? (pin.count > 1 ? String(pin.count) : null)
        const radius = text ? r * 1.1 : r * 0.9
        return (
          <g key={pin.lotId}>
            <circle
              cx={pin.x}
              cy={pin.y}
              r={radius}
              style={{ fill: 'var(--color-brand-accent)', stroke: 'var(--color-surface-card)', strokeWidth: stroke * 2 }}
            />
            {text && (
              <text
                x={pin.x}
                y={pin.y}
                textAnchor="middle"
                dominantBaseline="central"
                style={{ fill: 'var(--color-ink-inverse)', fontSize: radius * 1.1, fontWeight: 700 }}
              >
                {text}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Your lots (solid gold) or a held lot (dashed) as plots among their neighbours, numbered like
 * the lot cards beside the map. The active lot (hovered or focused card) gets a halo and its code.
 */
export function LotCloseupMap({
  view,
  labels,
  activeLotId = null,
  label,
  className = '',
}: {
  view: LotCloseupView
  /** Number shown on each marked plot, by lot id. */
  labels: Record<string, string>
  activeLotId?: string | null
  label: string
  className?: string
}) {
  const [vx, vy, vw, vh] = view.viewBox
  // One tenth of the frame height: the measure for strokes and text.
  const u = vh / 10
  const marked = view.plots.filter((p) => p.mark !== null)
  const active = marked.find((p) => p.lotId === activeLotId)
  const activeTop = active ? Math.min(...active.points.map((p) => p[1])) : 0
  const activeCentre = active ? centreOf(active.points) : null

  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} role="img" aria-label={label} className={className} preserveAspectRatio="xMidYMid meet">
      <path d={toPath(view.ground)} style={{ fill: 'var(--color-surface-subtle)' }} />
      {view.sections.map((s) => (
        <path key={s.id} d={toPath(s.points)} style={{ fill: SECTION_FILL }} />
      ))}
      {view.plots
        .filter((p) => p.mark === null)
        .map((p) => (
          <path
            key={p.lotId}
            d={toPath(p.points)}
            style={{ fill: 'var(--color-surface-card)', stroke: PLOT_STROKE, strokeWidth: u * 0.07, strokeLinejoin: 'round' }}
          />
        ))}
      {marked.map((p) => {
        const [cx, cy] = centreOf(p.points)
        const isActive = p.lotId === activeLotId
        const isHold = p.mark === 'hold'
        return (
          <g key={p.lotId}>
            {isActive && (
              <path
                d={toPath(p.points)}
                style={{ fill: 'none', stroke: 'var(--color-brand-accent)', strokeWidth: u * 0.9, strokeLinejoin: 'round', opacity: 0.35 }}
              />
            )}
            <path
              d={toPath(p.points)}
              style={{
                fill: isHold ? 'var(--color-brand-accent-soft)' : 'var(--color-brand-accent)',
                stroke: isHold || !isActive ? (isHold ? 'var(--color-brand-accent)' : 'var(--color-brand-accent-ink)') : 'var(--color-ink-primary)',
                strokeWidth: u * (isHold ? 0.2 : isActive ? 0.18 : 0.1),
                strokeDasharray: isHold ? `${u * 0.4} ${u * 0.25}` : undefined,
                strokeLinejoin: 'round',
              }}
            />
            {labels[p.lotId] && (
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                style={{
                  fill: isHold ? 'var(--color-brand-accent-ink)' : 'var(--color-ink-inverse)',
                  fontSize: u * 1.15,
                  fontWeight: 700,
                }}
              >
                {labels[p.lotId]}
              </text>
            )}
          </g>
        )
      })}
      {active && activeCentre && (
        <g>
          <rect
            x={activeCentre[0] - u * 2.6}
            y={activeTop - u * 1.9}
            width={u * 5.2}
            height={u * 1.4}
            rx={u * 0.35}
            style={{ fill: 'var(--color-ink-primary)' }}
          />
          <text
            x={activeCentre[0]}
            y={activeTop - u * 1.2}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ fill: 'var(--color-ink-inverse)', fontSize: u * 0.8, fontWeight: 600, fontFamily: 'var(--font-mono)' }}
          >
            {active.lotCode}
          </text>
        </g>
      )}
    </svg>
  )
}

/**
 * Decoration for the green welcome band: a strip of the site plan centred on your section,
 * light lines on green, your section in gold. Hidden from screen readers.
 */
export function SitePlanArt({
  sitePlan,
  ownedMarks,
  className = '',
}: {
  sitePlan: SitePlanData | undefined
  ownedMarks: LocatorMark[]
  className?: string
}) {
  if (!sitePlan) return null
  const view = buildParkLocator(sitePlan.sections, ownedMarks, 'park')
  const highlighted = view.sections.filter((s) => s.highlighted)
  const [cx, cy] = centreOf((highlighted.length > 0 ? highlighted : view.sections).flatMap((s) => s.points))
  // A little closer than the whole park, so the shapes read as shapes.
  const w = view.viewBox[2] * 0.8
  const h = view.viewBox[3] * 0.8
  const stroke = w * 0.0025

  return (
    <svg
      viewBox={`${cx - w / 2} ${cy - h / 2} ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <path d={toPath(view.ground)} style={{ fill: 'color-mix(in srgb, var(--color-ink-inverse) 6%, transparent)' }} />
      {view.sections.map((s) => (
        <path
          key={s.id}
          d={toPath(s.points)}
          style={{
            fill: s.highlighted
              ? 'color-mix(in srgb, var(--color-brand-accent) 62%, transparent)'
              : 'color-mix(in srgb, var(--color-ink-inverse) 9%, transparent)',
            stroke: s.highlighted ? 'var(--color-brand-accent)' : 'color-mix(in srgb, var(--color-ink-inverse) 32%, transparent)',
            strokeWidth: stroke,
          }}
        />
      ))}
      {clusterOwned(view.pins)
        .filter((p) => p.kind === 'owned')
        .map((pin) => (
          <circle
            key={pin.lotId}
            cx={pin.x}
            cy={pin.y}
            r={w * 0.012}
            style={{ fill: 'var(--color-ink-inverse)', stroke: 'var(--color-brand-accent-ink)', strokeWidth: stroke * 1.5 }}
          />
        ))}
    </svg>
  )
}
