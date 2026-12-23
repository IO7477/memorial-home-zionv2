/** Navigation for a signed-in customer: their account sections, then the park pages. */

export type CustomerNavKey = 'overview' | 'lots' | 'payments' | 'holds' | 'map' | 'packages'

export interface CustomerNavItem {
  key: CustomerNavKey
  label: string
  to: string
}

export const ACCOUNT_NAV_ITEMS: readonly CustomerNavItem[] = [
  { key: 'overview', label: 'Overview', to: '/account' },
  { key: 'lots', label: 'My lots', to: '/account/lots' },
  { key: 'payments', label: 'Payments', to: '/account/payments' },
  { key: 'holds', label: 'Holds', to: '/account/holds' },
]

export const PARK_NAV_ITEMS: readonly CustomerNavItem[] = [
  { key: 'map', label: 'Park map', to: '/home?slide=map&tab=browse' },
  { key: 'packages', label: 'Packages', to: '/home?slide=packages' },
]

/** The phone menu also offers the locator and the visit page. */
export const PARK_MENU_ITEMS: ReadonlyArray<{ label: string; to: string }> = [
  { label: 'Park map', to: '/home?slide=map&tab=browse' },
  { label: 'Find a loved one', to: '/home?slide=map&tab=locator' },
  { label: 'Packages', to: '/home?slide=packages' },
  { label: 'Visit us', to: '/home?slide=visit' },
]

export const PROFILE_PATH = '/account/profile'
export const VISIT_PATH = '/home?slide=visit'

/** Which header tab is current. Profile and the home/visit slides have none. */
export function customerNavKeyFor(pathname: string, search: string): CustomerNavKey | null {
  if (pathname.startsWith('/account/lots')) return 'lots'
  if (pathname.startsWith('/account/payments')) return 'payments'
  if (pathname.startsWith('/account/holds')) return 'holds'
  if (pathname === '/account' || pathname === '/account/') return 'overview'
  if (pathname.startsWith('/home')) {
    const slide = new URLSearchParams(search).get('slide')
    if (slide === 'map') return 'map'
    if (slide === 'packages') return 'packages'
  }
  return null
}

/** Lot on the park map, for "Show on map" links. */
export function lotMapHref(lot: { sectionId: string; lotId: string; blockCode?: string }): string {
  const params = new URLSearchParams({ slide: 'map', section: lot.sectionId, lot: lot.lotId })
  if (lot.blockCode) params.set('block', lot.blockCode)
  return `/home?${params.toString()}`
}
