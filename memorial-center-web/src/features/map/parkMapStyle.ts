/**
 * MapLibre style for the park map: the site plan (grid, lawns, roads, road names) as vector
 * layers, plus empty sources the component fills for sections, blocks and lots.
 */
import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  Map as MapLibreMap,
  StyleSpecification,
} from 'maplibre-gl'
import {
  buildCenterlines,
  buildGrid,
  buildBuildingOutlines,
  buildGate,
  buildPathwalks,
  buildPropertyLine,
  buildRoadLabels,
  buildRoads,
  buildRoundabout,
  buildSite,
  buildSiteLabels,
  buildStreetOutline,
  EMPTY_COLLECTION,
} from './parkMapGeo'

export const FONT_REGULAR = ['Noto Sans Regular']
export const FONT_MEDIUM = ['Noto Sans Medium']
export const FONT_ITALIC = ['Noto Sans Italic']

/** Site-plan text keeps its printed size relative to the plan, like the SVG it replaces. */
/**
 * Road names keep a fixed screen size, like street names on any web map. (A zoom-dependent size
 * would be laid out at the next zoom level's size and no longer fit along the shorter roads.)
 */
const ROAD_TEXT_SIZE: ExpressionSpecification = ['case', ['get', 'highway'], 7.5, 6.2]

function glyphsUrl(): string {
  const base = new URL(import.meta.env.BASE_URL ?? '/', window.location.href).href
  return `${base}map-fonts/{fontstack}/{range}.pbf`
}

/** Feature-state flag helper: ['boolean', ['feature-state', name], false]. */
export function state(name: string): ExpressionSpecification {
  return ['boolean', ['feature-state', name], false]
}

function num(name: string, fallback: number): ExpressionSpecification {
  return ['coalesce', ['to-number', ['feature-state', name], fallback], fallback]
}

const SECTION_FILL: ExpressionSpecification = [
  'case',
  ['!', ['get', 'digitized']],
  '#64748B',
  '#2E7D5B',
]

/** Lot / block style properties are precomputed per feature from getLotPolygonStyle. */
const LOT_DASHES: Array<{ key: string; dash: number[] | null }> = [
  { key: 'solid', dash: null },
  { key: 'reserved', dash: [3.2, 2.6] },
  { key: 'occupied', dash: [5, 1.9, 1.25, 1.9] },
  { key: 'maintenance', dash: [1, 2] },
  { key: 'unavailable', dash: [2.8, 2.8] },
]

function lotOutlineLayers(source: string, prefix: string, minzoom?: number): LayerSpecification[] {
  return LOT_DASHES.map(({ key, dash }) => {
    const filter: FilterSpecification = ['==', ['get', 'dash'], key]
    const layer: LayerSpecification = {
      id: `${prefix}-line-${key}`,
      type: 'line',
      source,
      filter,
      ...(minzoom === undefined ? {} : { minzoom }),
      paint: {
        'line-color': ['case', state('selected'), '#C5A059', state('hover'), '#C5A059', ['get', 'stroke']],
        'line-width': [
          'case',
          state('selected'),
          3.5,
          state('hover'),
          2.6,
          ['any', state('dimmed'), state('neighbor')],
          1,
          ['get', 'weight'],
        ],
        'line-opacity': [
          '*',
          num('reveal', 1),
          ['case', state('selected'), 1, state('dimmed'), 0.22, state('neighbor'), 0.42, 0.92],
        ],
        ...(dash ? { 'line-dasharray': dash } : {}),
      },
    }
    return layer
  })
}

