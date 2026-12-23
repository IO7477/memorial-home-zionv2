import { useQuery } from '@tanstack/react-query'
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
  lotsById: Map<string, Lot>
}

/**
 * Sections and lots for the small locator maps, through the same services (and cache keys)
 * as the park map, so an edit made in the map editor shows here too. Undefined while loading.
 */
export function useSitePlanData(): SitePlanData | undefined {
  const sectionsQuery = useQuery({ queryKey: ['sections'], queryFn: () => sectionService.getAll() })
  const lotsQuery = useQuery({ queryKey: ['lots'], queryFn: () => lotService.getAll() })
  if (!sectionsQuery.data || !lotsQuery.data) return undefined
  return {
    sections: sectionsQuery.data,
    lotsById: new Map(lotsQuery.data.map((lot) => [lot.id, lot])),
  }
}
