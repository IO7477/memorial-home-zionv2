import type L from 'leaflet'
import type { Lot, LotStatus, LotTier, LotType } from '../../types/schemas'

export type MapMode = 'customer' | 'staff'

export type PriceRangeFilter = 'all' | 'under-100k' | '100k-250k' | 'above-250k'

export interface MapFilters {
  search: string
  type: 'All' | LotType
  status: string
  priceRange: PriceRangeFilter
  tier: 'All' | LotTier
  withTreesOnly: boolean
}

export const DEFAULT_MAP_FILTERS: MapFilters = {
  search: '',
  type: 'All',
  status: 'All',
  priceRange: 'all',
  tier: 'All',
  withTreesOnly: false,
}

export const MAP_BOUNDS: [[number, number], [number, number]] = [
  [0, 0],
  [800, 1000],
]

export const BLUEPRINT_IMAGE_URL = '/assets/blueprint.png'

const FALLBACK_BLUEPRINT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <rect width="1000" height="800" fill="#F3F7F4"/>
  <!-- Outer Botanical Border -->
  <rect x="16" y="16" width="968" height="768" rx="18" fill="none" stroke="#CBD8D1" stroke-width="2"/>

  <!-- Lawn A — Garden of Peace (Leaflet y: 446..754 -> SVG y: 46..354) -->
  <rect x="42" y="46" width="916" height="308" rx="14" fill="#E6EFEA" stroke="#C5D6CD" stroke-width="1.5"/>
  <rect x="52" y="192" width="896" height="16" rx="4" fill="#F6F8F7" stroke="#D8E0DC" stroke-width="1"/>

  <!-- Lawn B — Cypress Grove (Leaflet y: 46..354 -> SVG y: 446..754) -->
  <rect x="42" y="446" width="916" height="308" rx="14" fill="#E6EFEA" stroke="#C5D6CD" stroke-width="1.5"/>
  <rect x="52" y="592" width="896" height="16" rx="4" fill="#F6F8F7" stroke="#D8E0DC" stroke-width="1"/>

  <!-- Central Promenade & Spine Road (Leaflet y: 368..432 -> SVG y: 368..432) -->
  <rect x="28" y="368" width="944" height="64" rx="8" fill="#E4E9E6" stroke="#C8D2CD" stroke-width="1.5"/>
  <line x1="40" y1="400" x2="960" y2="400" stroke="#C5A059" stroke-width="1.5" stroke-dasharray="8 8" opacity="0.65"/>

  <!-- Reflection Plaza Center -->
  <circle cx="500" cy="400" r="28" fill="#FFFFFF" stroke="#C5A059" stroke-width="2"/>
  <circle cx="500" cy="400" r="14" fill="#E6EFEA" stroke="#2E5E4E" stroke-width="1.5"/>

  <!-- Chapel & Restroom Architectural Footprints -->
  <rect x="128" y="376" width="104" height="48" rx="6" fill="#FFFFFF" stroke="#2E5E4E" stroke-width="1.5"/>
  <rect x="774" y="380" width="92" height="40" rx="6" fill="#FFFFFF" stroke="#525B60" stroke-width="1.2"/>

  <!-- Entrance Drive & Parking Zone (Bottom, Leaflet y: 0..40 -> SVG y: 760..800) -->
  <rect x="110" y="762" width="140" height="28" rx="5" fill="#E4E9E6" stroke="#C8D2CD" stroke-width="1"/>
  <rect x="440" y="762" width="120" height="28" rx="5" fill="#F6EFE0" stroke="#C5A059" stroke-width="1.5"/>

  <!-- Vertical Park Walkways -->
  <line x1="500" y1="46" x2="500" y2="354" stroke="#D8E0DC" stroke-width="6"/>
  <line x1="500" y1="446" x2="500" y2="754" stroke="#D8E0DC" stroke-width="6"/>

  <!-- Botanical Tree Canopy Accents -->
  <g fill="#2E5E4E" opacity="0.16">
    <circle cx="32" cy="46" r="10"/><circle cx="968" cy="46" r="10"/>
    <circle cx="32" cy="354" r="10"/><circle cx="968" cy="354" r="10"/>
    <circle cx="32" cy="446" r="10"/><circle cx="968" cy="446" r="10"/>
    <circle cx="32" cy="754" r="10"/><circle cx="968" cy="754" r="10"/>
    <circle cx="320" cy="400" r="11"/><circle cx="680" cy="400" r="11"/>
  </g>
</svg>
`.trim()

export const FALLBACK_BLUEPRINT_SVG_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  FALLBACK_BLUEPRINT_SVG,
)}`

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Generates a clean, uncluttered architectural grid canvas for Level 2 section views
 * when a section blueprint PNG is not yet available.
 */
