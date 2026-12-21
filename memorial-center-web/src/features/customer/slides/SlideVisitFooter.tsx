import { Clock, Mail, MapPin, Phone, Trees } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'

interface SlideVisitFooterProps {
  onScheduleVisit: () => void
}

export function SlideVisitFooter({ onScheduleVisit }: SlideVisitFooterProps) {
  return (
    <section
      aria-label="Visiting Hours, Location, and Assistance"
      className="flex h-full w-full flex-col justify-between overflow-y-auto"
    >
      {/* Centered 2-Column Visit Us & Need Assistance Cards */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 items-center px-5 py-8 sm:px-10 lg:px-20">
        <div className="grid w-full gap-6 lg:grid-cols-12">
          {/* Left: Visiting Hours & Location */}
          <div
            className="rounded-2xl border p-6 sm:p-7 space-y-5 lg:col-span-7"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="space-y-1">
              <p className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
                Visit Us
              </p>
              <h2
                className="text-2xl sm:text-[28px] font-medium"
                style={{
                  fontFamily: 'var(--font-display)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                Visiting Hours &amp; Location
              </h2>
              <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                Calm memorial grounds open daily for families, quiet reflection, and guided
                site tours.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div
                className="rounded-[var(--radius-xl)] border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <p
                  className="flex items-center gap-1.5 text-overline"
                  style={{ color: 'var(--color-brand-accent-ink)' }}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Park Location</span>
                </p>
                <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  Brgy. Palakipak, Rosales, Pangasinan
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Along MacArthur Highway · Main Gate access
                </p>
              </div>

              <div
                className="rounded-[var(--radius-xl)] border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <p
                  className="flex items-center gap-1.5 text-overline"
                  style={{ color: 'var(--color-brand-accent-ink)' }}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Daily Visiting Hours</span>
                </p>
                <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  7:00 AM – 6:00 PM
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Open daily including Sundays &amp; holidays
                </p>
              </div>

              <div
                className="rounded-[var(--radius-xl)] border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <p
                  className="flex items-center gap-1.5 text-overline"
                  style={{ color: 'var(--color-brand-accent-ink)' }}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Admin Office Hours</span>
                </p>
                <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  8:00 AM – 5:00 PM
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Monday to Saturday · Inquiries &amp; payments
                </p>
              </div>

              <div
                className="rounded-[var(--radius-xl)] border p-4 space-y-1"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <p
                  className="flex items-center gap-1.5 text-overline"
                  style={{ color: 'var(--color-brand-accent-ink)' }}
                >
                  <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chapel &amp; Amenities</span>
                </p>
                <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  Chapel &amp; Comfort Rooms Open
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Guest parking &amp; Sales Pavilion on site
                </p>
              </div>
            </div>
          </div>

          {/* Right: Need Assistance? Card */}
          <div
            className="flex flex-col justify-between rounded-2xl border p-6 sm:p-7 space-y-5 lg:col-span-5"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
                  Family Care Desk
                </p>
                <h2
                  className="text-2xl sm:text-[28px] font-medium"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-ink-primary)',
                  }}
                >
                  Need Assistance?
                </h2>
                <p className="text-body-s leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
                  Speak with our Rosales sales &amp; family care team for guided tours, lot
                  pricing, or memorial records.
                </p>
              </div>

              <div
                className="rounded-[var(--radius-xl)] p-4 space-y-2.5 text-body-s"
                style={{ backgroundColor: 'var(--color-surface-subtle)' }}
              >
                <p className="flex items-center gap-2.5" style={{ color: 'var(--color-ink-primary)' }}>
                  <Phone
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--color-brand-primary)' }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold">(075) 582-4190 · +63 917 842 1904</span>
                </p>
                <p
                  className="flex items-center gap-2.5"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">care@memorialhomezion.ph</span>
                </p>
              </div>
            </div>

            <Button fullWidth className="h-12 rounded-[var(--radius-xl)] font-semibold" onClick={onScheduleVisit}>
              Schedule a Site Visit
            </Button>
          </div>
        </div>
      </div>

      {/* Anchored Forest Green Footer */}
      <footer
        className="w-full shrink-0"
        style={{
          backgroundColor: 'var(--color-brand-primary)',
          color: 'var(--color-ink-inverse)',
        }}
      >
        <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-10 lg:px-20">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
            <div className="flex items-center gap-3">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border"
                style={{
                  backgroundColor: 'var(--color-sidebar-surface)',
                  borderColor: 'var(--color-sidebar-active-bg)',
                }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                  <path
                    d="M19 5c-5.5.5-9.5 3.5-11.5 9.5C11.5 14 15.5 11.5 19 5Z"
                    style={{ fill: 'var(--color-surface-subtle)' }}
                  />
                  <path
                    d="M7.5 14.5C6.5 17 5 19 5 19"
                    style={{ stroke: 'var(--color-brand-accent)' }}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="15.5" cy="8.5" r="2" style={{ fill: 'var(--color-brand-accent)' }} />
                </svg>
              </span>
              <div>
                <p
                  className="text-base font-semibold leading-tight"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-ink-inverse)',
                  }}
                >
                  Memorial Home Zion
                </p>
                <p className="text-caption" style={{ color: 'var(--color-sidebar-ink-muted)' }}>
                  Mt. Zion Memorial Park – Rosales, Pangasinan
                </p>
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-5 text-label-s font-medium"
              style={{ color: 'var(--color-surface-subtle)' }}
            >
              <Link to="/?slide=home" className="hover:underline">
                Home
              </Link>
              <Link to="/?slide=map" className="hover:underline">
                Interactive Map
              </Link>
              <Link to="/?slide=packages" className="hover:underline">
                Packages
              </Link>
              <Link to="/login" className="hover:underline">
                Staff Portal
              </Link>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-caption"
            style={{
              borderColor: 'var(--color-sidebar-active-bg)',
              color: 'var(--color-sidebar-ink-muted)',
            }}
          >
            <span>© 2026 Mt. Zion Memorial Park – Rosales. All rights reserved.</span>
            <span>Brgy. Palakipak, Rosales, Pangasinan · Open Daily 7:00 AM – 6:00 PM</span>
          </div>
        </div>
      </footer>
    </section>
  )
}
