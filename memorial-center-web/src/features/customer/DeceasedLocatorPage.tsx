import { useQuery } from '@tanstack/react-query'
import Fuse from 'fuse.js'
import { Calendar, Compass, MapPin, RefreshCw, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deceasedService } from '../../services/deceasedService'
import { sectionService } from '../../services/sectionService'
import type { DeceasedRecord, ParkSection } from '../../types/schemas'

const SAMPLE_QUERIES = ['Bautista', 'Cruz', 'L0001-A', 'Memory Lawns 1'] as const
const EMPTY_SECTIONS: ParkSection[] = []

export function DeceasedLocatorPage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const {
    data: records = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['deceased'],
    queryFn: () => deceasedService.getAll(),
  })

  const { data: sections = EMPTY_SECTIONS } = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const sectionIdByName = useMemo(() => {
    const map = new Map<string, string>()
    for (const sec of sections) {
      map.set(sec.name, sec.id)
    }
    return map
  }, [sections])

  const fuse = useMemo(
    () =>
      new Fuse(records, {
        keys: ['fullName', 'lotCode', 'section', 'birthDate', 'deathDate'],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [records],
  )

  const trimmedQuery = query.trim()

  const results: DeceasedRecord[] = useMemo(() => {
    if (!trimmedQuery) return []
    return fuse.search(trimmedQuery).map((hit) => hit.item)
  }, [fuse, trimmedQuery])

  function handleOpenOnMap(record: DeceasedRecord) {
    const sectionId = sectionIdByName.get(record.section)
    if (sectionId) {
      navigate(
        `/map?section=${encodeURIComponent(sectionId)}&lot=${encodeURIComponent(record.lotId)}`,
      )
    } else {
      navigate(`/map?lot=${encodeURIComponent(record.lotId)}`)
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <span
          className="text-xs font-medium uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          Customer Portal
        </span>
        <h1
          className="text-2xl sm:text-3xl font-medium"
          style={{
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink-primary)',
          }}
        >
          Deceased & Memorial Locator
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
          Search by full name, section, date, or lot code to locate your loved one&apos;s resting
          place and view walking directions on the park blueprint.
        </p>
      </header>

      {/* Search Bar */}
      <div
        className="rounded-2xl border p-4 sm:p-5 shadow-xs"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <label htmlFor="deceased-search-input" className="sr-only">
          Search deceased records by name, lot code, or section
        </label>
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-5 w-5"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />
          <input
            id="deceased-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter a name, section, or lot code (e.g. Mateo Bautista or LA-B1-L01)"
            className="w-full rounded-xl border py-3 pl-11 pr-10 text-sm sm:text-base outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
          {trimmedQuery && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
            Try:
          </span>
          {SAMPLE_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setQuery(sample)}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
              }}
            >
              <div className="h-5 w-1/2 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-2 h-4 w-1/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          <p className="text-sm font-medium">
            Unable to load memorial locator directory at this moment.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: '#E9B9B5',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Empty Prompt State */}
      {!isLoading && !isError && !trimmedQuery && (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <Compass
            className="mx-auto h-9 w-9"
            style={{ color: 'var(--color-brand-accent)' }}
            aria-hidden="true"
          />
          <h2
            className="mt-3 text-xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Find a resting place
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Type a loved one&apos;s first or last name, section, or lot code above—or choose one of
            the quick searches to preview the locator.
          </p>
        </div>
      )}

      {/* No Results State */}
      {!isLoading && !isError && trimmedQuery && results.length === 0 && (
        <div
          role="status"
          className="rounded-2xl border p-8 text-center"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <p
            className="text-lg font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            No memorial records matched &ldquo;{trimmedQuery}&rdquo;
          </p>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Try searching by surname alone, section name (Lawn A or Lawn B), or lot code.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--color-brand-primary)' }}
          >
            <span>Clear Search</span>
          </button>
        </div>
      )}

      {/* Results State */}
      {!isLoading && !isError && trimmedQuery && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
            Showing {results.length} {results.length === 1 ? 'record' : 'records'}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((record) => (
              <button
                key={record.id}
                type="button"
                onClick={() => handleOpenOnMap(record)}
                className="group w-full rounded-2xl border p-5 text-left shadow-xs transition-all hover:shadow-md cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <h2
                    className="text-lg font-medium group-hover:underline"
                    style={{
                      fontFamily: 'var(--font-display)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    {record.fullName}
                  </h2>
                  <span
                    className="shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: 'var(--color-brand-accent-soft)',
                      borderColor: 'var(--color-brand-accent)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    {record.lotCode}
                  </span>
                </div>

                <div
                  className="mt-3 space-y-1.5 text-xs"
                  style={{ color: 'var(--color-ink-secondary)' }}
                >
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {record.birthDate} – {record.deathDate}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{record.section}</span>
                  </p>
                </div>

                <span
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>Locate on Park Map →</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
