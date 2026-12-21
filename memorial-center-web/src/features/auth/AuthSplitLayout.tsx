import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface AuthSplitLayoutProps {
  children: ReactNode
}

function ZionMark({ size = 48 }: { size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
      style={{
        width: size,
        height: size,
        backgroundColor: 'var(--color-sidebar-surface)',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M19 5c-5.5.5-9.5 3.5-11.5 9.5C11.5 14 15.5 11.5 19 5Z"
          style={{ fill: 'var(--color-ink-inverse)' }}
        />
        <path
          d="M7.5 14.5C6.5 17 5 19 5 19"
          style={{ stroke: 'var(--color-brand-accent)' }}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="15.5" cy="8.5" r="2.2" style={{ fill: 'var(--color-brand-accent)' }} />
      </svg>
    </span>
  )
}

export function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div
      className="flex min-h-screen flex-col lg:flex-row"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      {/* Mobile compact brand header */}
      <header
        className="flex flex-col gap-3 px-6 py-7 lg:hidden"
        style={{
          backgroundColor: 'var(--color-brand-primary)',
          color: 'var(--color-ink-inverse)',
        }}
      >
        <Link to="/" className="flex items-center gap-3">
          <ZionMark size={40} />
          <div className="min-w-0">
            <span
              className="block text-display-s leading-tight"
              style={{ color: 'var(--color-ink-inverse)' }}
            >
              Mt. Zion Memorial Park
            </span>
            <span
              className="block text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-brand-accent)' }}
            >
              Rosales · Pangasinan
            </span>
          </div>
        </Link>
        <p
          className="text-body-s opacity-85"
          style={{ color: 'var(--color-ink-inverse)' }}
        >
          A place of peace, kept with care.
        </p>
      </header>

      {/* Desktop Forest Green brand panel */}
      <aside
        className="hidden lg:flex lg:w-[620px] xl:w-[44%] max-w-[680px] shrink-0 flex-col justify-between px-16 py-14"
        style={{
          backgroundColor: 'var(--color-brand-primary)',
          color: 'var(--color-ink-inverse)',
        }}
      >
        <Link to="/" className="flex items-center gap-3 w-fit">
          <ZionMark size={48} />
          <div>
            <span
              className="block text-[20px] leading-6 font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-inverse)',
              }}
            >
              Mt. Zion Memorial Park
            </span>
            <span
              className="block text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-brand-accent)' }}
            >
              Rosales · Pangasinan
            </span>
          </div>
        </Link>

        <div className="space-y-4">
          <h2
            className="text-[48px] xl:text-[52px] leading-[1.1] font-normal"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-inverse)',
            }}
          >
            A place of peace,
            <br />
            kept with care.
          </h2>
          <p
            className="max-w-[440px] text-[16px] leading-[1.5] opacity-85"
            style={{ color: 'var(--color-ink-inverse)' }}
          >
            Manage lots, payments and records for the park — or check on your
            family’s lot and payment schedule.
          </p>
        </div>

        <dl className="flex flex-wrap gap-10">
          <div>
            <dd
              className="text-[20px] font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-brand-accent)',
              }}
            >
              47,001 sqm
            </dd>
            <dt
              className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75"
              style={{ color: 'var(--color-ink-inverse)' }}
            >
              Phase 1
            </dt>
          </div>
          <div>
            <dd
              className="text-[20px] font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-brand-accent)',
              }}
            >
              37,382 sqm
            </dd>
            <dt
              className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75"
              style={{ color: 'var(--color-ink-inverse)' }}
            >
              Phase 2
            </dt>
          </div>
          <div>
            <dd
              className="text-[20px] font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-brand-accent)',
              }}
            >
              17 sections
            </dd>
            <dt
              className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75"
              style={{ color: 'var(--color-ink-inverse)' }}
            >
              Lawns
            </dt>
          </div>
        </dl>
      </aside>

      {/* Form side */}
      <main className="flex flex-1 flex-col items-center justify-between px-6 pt-8 pb-8 lg:pt-10">
        <div className="hidden lg:block h-4 w-full" aria-hidden="true" />

        <div className="w-full max-w-[380px] py-6 lg:py-0">{children}</div>

        <footer
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-caption"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          <span>© 2026 Mt. Zion Memorial Park</span>
          <Link to="/?slide=visit" className="font-medium hover:underline">
            Privacy
          </Link>
          <Link to="/?slide=visit" className="font-medium hover:underline">
            Contact the office
          </Link>
        </footer>
      </main>
    </div>
  )
}
