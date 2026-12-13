import { svgToLngLat, type LngLat } from './parkMapGeo'

/**
 * Exact 4 corners of Mapzion.svg (3840x2160) fitted by least squares onto the
 * 1000x800 site-plan coordinate space so Level 1 vector artwork aligns with
 * every clickable section polygon and Level 2/3 lot projection.
 */
export const MAPZION_BOUNDS_COORDS: [LngLat, LngLat, LngLat, LngLat] = [
  svgToLngLat([-184.71, 58.51]),
  svgToLngLat([1058.13, 58.51]),
  svgToLngLat([1058.13, 752.4]),
  svgToLngLat([-184.71, 752.4]),
]

const RASTER_W = 2560
const RASTER_H = 1440

export function themeMapzionSvg(rawSvg: string): string {
  let themed = rawSvg
    .replace('width="100%" height="100%"', `width="${RASTER_W}" height="${RASTER_H}"`)
    .replaceAll('fill:rgb(142,142,142)', 'fill:#CBD5D1')
    .replaceAll('fill:rgb(131,162,92)', 'fill:#DCE6DF')
    .replaceAll('fill:rgb(131,161,99)', 'fill:#DCE6DF')
    .replaceAll('fill:rgb(120,122,100)', 'fill:#525B60')
    .replaceAll('fill:rgb(105,169,65)', 'fill:#3A7D5C')
    .replaceAll('fill:rgb(211,211,213)', 'fill:#FFFFFF;stroke:#B8C4BE;stroke-width:3px')
    .replaceAll('fill:white;', 'fill:#3D4843;')

  // Keep MacArthur Highway text crisp white on its dark #525B60 road fill
  themed = themed.replace(
    /fill:#3D4843;">MacArthur Highway<\/text>/g,
    'fill:#FFFFFF;">MacArthur Highway</text>',
  )

  return themed
}

export async function loadThemedMapzionImageUrl(): Promise<string> {
  const base = new URL(import.meta.env.BASE_URL ?? '/', window.location.href).href
  const res = await fetch(`${base}assets/Mapzion.svg`)
  if (!res.ok) {
    throw new Error(`Failed to fetch Mapzion.svg: ${res.status}`)
  }
  const rawSvg = await res.text()
  const themedSvg = themeMapzionSvg(rawSvg)

  const svgBlob = new Blob([themedSvg], { type: 'image/svg+xml;charset=utf-8' })
  const svgUrl = URL.createObjectURL(svgBlob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to decode themed Mapzion.svg'))
      el.src = svgUrl
    })

    const canvas = document.createElement('canvas')
    canvas.width = RASTER_W
    canvas.height = RASTER_H
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return svgUrl
    }
    ctx.drawImage(img, 0, 0, RASTER_W, RASTER_H)

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png'),
    )
    URL.revokeObjectURL(svgUrl)
    if (!pngBlob) {
      throw new Error('Failed to rasterize Mapzion.svg canvas')
    }
    return URL.createObjectURL(pngBlob)
  } catch (err) {
    URL.revokeObjectURL(svgUrl)
    throw err
  }
}
