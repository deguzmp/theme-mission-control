// Figures that count on by themselves: the clock and the idle counter. Each digit place is a strip of values that CSS
// steps through, started at the right point by a negative delay, so the picture keeps time with no redraw.

import { COLORS, MONO } from '../palette'
import { type Ids, round } from '../svg'

/**
 * One digit place that counts on by itself: a strip of `values` that CSS steps through, each shown for `each`
 * seconds, started `elapsed` seconds into its cycle. Its clip path goes into `defs`.
 */
function reel(ids: Ids, defs: string[], x: number, y: number, size: number, color: string, values: readonly string[], each: number, elapsed: number, width: number): string {
  const id = ids.next('r')
  const line = Math.round(size * 1.25)
  const period = values.length * each
  const into = elapsed % period
  // The strip starts at the value showing now, so a still picture (reduced motion) shows the right figure too.
  const start = Math.floor(into / each)
  const strip = [...values.slice(start), ...values.slice(0, start)].map((value, i) => `<text x="${x}" y="${y + i * line}">${value}</text>`).join('')
  const delay = round(into - start * each)
  defs.push(`<clipPath id="${id}"><rect x="${round(x - 1)}" y="${round(y - size)}" width="${round(width + 2)}" height="${line}"/></clipPath>`)

  return (
    `<g clip-path="url(#${id})"><g class="reel" style="--far:${-values.length * line}px;animation-duration:${period}s;animation-timing-function:steps(${values.length});animation-delay:-${delay}s" font-family="${MONO}" font-size="${size}" fill="${color}">` +
    `${strip}</g></g>`
  )
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const SIXES = ['0', '1', '2', '3', '4', '5']
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))

/** A width for one monospace character at `size`. */
const charWidth = (size: number): number => round(size * 0.55)

/** HH:MM:SS from `seconds` into the day, counting on. */
export function clock(ids: Ids, defs: string[], x: number, y: number, size: number, seconds: number): string {
  const w = charWidth(size)
  const colon = (at: number): string => `<text x="${round(at)}" y="${y}" font-family="${MONO}" font-size="${size}" fill="${COLORS.displayClock}">:</text>`

  return (
    reel(ids, defs, x, y, size, COLORS.displayClock, HOURS, 3600, seconds, w * 2) +
    colon(x + w * 2) +
    reel(ids, defs, x + w * 3, y, size, COLORS.displayClock, SIXES, 600, seconds, w) +
    reel(ids, defs, x + w * 4, y, size, COLORS.displayClock, DIGITS, 60, seconds, w) +
    colon(x + w * 5) +
    reel(ids, defs, x + w * 6, y, size, COLORS.displayClock, SIXES, 10, seconds, w) +
    reel(ids, defs, x + w * 7, y, size, COLORS.displayClock, DIGITS, 1, seconds, w)
  )
}

/**
 * Time left from `seconds`, counting down and stopping at zero: HH:MM:SS, or with `withDays` D HH:MM:SS (6D 23:59:59).
 * Each place is a reel whose strip runs down (9 to 0, 5 to 0, 23 to 00), started at the point that shows `seconds`
 * now. At zero a still 00:00:00 (0D 00:00:00) takes its place, so the reels never roll on past it.
 */
export function countdown(ids: Ids, defs: string[], x: number, y: number, size: number, color: string, seconds: number, withDays = false): string {
  const w = charWidth(size)
  const left = Math.max(0, Math.floor(seconds))
  const text = (at: number, words: string): string => `<text x="${round(at)}" y="${y}" font-family="${MONO}" font-size="${size}" fill="${color}">${words}</text>`
  // A place of `values` (each shown for `each` seconds) counting down: its strip reversed, started where it shows `left`.
  const down = (at: number, values: readonly string[], each: number, width = w): string => {
    const period = values.length * each
    return reel(ids, defs, at, y, size, color, [...values].reverse(), each, period - 1 - (left % period), width)
  }
  const still = text(x, withDays ? '0D 00:00:00' : '00:00:00')
  if (left === 0) return still
  // With days, the hours are one reel of 00 to 23 after a day digit and a D; without, two digits that run to 99.
  const hours = withDays
    ? down(x, DIGITS, 86400) + text(x + w, 'D') + down(x + w * 3, HOURS, 3600, w * 2)
    : down(x, DIGITS, 36000) + down(x + w, DIGITS, 3600)
  const at = withDays ? x + w * 5 : x + w * 2
  const reels =
    hours + text(at, ':') +
    down(at + w, SIXES, 600) + down(at + w * 2, DIGITS, 60) + text(at + w * 3, ':') +
    down(at + w * 4, SIXES, 10) + down(at + w * 5, DIGITS, 1)

  return `<g class="expire" style="animation-delay:${left}s">${reels}</g><g class="arrive" style="animation-delay:${left}s">${still}</g>`
}

/** HH:MM:SS from `seconds`, counting on (up to 99:59:59, then round again). */
export function counter(ids: Ids, defs: string[], x: number, y: number, size: number, color: string, seconds: number): string {
  const w = charWidth(size)
  const colon = (at: number): string => `<text x="${round(at)}" y="${y}" font-family="${MONO}" font-size="${size}" fill="${color}">:</text>`

  return (
    reel(ids, defs, x, y, size, color, DIGITS, 36000, seconds, w) +
    reel(ids, defs, x + w, y, size, color, DIGITS, 3600, seconds, w) +
    colon(x + w * 2) +
    reel(ids, defs, x + w * 3, y, size, color, SIXES, 600, seconds, w) +
    reel(ids, defs, x + w * 4, y, size, color, DIGITS, 60, seconds, w) +
    colon(x + w * 5) +
    reel(ids, defs, x + w * 6, y, size, color, SIXES, 10, seconds, w) +
    reel(ids, defs, x + w * 7, y, size, color, DIGITS, 1, seconds, w)
  )
}
