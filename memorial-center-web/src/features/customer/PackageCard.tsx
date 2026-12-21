import { ArrowRight, Check } from 'lucide-react'

export type PackageCardType =
  | 'Lawn Lot'
  | 'Garden Lot'
  | 'Family Estate'
  | 'Columbarium Niche'

export interface PackageCardProps {
  type: PackageCardType
  eyebrow: string
  priceLabel: string
  dimensionsAndTerms: string
  inclusions: ReadonlyArray<string>
  ctaLabel?: string
  onSelect?: () => void
}

const PACKAGE_STYLES: Record<
  PackageCardType,
  { accentBar: string; eyebrowColor: string; borderColor: string }
> = {
  'Lawn Lot': {
    accentBar: 'var(--color-lot-regular-fill)',
    eyebrowColor: 'var(--color-lot-regular-stroke)',
    borderColor: 'var(--color-border-subtle)',
  },
  'Garden Lot': {
    accentBar: 'var(--color-lot-premium-fill)',
    eyebrowColor: 'var(--color-lot-premium-stroke)',
    borderColor: 'var(--color-border-subtle)',
  },
  'Family Estate': {
    accentBar: 'var(--color-lot-estate-fill)',
    eyebrowColor: 'var(--color-brand-accent-ink)',
    borderColor: 'var(--color-brand-accent)',
  },
  'Columbarium Niche': {
    accentBar: 'var(--color-lot-columbarium-fill)',
    eyebrowColor: 'var(--color-lot-columbarium-ink)',
    borderColor: 'var(--color-border-subtle)',
  },
}

export function PackageCard({
  type,
  eyebrow,
  priceLabel,
  dimensionsAndTerms,
  inclusions,
  ctaLabel = 'View Available on Map',
  onSelect,
}: PackageCardProps) {
  const style = PACKAGE_STYLES[type]

  return (
    <article
      className="flex flex-col rounded-[var(--radius-xl)] border overflow-hidden pb-[22px]"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: style.borderColor,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: style.accentBar }} aria-hidden="true" />

      <div className="flex flex-1 flex-col gap-4 px-5 pt-5">
        <div className="space-y-1">
          <p className="text-overline" style={{ color: style.eyebrowColor }}>
            {eyebrow}
          </p>
          <h3 className="text-display-m" style={{ color: 'var(--color-ink-primary)' }}>
            {type}
          </h3>
        </div>

        <div className="space-y-0.5">
          <p
            className="text-[26px] leading-8 font-semibold tabular-nums"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-brand-primary)',
            }}
          >
            {priceLabel}
          </p>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            {dimensionsAndTerms}
          </p>
        </div>

        <ul className="space-y-1.5 flex-1">
          {inclusions.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-body-s"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--color-brand-primary)' }}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onSelect}
          className="inline-flex items-center gap-1.5 text-label-m transition-opacity hover:opacity-80 cursor-pointer pt-1"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}