export function createParkStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: glyphsUrl(),
    sources: {
      grid: { type: 'geojson', data: buildGrid() },
      site: { type: 'geojson', data: buildSite() },
      'property-line': { type: 'geojson', data: buildPropertyLine() },
      roads: { type: 'geojson', data: buildRoads() },
      'street-outline': { type: 'geojson', data: buildStreetOutline() },
      pathwalks: { type: 'geojson', data: buildPathwalks() },
      centerlines: { type: 'geojson', data: buildCenterlines() },
      'building-outlines': { type: 'geojson', data: buildBuildingOutlines() },
      gate: { type: 'geojson', data: buildGate() },
      // maxzoom 9: the whole plan is one tile, so each road name keeps its full line for placement.
      'road-labels': { type: 'geojson', data: buildRoadLabels(), maxzoom: 9 },
      roundabout: { type: 'geojson', data: buildRoundabout() },
      'site-labels': { type: 'geojson', data: buildSiteLabels() },
      sections: { type: 'geojson', data: EMPTY_COLLECTION },
      blocks: { type: 'geojson', data: EMPTY_COLLECTION },
      'block-labels': { type: 'geojson', data: EMPTY_COLLECTION },
      lots: { type: 'geojson', data: EMPTY_COLLECTION },
      'lot-points': { type: 'geojson', data: EMPTY_COLLECTION },
      pulse: { type: 'geojson', data: EMPTY_COLLECTION },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#EEF3F0' } },
      { id: 'paper', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'paper'], paint: { 'fill-color': '#F5F8F6' } },
      {
        id: 'grid-minor',
        type: 'line',
        source: 'grid',
        filter: ['!', ['get', 'major']],
        minzoom: 10.2,
        paint: { 'line-color': '#E4EBE7', 'line-width': 0.5 },
      },
      { id: 'grid-major', type: 'line', source: 'grid', filter: ['get', 'major'], paint: { 'line-color': '#D6E0DA', 'line-width': 0.8 } },
      {
        id: 'trees',
        type: 'fill',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'tree'],
        paint: { 'fill-color': '#DDE8E1', 'fill-outline-color': '#C3D4C9', 'fill-opacity': 0.9 },
      },
      { id: 'ground', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'ground'], paint: { 'fill-color': '#EAF1EC' } },
      {
        id: 'ground-edge',
        type: 'line',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'ground'],
        paint: { 'line-color': '#8FA398', 'line-width': 1.1 },
      },
      { id: 'lawns', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'lawn'], paint: { 'fill-color': '#E1EBE4' } },
      { id: 'lawns-dots', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'lawn'], paint: { 'fill-pattern': 'lawn-dots' } },
      {
        id: 'lawns-edge',
        type: 'line',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'lawn'],
        paint: { 'line-color': '#BCCDC3', 'line-width': 0.7 },
      },
      { id: 'utility', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'utility'], paint: { 'fill-pattern': 'hatch-fine' } },
      { id: 'reserve', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'reserve'], paint: { 'fill-color': '#E6ECE8' } },
      {
        id: 'reserve-hatch',
        type: 'fill',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'reserve'],
        paint: { 'fill-pattern': 'hatch', 'fill-opacity': 0.55 },
      },
      {
        id: 'reserve-edge',
        type: 'line',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'reserve'],
        paint: { 'line-color': '#8FA398', 'line-width': 0.9, 'line-dasharray': [6, 3] },
      },
      // Sections (overview lawns). fill-opacity and outline react to hover and the drill-down level.
      {
        id: 'sections-fill',
        type: 'fill',
        source: 'sections',
        paint: {
          'fill-color': ['case', state('hover'), ['case', ['get', 'digitized'], '#2E7D5B', '#64748B'], SECTION_FILL],
          'fill-opacity': [
            '*',
            num('reveal', 1),
            [
              'case',
              state('active'),
              0,
              state('context'),
              ['case', state('hover'), 0.22, 0.08],
              ['!', ['get', 'digitized']],
              ['case', state('hover'), 0.18, 0.14],
              ['case', state('hover'), 0.42, 0.26],
            ],
          ],
        },
      },
      {
        id: 'sections-line',
        type: 'line',
        source: 'sections',
        paint: {
          'line-color': [
            'case',
            state('active'),
            '#2E5E4E',
            ['all', state('hover'), ['get', 'digitized']],
            '#C5A059',
            state('context'),
            ['case', ['get', 'digitized'], '#527366', '#94A3B8'],
            ['case', ['get', 'digitized'], '#2E5E4E', '#64748B'],
          ],
          'line-width': [
            'case',
            state('active'),
            2.2,
            ['all', state('hover'), ['get', 'digitized']],
            ['case', state('context'), 2.4, 3.5],
            state('context'),
            1.2,
            ['case', ['get', 'digitized'], 2.5, 1.4],
          ],
          'line-opacity': [
            '*',
            num('reveal', 1),
            ['case', state('active'), 0.85, state('context'), 0.45, ['case', ['get', 'digitized'], 0.95, 0.72]],
          ],
        },
      },
      { id: 'pads', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'pad'], paint: { 'fill-color': '#FFFFFF' } },
      {
        id: 'pads-edge',
        type: 'line',
        source: 'site',
        filter: ['==', ['get', 'kind'], 'pad'],
        paint: { 'line-color': '#BAC6BF', 'line-width': 0.9 },
      },
      { id: 'buildings', type: 'fill', source: 'site', filter: ['==', ['get', 'kind'], 'building'], paint: { 'fill-color': '#F6EFE0' } },
      {
        id: 'buildings-edge',
        type: 'line',
        source: 'building-outlines',
        layout: { 'line-join': 'round' },
        paint: { 'line-color': '#C5A059', 'line-width': 0.9 },
      },
      {
        id: 'property-line',
        type: 'line',
        source: 'property-line',
        paint: { 'line-color': '#5E7266', 'line-width': 0.9, 'line-dasharray': [14, 3, 2, 3] },
      },
      {
        id: 'roads',
        type: 'fill',
        source: 'roads',
        paint: {
          'fill-color': [
            'case',
            ['get', 'highway'],
            ['case', state('hover'), '#4F5B67', '#5D6A77'],
            ['case', state('hover'), '#7A868E', '#8C979E'],
          ],
          'fill-antialias': true,
        },
      },
      { id: 'street-outline', type: 'line', source: 'street-outline', paint: { 'line-color': '#5F6B73', 'line-width': 0.9 } },
      { id: 'pathwalks', type: 'fill', source: 'pathwalks', paint: { 'fill-color': '#FBFCFB' } },
      { id: 'pathwalks-edge', type: 'line', source: 'pathwalks', paint: { 'line-color': '#AFBDB5', 'line-width': 0.6 } },
      {
        id: 'centerlines',
        type: 'line',
        source: 'centerlines',
        minzoom: 11.5,
        paint: { 'line-color': '#E9EEF1', 'line-width': 0.6, 'line-opacity': 0.85, 'line-dasharray': [11, 4, 2, 4] },
      },
      { id: 'gate', type: 'fill', source: 'gate', paint: { 'fill-color': '#FFFFFF' } },
      { id: 'gate-edge', type: 'line', source: 'gate', paint: { 'line-color': '#33404A', 'line-width': 0.9 } },
      {
        id: 'roundabout-ring',
        type: 'line',
        source: 'roundabout',
        filter: ['==', ['get', 'kind'], 'ring'],
        paint: { 'line-color': '#C5A059', 'line-width': 0.8 },
      },
      {
        id: 'roundabout-hub',
        type: 'circle',
        source: 'roundabout',
        filter: ['==', ['get', 'kind'], 'hub'],
        paint: {
          'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 10, 2, 13, 12],
          'circle-color': '#FFFFFF',
          'circle-stroke-color': '#C5A059',
          'circle-stroke-width': 1.2,
        },
      },
      {
        id: 'site-labels',
        type: 'symbol',
        source: 'site-labels',
        layout: {
          'text-field': ['get', 'text'],
          'text-font': FONT_ITALIC,
          'text-size': 9,
          'text-rotate': ['get', 'rotate'],
          'text-rotation-alignment': 'map',
          'text-letter-spacing': 0.08,
        },
        paint: { 'text-color': '#6B7C73' },
      },
      {
        id: 'road-labels',
        type: 'symbol',
        source: 'road-labels',
        layout: {
          'symbol-placement': 'line-center',
          'text-field': ['get', 'text'],
          'text-font': FONT_MEDIUM,
          'text-size': ROAD_TEXT_SIZE,
          'text-letter-spacing': ['case', ['get', 'highway'], 0.24, 0.1],
          'text-keep-upright': true,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
          'text-max-angle': 60,
        },
        paint: { 'text-color': ['case', ['get', 'highway'], '#F1F5F9', '#FFFFFF'] },
      },
      // Level 2: one footprint per block.
      {
        id: 'blocks-fill',
        type: 'fill',
        source: 'blocks',
        paint: {
          'fill-color': ['get', 'fill'],
          'fill-opacity': [
            '*',
            num('reveal', 1),
            ['case', state('hover'), 0.65, state('dimmed'), 0.1, ['get', 'fillOpacity']],
          ],
        },
      },
      ...lotOutlineLayers('blocks', 'blocks'),
      // Level 3: individual plots.
      {
        id: 'lots-fill',
        type: 'fill',
        source: 'lots',
        paint: {
          'fill-color': ['get', 'fill'],
          'fill-opacity': [
            '*',
            num('reveal', 1),
            [
              'case',
              state('selected'),
              0.65,
              state('hover'),
              0.6,
              state('dimmed'),
              ['case', ['get', 'available'], 0.1, 0.08],
              state('neighbor'),
              0.14,
              ['get', 'fillOpacity'],
            ],
          ],
        },
      },
      ...lotOutlineLayers('lots', 'lots'),
      {
        id: 'lot-trees',
        type: 'circle',
        source: 'lot-points',
        filter: ['get', 'hasTree'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 1.4, 15, 3.2],
          'circle-color': '#1B4332',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 0.75,
          'circle-opacity': ['case', ['any', state('dimmed'), state('neighbor')], 0.16, 0.92],
          'circle-stroke-opacity': ['case', ['any', state('dimmed'), state('neighbor')], 0.2, 0.95],
          'circle-translate': ['interpolate', ['linear'], ['zoom'], 13, ['literal', [3, -3]], 16, ['literal', [11, -11]]],
        },
      },
      {
        id: 'pulse-line',
        type: 'line',
        source: 'pulse',
        paint: { 'line-color': '#C5A059', 'line-width': 4, 'line-opacity': 0.95 },
      },
      {
        id: 'block-labels',
        type: 'symbol',
        source: 'block-labels',
        layout: {
          'text-field': ['format', ['get', 'code'], { 'font-scale': 1 }, '\n', {}, ['get', 'count'], { 'font-scale': 0.86 }],
          'text-font': FONT_MEDIUM,
          'text-size': ['interpolate', ['linear'], ['zoom'], 11.5, 7.5, 14, 10],
          'text-line-height': 1.15,
          'icon-image': 'label-box',
          'icon-text-fit': 'both',
          'icon-text-fit-padding': [1.5, 3.5, 1.5, 3.5],
          'text-allow-overlap': true,
          'icon-allow-overlap': true,
        },
        paint: {
          'text-color': '#1A1D20',
          'text-opacity': num('reveal', 1),
          'icon-opacity': num('reveal', 1),
        },
      },
      {
        id: 'lot-letters',
        type: 'symbol',
        source: 'lot-points',
        filter: ['get', 'labelled'],
        layout: {
          'text-field': ['get', 'slot'],
          'text-font': FONT_MEDIUM,
          'text-size': ['interpolate', ['linear'], ['zoom'], 13, 7, 16, 12],
          'text-allow-overlap': false,
          'text-padding': 0,
        },
        paint: {
          'text-color': 'rgba(26,29,32,0.88)',
          'text-halo-color': 'rgba(255,255,255,0.9)',
          'text-halo-width': 1,
        },
      },
    ],
  }
}

