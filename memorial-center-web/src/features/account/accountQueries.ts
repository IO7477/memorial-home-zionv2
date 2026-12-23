import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { accountService } from '../../services/accountService'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot, ParkSection } from '../../types/schemas'
import { useAuth } from '../auth/authContext'

/** The signed-in customer's overview: profile, lots, plan, active hold. Shared by the header and the pages. */
export function useAccountOverview() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['account', 'overview', user?.id],
    queryFn: () => accountService.getOverview(),
    enabled: user?.role === 'Customer',
  })
}

export interface SitePlanData {
  sections: ParkSection[]
  lots: Lot[]
  lotsById: Map<string, Lot>
}

/**
 * Sections and lots for the site-plan maps, through the same services (and cache keys) as the
 * park map, so an edit made in the map editor shows here too. Undefined while loading; the same
 * object between renders until the data changes, so maps can memoise on it.
 */
export function useSitePlanData(): SitePlanData | undefined {
  const { data: sections } = useQuery({ queryKey: ['sections'], queryFn: () => sectionService.getAll() })
  const { data: lots } = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  return useMemo(
    () => (sections && lots ? { sections, lots, lotsById: new Map(lots.map((lot) => [lot.id, lot])) } : undefined),
    [sections, lots],
  )
}
