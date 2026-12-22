/**
 * anime.js motion for the MapLibre park map: camera drill-downs, staggered reveals of
 * sections / blocks / plots, and the selection pulse. Everything collapses to an instant
 * change when the visitor prefers reduced motion.
 */
import { animate, stagger, type JSAnimation } from 'animejs'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { prefersReducedMotion } from '../../utils/motion'

export interface CameraTarget {
  center: [number, number]
  zoom: number
  bearing?: number
  pitch?: number
}

export interface MotionHandle {
  cancel: () => void
}

const NOOP: MotionHandle = { cancel: () => undefined }

/**
 * False once `map.remove()` has run: MapLibre then drops its style, and any feature-state,
 * paint or camera call throws ("Cannot read properties of undefined (reading
 * 'setFeatureState')"). Animations check this before every write, so a frame or a cleanup
 * that lands after the map is gone does nothing instead of crashing the page.
 */
export function isMapAlive(map: MapLibreMap): boolean {
  return Boolean((map as unknown as { style?: unknown }).style)
}

function shortestBearing(from: number, to: number): number {
  let d = ((to - from) % 360 + 540) % 360 - 180
  if (d === -180) d = 180
  return from + d
}

/**
 * Glide the camera to a target. The centre moves in step with the zoom (in screen terms), so the
 * place being zoomed into stays under the eye instead of drifting, as in a cartographic fly-to.
 */
export function animateCamera(
  map: MapLibreMap,
  target: CameraTarget,
  { duration = 900, onComplete }: { duration?: number; onComplete?: () => void } = {},
): MotionHandle {
  const start = {
    center: map.getCenter().toArray() as [number, number],
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  }
  const end = {
    center: target.center,
    zoom: target.zoom,
    bearing: shortestBearing(start.bearing, target.bearing ?? start.bearing),
    pitch: target.pitch ?? start.pitch,
  }

  if (prefersReducedMotion() || duration <= 0) {
    map.jumpTo(end)
    onComplete?.()
    return NOOP
  }

  map.stop()
  const k0 = 2 ** -start.zoom
  const k1 = 2 ** -end.zoom
  const progress = { t: 0 }
  const anim: JSAnimation = animate(progress, {
    t: 1,
    duration,
    ease: 'inOutCubic',
    onUpdate: () => {
      if (!isMapAlive(map)) return
      const t = progress.t
      const zoom = start.zoom + (end.zoom - start.zoom) * t
      const k = 2 ** -zoom
      const u = Math.abs(k1 - k0) < 1e-12 ? t : (k0 - k) / (k0 - k1)
      map.jumpTo({
        center: [
          start.center[0] + (end.center[0] - start.center[0]) * u,
          start.center[1] + (end.center[1] - start.center[1]) * u,
        ],
        zoom,
        bearing: start.bearing + (end.bearing - start.bearing) * t,
        pitch: start.pitch + (end.pitch - start.pitch) * t,
      })
    },
    onComplete: () => onComplete?.(),
  })

  // Any user gesture takes over from the animation.
  const container = map.getCanvasContainer()
  const interrupt = () => anim.cancel()
  container.addEventListener('wheel', interrupt, { passive: true, once: true })
  container.addEventListener('pointerdown', interrupt, { once: true })

  return {
    cancel: () => {
      anim.cancel()
      container.removeEventListener('wheel', interrupt)
      container.removeEventListener('pointerdown', interrupt)
    },
  }
}

/**
 * Staggered reveal: each group of features fades its 'reveal' feature-state from 0 to 1, one
 * group after another. Groups are lists of feature ids (a section, a block's plots…).
 */
export function revealFeatures(
  map: MapLibreMap,
  source: string,
  groups: number[][],
  { duration = 320, gap = 18, from = 0 }: { duration?: number; gap?: number; from?: number } = {},
): MotionHandle {
  const set = (ids: number[], value: number) => {
    if (!isMapAlive(map) || !map.getSource(source)) return
    for (const id of ids) map.setFeatureState({ source, id }, { reveal: value })
  }
  if (prefersReducedMotion() || groups.length === 0) {
    for (const g of groups) set(g, 1)
    return NOOP
  }

  const step = Math.min(gap, 600 / Math.max(1, groups.length))
  const values = groups.map(() => ({ v: from }))
  for (const g of groups) set(g, from)
  const anim = animate(values, {
    v: 1,
    duration,
    delay: stagger(step),
    ease: 'outCubic',
    onUpdate: () => {
      values.forEach((value, i) => {
        if (value.v > from && value.v <= 1) set(groups[i], value.v)
      })
    },
    onComplete: () => {
      for (const g of groups) set(g, 1)
    },
  })
  return {
    cancel: () => {
      anim.cancel()
      for (const g of groups) set(g, 1)
    },
  }
}

/** Breathing outline on the selected or searched-for plot. */
export function pulseLine(map: MapLibreMap, layerId: string): MotionHandle {
  if (prefersReducedMotion()) {
    map.setPaintProperty(layerId, 'line-opacity', 0.95)
    map.setPaintProperty(layerId, 'line-width', 4)
    return NOOP
  }
  const value = { o: 0.3, w: 2.5 }
  const anim = animate(value, {
    o: 1,
    w: 5,
    duration: 900,
    loop: true,
    alternate: true,
    ease: 'inOutSine',
    onUpdate: () => {
      if (!isMapAlive(map) || !map.getLayer(layerId)) return
      map.setPaintProperty(layerId, 'line-opacity', value.o)
      map.setPaintProperty(layerId, 'line-width', value.w)
    },
  })
  return { cancel: () => anim.cancel() }
}

/** Fade and lift a set of HTML overlay elements into place, one after another. */
export function enterElements(elements: Element[], { delay = 0, gap = 35 } = {}): MotionHandle {
  if (prefersReducedMotion() || elements.length === 0) return NOOP
  const anim = animate(elements, {
    opacity: [0, 1],
    translateY: [8, 0],
    scale: [0.94, 1],
    duration: 420,
    delay: stagger(gap, { start: delay }),
    ease: 'outBack(1.4)',
  })
  return { cancel: () => anim.revert() }
}
