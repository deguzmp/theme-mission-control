// The clock at the top of the stats monitor, centred in its own panel: local time as HH:MM:SS, counting on by itself
// (stats_monitor/reels.ts).

import { type Ctx, PANEL_WIDTH } from './parts'
import { clock as clockReels } from './reels'

/** Where the clock's baseline stands, and how large it is. */
export const CLOCK_Y = 34
const CLOCK_SIZE = 30
/** The bottom edge of the clock's panel, which starts at the top of the stats monitor. */
export const CLOCK_PANEL_BOTTOM = 48
/** HH:MM:SS is eight monospace characters, each 0.55 of the font size wide (as reels.ts draws them). */
const CLOCK_WIDTH = 8 * CLOCK_SIZE * 0.55

export function clock(c: Ctx): string {
  const date = new Date(c.f.at)
  const daySeconds = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()

  return clockReels(c.ids, c.defs, (PANEL_WIDTH - CLOCK_WIDTH) / 2, CLOCK_Y, CLOCK_SIZE, daySeconds)
}
