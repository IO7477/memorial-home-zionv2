import L from 'leaflet'
import { useEffect, useMemo, useState } from 'react'
import type { CoordinatePair } from '../../types/schemas'
import { BlockCoordinatePicker } from './BlockCoordinatePicker'
import {
  buildLotBlockFromDraft,
  createDefaultBlockDraft,
  type BlockPickerDraft,
} from './blockPickerConfig'
import { generateLotsFromBlock } from './geometry'

interface BlueprintPickerControllerProps {
  map: L.Map | null
  sectionId: string
  sectionName: string
  onClose: () => void
}

const PIN_SHORT_LABELS = ['1 TL', '2 TR', '3 BR', '4 BL'] as const

function roundOneDecimal(val: number): number {
  return Math.round(val * 10) / 10
}

export function BlueprintPickerController({
  map,
  sectionId,
  sectionName,
  onClose,
}: BlueprintPickerControllerProps) {
  const [corners, setCorners] = useState<CoordinatePair[]>([])
  const [draft, setDraft] = useState<BlockPickerDraft>(() =>
    createDefaultBlockDraft(sectionId),
  )

  const previewLots = useMemo(() => {
    const candidate = buildLotBlockFromDraft(sectionId, corners, draft)
    if (!candidate) return []
    return generateLotsFromBlock(candidate, sectionName)
  }, [sectionId, sectionName, corners, draft])

  // Attach map click listener to drop numbered 4-corner pins
  useEffect(() => {
    if (!map) return

    const container = map.getContainer()
    const prevCursor = container.style.cursor
    container.style.cursor = 'crosshair'

    function handleMapClick(event: L.LeafletMouseEvent) {
      const nextCoord: CoordinatePair = [
        roundOneDecimal(event.latlng.lat),
        roundOneDecimal(event.latlng.lng),
      ]
      setCorners((prev) => (prev.length >= 4 ? prev : [...prev, nextCoord]))
    }

    map.on('click', handleMapClick)

    return () => {
      container.style.cursor = prevCursor
      map.off('click', handleMapClick)
    }
  }, [map])

  // Render draggable corner pins, quad outline, and translucent gold preview lots
  useEffect(() => {
    if (!map) return

    const layer = L.layerGroup().addTo(map)

    if (corners.length >= 2) {
      const linePoints =
        corners.length === 4 ? [...corners, corners[0]] : corners
      L.polyline(linePoints, {
        color: '#C5A059',
        weight: 2,
        dashArray: '5, 5',
        interactive: false,
      }).addTo(layer)
    }

    for (const lot of previewLots) {
      L.polygon(lot.polygonCoords, {
        color: '#C5A059',
        fillColor: '#C5A059',
        fillOpacity: 0.34,
        weight: 1.8,
        interactive: false,
      })
        .bindTooltip(lot.code, { direction: 'top', sticky: true })
        .addTo(layer)
    }

    corners.forEach((coord, index) => {
      const marker = L.marker(coord, {
        draggable: true,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [44, 24],
          iconAnchor: [22, 12],
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:24px;border-radius:9999px;background:#2E5E4E;color:#FFFFFF;border:2px solid #C5A059;font-family:var(--font-mono);font-size:10px;font-weight:700;box-shadow:0 2px 5px rgba(0,0,0,0.28);cursor:grab;">${PIN_SHORT_LABELS[index]}</div>`,
        }),
      })

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        const updatedCoord: CoordinatePair = [
          roundOneDecimal(pos.lat),
          roundOneDecimal(pos.lng),
        ]
        setCorners((prev) =>
          prev.map((item, idx) => (idx === index ? updatedCoord : item)),
        )
      })

      marker.addTo(layer)
    })

    return () => {
      layer.clearLayers()
      layer.remove()
    }
  }, [map, corners, previewLots])

  return (
    <BlockCoordinatePicker
      open
      sectionId={sectionId}
      corners={corners}
      draft={draft}
      previewLotCount={previewLots.length}
      onChangeDraft={setDraft}
      onUndoCorner={() => setCorners((prev) => prev.slice(0, -1))}
      onClearCorners={() => setCorners([])}
      onClose={onClose}
    />
  )
}
