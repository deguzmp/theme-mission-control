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

export function ringArc(spec: RingSpec, radius: number, isActive: boolean, isBackground: boolean): string {
  const idle = `<circle r="${radius}" fill="none" stroke="${COLORS.ring}" stroke-opacity=".32" stroke-width="1.5" stroke-dasharray="1.5 5" stroke-linecap="round"/>`
  if (!isActive) return idle
  const color = spec.hue
  const around = 2 * Math.PI * radius
  const arc = round(around * 0.22)
  const spin = spec.spinsSlow || isBackground ? 'spin slow' : 'spin'

  return (
    `<circle r="${radius}" fill="none" stroke="${color}" stroke-opacity=".28" stroke-width="1.5"/>` +
    `<circle class="${spin}" r="${radius}" fill="none" stroke="${color}" stroke-opacity=".25" stroke-width="9" stroke-dasharray="${arc} ${round(around)}" stroke-linecap="round"/>` +
    `<circle class="${spin}" r="${radius}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${arc} ${round(around)}" stroke-linecap="round"/>`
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
