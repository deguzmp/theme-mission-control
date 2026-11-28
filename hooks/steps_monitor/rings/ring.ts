// What a ring is, and how one is drawn: the dotted ring, the arc that circles it while its station works, and its name
// where it crosses the top. Drawn around (0, 0) in the rings' own units (index.ts scales them).

import { COLORS, MONO } from '../../palette'
import type { Station } from '../../stations'
import { round } from '../../svg'

/** One ring: the station it shows, its name, the color it works in, and whether it always circles slowly. */
export type RingSpec = {
  station: Station
  name: string
  hue: string
  /** Circles slowly even when a call is under way (the model). A ring lit only by a background task always does. */
  spinsSlow: boolean
}

/** How long one lap of a spinning arc takes, in seconds: `.spin` and `.slow` in scene.ts's STYLE. */
export const SPIN_S = 1.6
export const SLOW_S = 2.6

/**
 * The negative delay that starts a lap where it stands at `at` (ms since epoch). Every redraw replaces the picture and
 * restarts its animations, so without it every arc would jump back to its start (3 o'clock) at every redraw; with it, an
 * arc carries on from where it was, as the clock's reels do.
 */
export const spinDelay = (at: number, lapSeconds: number): number => round(((at / 1000) % lapSeconds + lapSeconds) % lapSeconds)

/** The most arcs one ring shows, however many calls run at its station side by side. */
export const MOST_ARCS = 6
/** One arc's share of the ring while it circles alone; a crowded ring shares SHARED_SPAN between its arcs instead. */
const ARC_SPAN = 0.22
const SHARED_SPAN = 0.8

/**
 * The dash pattern for `count` arcs spaced evenly around a ring `around` long: each ARC_SPAN of the ring, shorter once
 * they would crowd. The pattern repeats `count` times in one lap, so one circle draws them all and they circle together.
 */
export function arcDashes(around: number, count: number): string {
  const n = Math.min(MOST_ARCS, Math.max(1, Math.floor(count)))
  const arc = around * Math.min(ARC_SPAN, SHARED_SPAN / n)
  // A single arc's gap is a whole lap, so it never repeats.
  return n === 1 ? `${round(arc)} ${round(around)}` : `${round(arc)} ${round(around / n - arc)}`
}

/**
 * A ring, around (0, 0): dotted and dim while idle; while active, a track and `count` arcs that circle, one for each
 * call (or background task) at work there side by side, in phase at `at`.
 */
export function ringArc(spec: RingSpec, radius: number, isActive: boolean, isBackground: boolean, at: number, count = 1): string {
  const idle = `<circle r="${radius}" fill="none" stroke="${COLORS.ring}" stroke-opacity=".32" stroke-width="1.5" stroke-dasharray="1.5 5" stroke-linecap="round"/>`
  if (!isActive) return idle
  const color = spec.hue
  const around = 2 * Math.PI * radius
  const dashes = arcDashes(around, count)
  const isSlow = spec.spinsSlow || isBackground
  const spin = isSlow ? 'spin slow' : 'spin'
  const phase = `style="animation-delay:-${spinDelay(at, isSlow ? SLOW_S : SPIN_S)}s"`

  return (
    `<circle r="${radius}" fill="none" stroke="${color}" stroke-opacity=".28" stroke-width="1.5"/>` +
    `<circle class="${spin}" r="${radius}" ${phase} fill="none" stroke="${color}" stroke-opacity=".25" stroke-width="9" stroke-dasharray="${dashes}" stroke-linecap="round"/>` +
    `<circle class="${spin}" r="${radius}" ${phase} fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dashes}" stroke-linecap="round"/>`
  )
}

/**
 * A ring's name where it crosses the top, on a patch of the field so the ring breaks around it, as in the draft.
 * A station the task called is named in its hue and stays so until the next task starts; one at work now also gets a
 * soft glow behind its name. The others are dim.
 */
export function ringName(spec: RingSpec, radius: number, isUsed: boolean, isActive: boolean): string {
  const words = spec.name
  const size = 22
  const width = round(words.length * size * 0.6 + 14)
  const color = isUsed || isActive ? spec.hue : COLORS.dim
  const patch = isActive
    ? `<rect x="${round(-width / 2)}" y="${round(-radius - size * 0.62)}" width="${width}" height="${round(size * 1.2)}" rx="3" fill="${spec.hue}" fill-opacity=".16"/>`
    : ''

  return (
    `<rect x="${round(-width / 2)}" y="${round(-radius - size * 0.62)}" width="${width}" height="${round(size * 1.2)}" fill="${COLORS.void}"/>` +
    patch +
    `<text x="0" y="${round(-radius + size * 0.36)}" text-anchor="middle" font-family="${MONO}" font-size="${size}" font-weight="${isUsed || isActive ? 700 : 400}" fill="${color}">${words}</text>`
  )
}
