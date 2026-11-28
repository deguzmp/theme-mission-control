// What every part of the stats monitor is built from: the shape of a stat and a section, the context each draws in,
// and the text, bar and badge primitives they draw with. Drawn at a unit a pixel, from the component's top left.

import type { Figures } from '../figures'
import { COLORS, MONO } from '../palette'
import { type Ids, round } from '../svg'

/** What a part draws with: the figures, the drawing's clip-path ids and defs, and when the cache goes cold. */
export type Ctx = {
  f: Figures
  ids: Ids
  defs: string[]
  /** Seconds until the prompt cache goes cold, 0 once it is, null while Claude works or before the first reply. */
  coldIn: number | null
}

/** One row of a section: its label, and how its value is drawn on the row's baseline `y`. */
export type Stat = {
  label: string
  draw: (y: number, c: Ctx) => string
}

/** A section of the stats monitor: a header and its rows, in order. */
export type Section = {
  title: string
  stats: readonly Stat[]
}

/** How long the prompt cache stays warm after the last reply. */
export const WARM_MS = 3_600_000

/** Where a row's label ends (it is right-aligned) and its value starts. */
export const LABEL_X = 96
export const VALUE_X = 110
export const SMALL = 13

/** Each block's rounded panel: its width (the bars' percentages end inside it), corner radius, and the gap between panels. */
export const PANEL_WIDTH = 300
const PANEL_RADIUS = 10
export const PANEL_GAP = 10

/** A rounded panel from `top` to `bottom`, the full width of the stats monitor. Drawn before what it holds. */
export const panel = (top: number, bottom: number): string =>
  `<rect x="0" y="${top}" width="${PANEL_WIDTH}" height="${bottom - top}" rx="${PANEL_RADIUS}" fill="${COLORS.statsPanel}"/>`

export const plain = (x: number, y: number, words: string, color: string, size = SMALL, anchor = 'start', weight = '400'): string =>
  `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${words}</text>`

export const header = (y: number, words: string): string => plain(12, y, words, COLORS.statsHeader, 14, 'start', '700')
export const label = (y: number, words: string): string => plain(LABEL_X, y, words, COLORS.statsLabels, SMALL, 'end')
export const value = (y: number, words: string, color: string = COLORS.statsValues): string => plain(VALUE_X, y, words, color)

/**
 * Ten squares, one filled for each tenth used, and the percentage after them. The filled squares follow the cache:
 * in `fill` while it is warm (or no reply has come yet, or Claude works), in the COLD badge's color once it is cold.
 * `coldIn` is how many seconds are left until it goes cold, 0 when it already is, null when that doesn't apply.
 */
export function bar(y: number, percent: number | null, fill: string, coldIn: number | null): string {
  if (percent === null) return value(y, 'NO DATA', COLORS.dim)
  const filled = Math.min(10, Math.max(0, Math.round(percent / 10)))
  const squares = (from: number, to: number, color: string, opacity: number): string => {
    let out = ''
    for (let i = from; i < to; i += 1) {
      out += `<rect x="${VALUE_X + i * 14}" y="${y - 10}" width="11" height="11" fill="${color}" fill-opacity="${opacity}"/>`
    }
    return out
  }
  // While warm, both fills are drawn, and at the moment the cache goes cold the warm one steps away, as the badge does.
  const fills =
    coldIn === null
      ? squares(0, filled, fill, 1)
      : coldIn <= 0
        ? squares(0, filled, COLORS.cacheBadgeCold, 1)
        : `<g class="expire" style="animation-delay:${round(coldIn)}s">${squares(0, filled, fill, 1)}</g>` +
          `<g class="arrive" style="animation-delay:${round(coldIn)}s">${squares(0, filled, COLORS.cacheBadgeCold, 1)}</g>`

  return fills + squares(filled, 10, COLORS.ink, 0.85) + plain(VALUE_X + 146, y, `${Math.round(percent)}%`, COLORS.statsValues, 12)
}

export function badge(y: number, words: string, color: string, extra: string): string {
  return `<g ${extra}><rect x="${VALUE_X}" y="${y - 12}" width="46" height="16" fill="${color}"/>${plain(VALUE_X + 23, y, words, COLORS.void, 12, 'middle', '700')}</g>`
}

export const two = (n: number): string => String(n).padStart(2, '0')

/** A length of time as HH:MM:SS: 00:00:14. */
export const duration = (seconds: number | null): string => {
  if (seconds === null) return '—'
  const s = Math.max(0, Math.round(seconds))
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}
