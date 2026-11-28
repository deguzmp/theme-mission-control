// The process log component, under the rings, listing calls as the lot-map mod does: a line for what runs now, then
// a row a call, newest first, with its station, a short label and how long it took. Drawn from (0, 0) at a unit a pixel.

import type { LogEntry } from '../../types'
import { COLORS, MONO } from '../palette'
import { nameOf } from './rings'
import { cutTo, esc, round } from '../svg'

const LOG_ROWS = 16
const LOG_LINE = 15
const LOG_FONT = 11
const LOG_PAD = 10

function took(entry: LogEntry): string {
  if (entry.endedAt === undefined) return 'running'
  const ms = Math.max(0, entry.endedAt - entry.startedAt)
  if (ms < 1000) return `${ms} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`
  const seconds = Math.round(ms / 1000)

  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
}

type Row = { entry: LogEntry; more: number }

/** Newest first. Finished calls that follow one another at one station fold into one row, `+n` for the rest. */
function rowsOf(log: readonly LogEntry[], max: number): Row[] {
  const rows: Row[] = []
  for (let i = log.length - 1; i >= 0 && rows.length <= max; i -= 1) {
    const entry = log[i]
    if (entry === undefined) continue
    const last = rows[rows.length - 1]
    if (last !== undefined && entry.status === 'ok' && last.entry.status === 'ok' && last.entry.station === entry.station) {
      last.more += 1
      continue
    }
    rows.push({ entry, more: 0 })
  }

  return rows.slice(0, max)
}

/** The log, `width` pixels wide, as tall as the rows it holds. */
export function processLog(log: readonly LogEntry[], width: number): string {
  const charW = LOG_FONT * 0.55
  const stationX = LOG_PAD + 12
  const labelX = round(stationX + 8 * charW + 8)
  const timeX = width - LOG_PAD
  const labelMax = Math.floor((timeX - 9 * charW - labelX) / charW)
  const nowMax = Math.floor((width - 2 * LOG_PAD) / charW)

  const runningNow = [...log].reverse().find(x => x.status === 'run')
  const nowLine =
    runningNow === undefined
      ? `<text x="${LOG_PAD}" y="${LOG_PAD + LOG_FONT}" fill="${COLORS.dim}">Idle</text>`
      : `<text x="${LOG_PAD}" y="${LOG_PAD + LOG_FONT}" fill="${COLORS.ink}" font-weight="700">${esc(cutTo(`${nameOf(runningNow.station)}: ${runningNow.label}`, nowMax))}</text>`

  const rows = rowsOf(log, LOG_ROWS)
  const body = rows
    .map(({ entry, more }, i) => {
      const y = LOG_PAD + LOG_FONT + (i + 1.4) * LOG_LINE
      const color = entry.status === 'run' ? COLORS.yellow : entry.status === 'ok' ? COLORS.head : COLORS.red
      const opacity = entry.status === 'ok' ? 0.72 : 1
      const mark = entry.status === 'run' ? '●' : entry.status === 'ok' ? '·' : '✕'
      const suffix = more > 0 ? `  +${more}` : ''
      const label = esc(cutTo(entry.label, labelMax - suffix.length) + suffix)

      return (
        `<g fill="${color}" fill-opacity="${opacity}">` +
        `<text x="${LOG_PAD}" y="${round(y)}">${mark}</text>` +
        `<text x="${stationX}" y="${round(y)}">${nameOf(entry.station)}</text>` +
        `<text x="${labelX}" y="${round(y)}">${label}</text>` +
        `<text x="${timeX}" y="${round(y)}" text-anchor="end">${took(entry)}</text>` +
        `</g>`
      )
    })
    .join('')
  const empty = rows.length === 0 ? `<text x="${LOG_PAD}" y="${LOG_PAD + LOG_FONT + 1.4 * LOG_LINE}" fill="${COLORS.dim}">No calls yet.</text>` : ''
  // As tall as the rows it holds, so a short log leaves no empty box.
  const height = LOG_PAD * 2 + LOG_FONT + (Math.max(1, rows.length) + 0.6) * LOG_LINE

  return (
    `<rect width="${width}" height="${round(height)}" rx="3" fill="${COLORS.panel}" fill-opacity=".94"/>` +
    `<g font-family="${MONO}" font-size="${LOG_FONT}">${nowLine}${body}${empty}</g>`
  )
}
