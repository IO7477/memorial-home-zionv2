import { Check, Copy, Crosshair, RotateCcw, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  LOT_TIERS,
  LOT_TYPES,
  type CoordinatePair,
  type LotTier,
  type LotType,
} from '../../types/schemas'
import {
  buildLotBlockFromDraft,
  getSlotsForGrid,
  GRID_PRESETS,
  type BlockPickerDraft,
  type GridPresetId,
} from './blockPickerConfig'

interface BlockCoordinatePickerProps {
  open: boolean
  sectionId: string
  corners: CoordinatePair[]
  draft: BlockPickerDraft
  previewLotCount: number
  onChangeDraft: (next: BlockPickerDraft) => void
  onUndoCorner: () => void
  onClearCorners: () => void
  onClose: () => void
}

const CORNER_LABELS = ['1: TL', '2: TR', '3: BR', '4: BL'] as const

export function BlockCoordinatePicker({
  open,
  sectionId,
  corners,
  draft,
  previewLotCount,
  onChangeDraft,
  onUndoCorner,
  onClearCorners,
  onClose,
}: BlockCoordinatePickerProps) {
  const [copied, setCopied] = useState(false)

  if (!open || typeof document === 'undefined') {
    return null
  }

  const allGridSlots = getSlotsForGrid(draft.gridRows, draft.gridCols)
  const activeSet = new Set(draft.activeSlots)
  const candidateBlock = buildLotBlockFromDraft(sectionId, corners, draft)

  function handlePresetChange(presetId: GridPresetId) {
    const preset = GRID_PRESETS.find((p) => p.id === presetId)
    if (!preset) return

    onChangeDraft({
      ...draft,
      presetId: preset.id,
      gridRows: preset.gridRows,
      gridCols: preset.gridCols,
      activeSlots: getSlotsForGrid(preset.gridRows, preset.gridCols),
      defaultType: preset.defaultType,
      defaultPrice: preset.defaultPrice,
      dimensions: preset.dimensions,
    })
  }

  function handleToggleSlot(letter: string) {
    const nextSlots = activeSet.has(letter)
      ? draft.activeSlots.filter((s) => s !== letter)
      : allGridSlots.filter((s) => s === letter || activeSet.has(s))

    onChangeDraft({
      ...draft,
      activeSlots: nextSlots,
    })
  }

  async function handleCopyJson() {
    if (!candidateBlock) return
    const json = JSON.stringify(candidateBlock, null, 2)
    await navigator.clipboard.writeText(json)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2200)
  }

  return createPortal(
    <aside
      aria-label="Developer Block Coordinate Picker"
      className="fixed right-4 top-20 bottom-20 z-[1150] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border shadow-xl overflow-hidden"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-brand-accent)',
        color: 'var(--color-ink-primary)',
      }}
    >
      <div
        className="flex items-center justify-between gap-2 border-b px-4 py-3"
        style={{
          backgroundColor: 'var(--color-brand-accent-soft)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Crosshair
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--color-brand-primary)' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-wider truncate">
              Dev Block Picker
            </h2>
            <p className="text-[11px] truncate" style={{ color: 'var(--color-ink-secondary)' }}>
              Click map to drop 4 corners (drag pins to fine-tune)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Block Picker"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-white cursor-pointer"
          style={{
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* 4-Corner Coordinates */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
              Block Corners ({corners.length}/4)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={corners.length === 0}
                onClick={onUndoCorner}
                className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer disabled:opacity-45"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                disabled={corners.length === 0}
                onClick={onClearCorners}
                className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer disabled:opacity-45"
                style={{
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-status-maintenance)',
                }}
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {CORNER_LABELS.map((label, idx) => {
              const coord = corners[idx]
              return (
                <div
                  key={label}
                  className="rounded-lg border px-2.5 py-1.5"
                  style={{
                    backgroundColor: coord
                      ? 'var(--color-surface-subtle)'
                      : 'var(--color-surface-canvas)',
                    borderColor: coord ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)',
                  }}
                >
                  <span className="block text-[10px] font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                    {label}
                  </span>
                  <span
                    className="block text-[11px] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {coord ? `[${coord[0]}, ${coord[1]}]` : 'Click map…'}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        {/* Block Metadata */}
        <section className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="bp-code" className="block font-medium mb-1">
                Block Code
              </label>
              <input
                id="bp-code"
                type="text"
                value={draft.blockCode}
                onChange={(e) => onChangeDraft({ ...draft, blockCode: e.target.value })}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            </div>

            <div>
              <label htmlFor="bp-preset" className="block font-medium mb-1">
                Grid Preset
              </label>
              <select
                id="bp-preset"
                value={draft.presetId}
                onChange={(e) => handlePresetChange(e.target.value as GridPresetId)}
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                {GRID_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="bp-type" className="block font-medium mb-1">
                Default Type
              </label>
              <select
                id="bp-type"
                value={draft.defaultType}
                onChange={(e) =>
                  onChangeDraft({ ...draft, defaultType: e.target.value as LotType })
                }
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                {LOT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bp-tier" className="block font-medium mb-1">
                Default Tier
              </label>
              <select
                id="bp-tier"
                value={draft.defaultTier}
                onChange={(e) =>
                  onChangeDraft({ ...draft, defaultTier: e.target.value as LotTier })
                }
                className="w-full rounded-lg border px-2 py-1.5 text-xs outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                {LOT_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="bp-price" className="block font-medium mb-1">
                Default Price (PHP)
              </label>
              <input
                id="bp-price"
                type="number"
                step={1000}
                min={0}
                value={draft.defaultPrice}
                onChange={(e) =>
                  onChangeDraft({ ...draft, defaultPrice: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            </div>

            <div>
              <label htmlFor="bp-dim" className="block font-medium mb-1">
                Dimensions
              </label>
              <input
                id="bp-dim"
                type="text"
                value={draft.dimensions}
                onChange={(e) => onChangeDraft({ ...draft, dimensions: e.target.value })}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            </div>
          </div>
        </section>

        {/* Active Slots Grid */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
              Active Slots ({draft.activeSlots.length}/{allGridSlots.length})
            </span>
            <button
              type="button"
              onClick={() => onChangeDraft({ ...draft, activeSlots: allGridSlots })}
              className="text-[11px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              Select All
            </button>
          </div>

          <div
            className="grid gap-1 rounded-xl border p-2"
            style={{
              gridTemplateColumns: `repeat(${draft.gridCols}, minmax(0, 1fr))`,
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {allGridSlots.map((slot) => {
              const active = activeSet.has(slot)
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleToggleSlot(slot)}
                  aria-pressed={active}
                  className="rounded py-1 text-[10px] font-semibold transition-colors cursor-pointer"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: active ? 'var(--color-brand-primary)' : '#FFFFFF',
                    color: active ? '#FFFFFF' : 'var(--color-ink-secondary)',
                    border: `1px solid ${active ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)'}`,
                  }}
                >
                  {slot}
                </button>
              )
            })}
          </div>
        </section>
      </div>

      {/* Footer: Live Preview Status & Copy JSON */}
      <div
        className="border-t p-3.5 space-y-2"
        style={{
          borderColor: 'var(--color-border-subtle)',
          backgroundColor: 'var(--color-surface-canvas)',
        }}
      >
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--color-ink-secondary)' }}>Live Gold Preview</span>
          <span className="font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
            {corners.length === 4 ? `${previewLotCount} lots generated` : 'Needs 4 corners'}
          </span>
        </div>

        <button
          type="button"
          disabled={!candidateBlock}
          onClick={() => void handleCopyJson()}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-45"
          style={{
            backgroundColor: copied ? 'var(--color-status-available)' : 'var(--color-brand-primary)',
          }}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied LotBlock JSON!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy LotBlock JSON</span>
            </>
          )}
        </button>
      </div>
    </aside>,
    document.body,
  )
}
