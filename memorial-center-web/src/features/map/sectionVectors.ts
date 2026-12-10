import { SECTION_BLUEPRINTS } from '../../data/sectionBlueprints'
import { createSectionFallbackBlueprintUri } from './mapConfig'

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const URI_CACHE = new Map<string, string>()

/** Blueprint backdrop for a section, traced from its March 2026 sectional sheet. */
export function getSectionVectorBackdropUri(
  sectionId?: string | null,
  sectionTitle?: string,
): string {
  const blueprint = sectionId ? SECTION_BLUEPRINTS[sectionId] : undefined
  if (!blueprint || !sectionId) return createSectionFallbackBlueprintUri(sectionTitle)
  let uri = URI_CACHE.get(sectionId)
  if (!uri) {
    uri = svgToDataUri(blueprint.svg)
    URI_CACHE.set(sectionId, uri)
  }
  return uri
}
