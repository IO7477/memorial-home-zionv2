import { ArrowRight } from 'lucide-react'
import { Link, Outlet, useSearchParams } from 'react-router-dom'

type CustomerNavSlide = 'home' | 'map' | 'packages'

const NAV_ITEMS: ReadonlyArray<{
  key: CustomerNavSlide
  label: string
  to: string
}> = [
  { key: 'home', label: 'Home', to: '/?slide=home' },
  { key: 'map', label: 'Interactive Map', to: '/?slide=map' },
  { key: 'packages', label: 'Packages', to: '/?slide=packages' },
]

export function AppShellCustomer() {
  const [searchParams] = useSearchParams()
  const rawSlide = searchParams.get('slide')
  const activeNavKey: CustomerNavSlide =
    rawSlide === 'map' ? 'map' : rawSlide === 'packages' ? 'packages' : 'home'

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--color-surface-canvas)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <header
        className="sticky top-0 z-30 h-[72px] shrink-0 border-b backdrop-blur-sm"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-20">
          {/* Left: Botanical Logo/Mark + Title */}
          <Link to="/?slide=home" className="flex items-center gap-2.5 min-w-0 group">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border-subtle)',
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path
                  d="M19 5c-5.5.5-9.5 3.5-11.5 9.5C11.5 14 15.5 11.5 19 5Z"
                  fill="#2E5E4E"
                />
                <path
                  d="M7.5 14.5C6.5 17 5 19 5 19"
                  stroke="#C5A059"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="15.5" cy="8.5" r="2" fill="#C5A059" />
              </svg>
            </span>
            <span
              className="truncate text-base sm:text-[19px] font-semibold tracking-tight"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              Memorial Home Zion
            </span>
          </Link>

          {/* Center: Strictly 3 links (Home, Interactive Map, Packages) */}
          <nav
            className="flex items-center gap-4 sm:gap-8"
            aria-label="Customer Navigation"
          >
            {NAV_ITEMS.map(({ key, label, to }) => {
              const isActive = activeNavKey === key
              return (
                <Link
                  key={key}
                  to={to}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative py-2 text-xs sm:text-sm transition-colors whitespace-nowrap"
                  style={{
                    fontWeight: isActive ? 600 : 500,
                    color: isActive
                      ? 'var(--color-brand-primary)'
                      : 'var(--color-ink-secondary)',
                  }}
                >
                  {label}
                  {isActive && (
                    <span
                      className="absolute inset-x-1 -bottom-0.5 h-[2px] rounded-full"
                      style={{ backgroundColor: 'var(--color-brand-accent)' }}
                      aria-hidden="true"
                    />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right: Staff Portal Link */}
          <Link
            to="/staff/login"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-xs sm:text-[13px] font-medium transition-colors hover:bg-[#E6EFEA]/60"
            style={{
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
              backgroundColor: 'var(--color-surface-card)',
            }}
          >
            <span>Staff Portal</span>
            <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="w-full flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