export function createSectionFallbackBlueprintUri(sectionTitle?: string): string {
  const safeTitle = escapeXml(sectionTitle?.trim() || 'Section Lot Blueprint')
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <pattern id="mhz-grid" width="50" height="50" patternUnits="userSpaceOnUse">
      <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#E6EEEA" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1000" height="800" fill="#F6F9F7"/>
  <rect x="24" y="24" width="952" height="752" rx="14" fill="url(#mhz-grid)" stroke="#C5D4CC" stroke-width="2"/>
  <rect x="34" y="34" width="932" height="732" rx="10" fill="none" stroke="#DCE5E0" stroke-width="1"/>
  <text x="500" y="758" font-family="Newsreader, Georgia, serif" font-size="16" font-weight="500" letter-spacing="1.2" fill="#2E5E4E" opacity="0.38" text-anchor="middle">${safeTitle}</text>
</svg>
`.trim()

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export interface MapMarkerConfig {
  id: string
  label: string
  coords: [number, number]
  variant: 'amenity' | 'section'
}

export const AMENITY_MARKERS: MapMarkerConfig[] = [
  { id: 'amenity-gate', label: 'Main Gate', coords: [24, 500], variant: 'amenity' },
  { id: 'amenity-parking', label: 'Parking', coords: [24, 180], variant: 'amenity' },
  { id: 'amenity-chapel', label: 'Chapel', coords: [400, 180], variant: 'amenity' },
  { id: 'amenity-restrooms', label: 'Restrooms', coords: [400, 820], variant: 'amenity' },
]

export const SECTION_LABELS: MapMarkerConfig[] = [
  {
    id: 'section-lawn-a',
    label: 'Lawn A — Garden of Peace',
    coords: [774, 500],
    variant: 'section',
  },
  {
    id: 'section-lawn-b',
    label: 'Lawn B — Cypress Grove',
    coords: [374, 500],
    variant: 'section',
  },
]

export function formatPhp(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function matchesPriceRange(price: number, range: PriceRangeFilter): boolean {
  switch (range) {
    case 'all':
      return true
    case 'under-100k':
      return price < 100000
    case '100k-250k':
      return price >= 100000 && price <= 250000
    case 'above-250k':
      return price > 250000
  }
}

export function filterLots(lots: Lot[], filters: MapFilters, mode: MapMode): Set<string> {
  const query = filters.search.trim().toLowerCase()
  const matched = new Set<string>()

  for (const lot of lots) {
    if (query && !lot.code.toLowerCase().includes(query)) {
      continue
    }
    if (filters.type !== 'All' && lot.type !== filters.type) {
      continue
    }
    if (filters.status !== 'All') {
      if (mode === 'customer') {
        if (filters.status === 'Available' && lot.status !== 'Available') continue
        if (filters.status === 'Not for Sale' && lot.status !== 'Not for Sale') continue
        if (
          filters.status === 'Unavailable' &&
          (lot.status === 'Available' || lot.status === 'Not for Sale')
        ) {
          continue
        }
      } else if (lot.status !== filters.status) {
        continue
      }
    }
    if (!matchesPriceRange(lot.price, filters.priceRange)) {
      continue
    }
    if (filters.tier !== 'All' && lot.tier !== filters.tier) {
      continue
    }
    if (filters.withTreesOnly && !lot.hasTree) {
      continue
    }
    matched.add(lot.id)
  }

  return matched
}

interface StatusStyleSpec {
  color: string
  fillColor: string
  dashArray?: string
  weight: number
}

export function getAvailableLotStyle(lot: Lot): StatusStyleSpec {
  if (lot.type === 'Family Estate') {
    return {
      fillColor: '#4D6B3C',
      color: '#324726',
      weight: 1.6,
    }
  }
  if (lot.type === 'Garden Lot') {
    return {
      fillColor: '#5C7C73',
      color: '#3E5750',
      weight: 1.6,
    }
  }
  if (lot.type === 'Columbarium Niche') {
    return {
      fillColor: '#A67C52',
      color: '#785736',
      weight: 1.6,
    }
  }

  switch (lot.tier) {
    case 'Special Premium':
      return {
        fillColor: '#C5A059',
        color: '#8F7032',
        weight: 1.6,
      }
    case 'Premium':
      return {
        fillColor: '#2B6E75',
        color: '#1D4F54',
        weight: 1.6,
      }
    case 'Regular':
    default:
      return {
        fillColor: '#3A7D5C',
        color: '#265940',
        weight: 1.5,
      }
  }
}

const NON_AVAILABLE_STAFF_STYLES: Record<Exclude<LotStatus, 'Available'>, StatusStyleSpec> = {
  Reserved: {
    fillColor: '#D9822B',
    color: '#B46218',
    dashArray: '6, 5',
    weight: 1.9,
  },
  Sold: {
    fillColor: '#3B6B9B',
    color: '#2B5178',
    weight: 1.8,
  },
  Occupied: {
    fillColor: '#94A3B8',
    color: '#64748B',
    dashArray: '8, 3, 2, 3',
    weight: 1.6,
  },
  Maintenance: {
    fillColor: '#B9382C',
    color: '#8F261D',
    dashArray: '2, 4',
    weight: 2,
  },
  'Not for Sale': {
    fillColor: '#14532D',
    color: '#D97706',
    dashArray: '5, 3',
    weight: 2.6,
  },
}

const CUSTOMER_UNAVAILABLE_STYLE: StatusStyleSpec = {
  fillColor: '#94A3B8',
  color: '#64748B',
  dashArray: '4, 4',
  weight: 1.4,
}

export function getLotPolygonStyle(
  lot: Lot,
  mode: MapMode,
  state: { isDimmed: boolean; isSelected: boolean; isHighlighted: boolean },
): L.PathOptions {
  const isAvailable = lot.status === 'Available'
  const isNotForSale = lot.status === 'Not for Sale'
  const base: StatusStyleSpec =
    lot.status === 'Available'
      ? getAvailableLotStyle(lot)
      : isNotForSale
        ? NON_AVAILABLE_STAFF_STYLES['Not for Sale']
        : mode === 'customer' && lot.status !== 'Reserved'
          ? CUSTOMER_UNAVAILABLE_STYLE
          : NON_AVAILABLE_STAFF_STYLES[lot.status]

  if (state.isDimmed && !state.isSelected && !state.isHighlighted) {
    return {
      color: base.color,
      fillColor: base.fillColor,
      dashArray: base.dashArray,
      weight: 1,
      opacity: 0.22,
      fillOpacity: isAvailable ? 0.1 : isNotForSale ? 0.18 : 0.08,
    }
  }

  if (state.isSelected || state.isHighlighted) {
    return {
      color: '#C5A059',
      fillColor: base.fillColor,
      dashArray: undefined,
      weight: 3.5,
      opacity: 1,
      fillOpacity: isNotForSale ? 0.82 : 0.65,
    }
  }

  return {
    color: base.color,
    fillColor: base.fillColor,
    dashArray: base.dashArray,
    weight: base.weight,
    opacity: isNotForSale ? 1 : 0.92,
    fillOpacity: isNotForSale ? 0.72 : isAvailable ? 0.42 : 0.36,
  }
}

export interface LegendItemConfig {
  label: string
  fillColor: string
  strokeColor: string
  dashArray?: string
}

export const AVAILABLE_TIER_LEGEND_ITEMS: LegendItemConfig[] = [
  { label: 'Regular Lawn Lot', fillColor: '#3A7D5C', strokeColor: '#265940' },
  { label: 'Premium Lawn Lot', fillColor: '#2B6E75', strokeColor: '#1D4F54' },
  { label: 'Special Premium', fillColor: '#C5A059', strokeColor: '#8F7032' },
  { label: 'Family Estate', fillColor: '#4D6B3C', strokeColor: '#324726' },
]

export const CUSTOMER_STATUS_LEGEND_ITEMS: LegendItemConfig[] = [
  { label: 'Reserved', fillColor: '#D9822B', strokeColor: '#B46218', dashArray: '5,4' },
  { label: 'Not for Sale (Tree)', fillColor: '#14532D', strokeColor: '#D97706', dashArray: '5,3' },
  { label: 'Unavailable', fillColor: '#94A3B8', strokeColor: '#64748B', dashArray: '4,4' },
]

export const STAFF_STATUS_LEGEND_ITEMS: LegendItemConfig[] = [
  { label: 'Reserved', fillColor: '#D9822B', strokeColor: '#B46218', dashArray: '5,4' },
  { label: 'Sold', fillColor: '#3B6B9B', strokeColor: '#2B5178' },
  { label: 'Occupied', fillColor: '#94A3B8', strokeColor: '#64748B', dashArray: '7,2,2,2' },
  { label: 'Maintenance', fillColor: '#B9382C', strokeColor: '#8F261D', dashArray: '2,4' },
  { label: 'Not for Sale (Tree)', fillColor: '#14532D', strokeColor: '#D97706', dashArray: '5,3' },
]