/** Layers whose features respond to pointer events, by drill-down level. */
export const SECTION_LAYERS = ['sections-fill']
export const BLOCK_LAYERS = ['blocks-fill']
export const LOT_LAYERS = ['lots-fill']
export const ROAD_LAYERS = ['roads']

/** Fill patterns and the block-label box, drawn on canvases at the screen's pixel ratio. */
export function addParkImages(map: MapLibreMap): void {
  const ratio = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1)))

  function tile(name: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
    if (map.hasImage(name)) return
    const canvas = document.createElement('canvas')
    canvas.width = size * ratio
    canvas.height = size * ratio
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    draw(ctx, size)
    map.addImage(name, ctx.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: ratio })
  }

  tile('lawn-dots', 7, (ctx) => {
    ctx.fillStyle = '#B9CCC1'
    ctx.beginPath()
    ctx.arc(3.5, 3.5, 0.6, 0, Math.PI * 2)
    ctx.fill()
  })

  const hatch = (strokeStyle: string, width: number) => (ctx: CanvasRenderingContext2D, s: number) => {
    ctx.strokeStyle = strokeStyle
    ctx.lineWidth = width
    for (const o of [-s, 0, s]) {
      ctx.beginPath()
      ctx.moveTo(o, s)
      ctx.lineTo(o + s, 0)
      ctx.stroke()
    }
  }
  tile('hatch', 6, hatch('#A3B3AA', 0.7))
  tile('hatch-fine', 4, hatch('#C4D0C9', 0.5))

  if (!map.hasImage('label-box')) {
    const w = 24
    const h = 16
    const r = 3.5
    const canvas = document.createElement('canvas')
    canvas.width = w * ratio
    canvas.height = h * ratio
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.scale(ratio, ratio)
      ctx.fillStyle = 'rgba(255,255,255,0.94)'
      ctx.strokeStyle = 'rgba(46,94,78,0.32)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect(0.5, 0.5, w - 1, h - 1, r)
      ctx.fill()
      ctx.stroke()
      map.addImage('label-box', ctx.getImageData(0, 0, canvas.width, canvas.height), {
        pixelRatio: ratio,
        stretchX: [[r * ratio + 1, (w - r) * ratio - 1]],
        stretchY: [[r * ratio + 1, (h - r) * ratio - 1]],
        content: [r * ratio, 2 * ratio, (w - r) * ratio, (h - 2) * ratio],
      })
    }
  }
}
