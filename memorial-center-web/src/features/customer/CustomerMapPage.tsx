import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import { ArrowLeft, Calendar, CheckCircle2, Flower2, Info } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { deceasedService } from '../../services/deceasedService'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { DeceasedRecord, Inquiry, Lot } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { BlueprintMap } from '../map/BlueprintMap'
import { ParkOverviewMap } from '../map/ParkOverviewMap'
import { InquiryHoldForm } from './InquiryHoldForm'

export function CustomerMapPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const sectionParam = searchParams.get('section')
  const highlightedLotId = searchParams.get('lot')

  const [submittedByLot, setSubmittedByLot] = useState<Record<string, Inquiry>>({})
  const level2Ref = useRef<HTMLDivElement | null>(null)

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const allLotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
    enabled: Boolean(highlightedLotId) && !sectionParam,
  })

  const { data: deceasedRecords = [] } = useQuery({
    queryKey: ['deceased'],
    queryFn: () => deceasedService.getAll(),
  })

  const activeSectionId = useMemo(() => {
    if (sectionParam) return sectionParam
    if (highlightedLotId && allLotsQuery.data) {
      return allLotsQuery.data.find((l) => l.id === highlightedLotId)?.sectionId ?? null
    }
    return null
  }, [sectionParam, highlightedLotId, allLotsQuery.data])

  const activeSection = useMemo(
    () => (sectionsQuery.data ?? []).find((s) => s.id === activeSectionId) ?? null,
    [sectionsQuery.data, activeSectionId],
  )

  useEffect(() => {
    const el = level2Ref.current
    if (!activeSectionId || !el || prefersReducedMotion()) return

    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 300,
      ease: 'outCubic',
    })

    return () => {
      anim.revert()
    }
  }, [activeSectionId])

  const deceasedByLotId = useMemo(() => {
    const map = new Map<string, DeceasedRecord>()
    for (const record of deceasedRecords) {
      map.set(record.lotId, record)
    }
    return map
  }, [deceasedRecords])

  function renderInspectorFooter(lot: Lot) {
    const submitted = submittedByLot[lot.id]

    if (submitted) {
      return (
        <div
          role="status"
          className="rounded-xl border p-4 space-y-2"
          style={{
            backgroundColor: '#E8F4EE',
            borderColor: '#B8DEC9',
            color: 'var(--color-ink-primary)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-status-available)' }}
              aria-hidden="true"
            />
            <span className="text-sm font-semibold">
              {submitted.type === 'Hold Request'
                ? 'Lot Hold Request Submitted'
                : 'Inquiry Submitted'}
            </span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
            Thank you, {submitted.customerName}. Our family concierge team will reach out shortly.
          </p>
          <div
            className="rounded-lg border bg-white px-3 py-2 text-xs"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <span style={{ color: 'var(--color-ink-secondary)' }}>Reference ID: </span>
            <span
              className="font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {submitted.id}
            </span>
          </div>
        </div>
      )
    }

    if (lot.status === 'Available') {
      return (
        <InquiryHoldForm
          key={lot.id}
          lot={lot}
          onSubmitted={(inquiry) =>
            setSubmittedByLot((prev) => ({
              ...prev,
              [lot.id]: inquiry,
            }))
          }
        />
      )
    }

    const deceased = lot.status === 'Occupied' ? deceasedByLotId.get(lot.id) : undefined

    return (
      <div className="space-y-3">
        {deceased && (
          <div
            className="rounded-xl border p-4 space-y-2"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <div
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Resting Place Record</span>
            </div>
            <p
              className="text-base font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              {deceased.fullName}
            </p>
            <p
              className="flex items-center gap-1.5 text-xs"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {deceased.birthDate} – {deceased.deathDate} · Interred {deceased.intermentDate}
              </span>
            </p>
          </div>
        )}

        <div
          className="flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lot.status === 'Reserved'
              ? 'This plot currently has an active reservation hold. Please select an Available plot (green) to submit an inquiry.'
              : 'This plot is currently unavailable for new inquiries. Please explore nearby Available plots highlighted in green.'}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Customer Portal
          </span>
          <h1
            className="mt-1 text-2xl sm:text-3xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {activeSection ? activeSection.name : 'Mt. Zion Memorial Park — Rosales'}
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            {activeSection
              ? `${activeSection.category} · ${activeSection.pageRef} — Select any plot to inspect availability, pricing, or submit an inquiry.`
              : 'Explore the park overview and select a digitized section to inspect individual plots.'}
          </p>
        </div>

        {activeSectionId && (
          <div className="flex items-center gap-2">
            {activeSection && (
              <span
                className="rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-brand-accent-soft)',
                  borderColor: 'var(--color-brand-accent)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                {activeSection.pageRef}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Park Overview</span>
            </button>
          </div>
        )}
      </header>

      {activeSectionId ? (
        <div ref={level2Ref}>
          <BlueprintMap
            key={activeSectionId}
            mode="customer"
            sectionId={activeSectionId}
            sectionTitle={activeSection?.name}
            blueprintImageUrl={activeSection?.blueprintImageUrl}
            highlightedLotId={highlightedLotId}
            renderInspectorFooter={renderInspectorFooter}
          />
        </div>
      ) : (
        <ParkOverviewMap
          mode="customer"
          onSelectSection={(sectionId) => setSearchParams({ section: sectionId })}
        />
      )}
    </div>
  )
}
