import type { ServicePackage } from '../types/schemas'
import { readStorage, simulateLatency, STORAGE_KEYS } from './storage'

export const servicePackageService = {
  async getAll(): Promise<ServicePackage[]> {
    await simulateLatency()
    return readStorage<ServicePackage[]>(STORAGE_KEYS.packages)
  },
}
