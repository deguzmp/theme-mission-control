// The steps monitor: the progress rings around the emblem, with the process log under them. Drawn as a column
// STEPS_WIDTH pixels wide whose top left scene.ts gives.

import type { Figures } from '../figures'
import { round } from '../svg'
import { emblem, emblemState } from './emblem'
import { processLog } from './processLog'
import { RING_UNITS, progressRings } from './rings'

/** How wide the column is, in pixels: the outermost ring's width, and the log's. */
export const STEPS_WIDTH = 380
/** The room between the rings and the log, in pixels. */
const LOG_GAP = 18

/** The whole steps monitor, its top left at (`left`, `top`). */
export function stepsMonitor(f: Figures, left: number, top: number): string {
  const ringsAt = `translate(${left + STEPS_WIDTH / 2} ${top + STEPS_WIDTH / 2}) scale(${round(STEPS_WIDTH / RING_UNITS)})`
  const logAt = `translate(${left} ${top + STEPS_WIDTH + LOG_GAP})`

  return (
    `<g transform="${ringsAt}">${progressRings(f)}${emblem(emblemState(f.isWaiting, f.isWorking))}</g>` +
    `<g transform="${logAt}">${processLog(f.log, STEPS_WIDTH)}</g>`
  )
}
