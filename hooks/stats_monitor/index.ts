// The stats monitor: the clock, then the SESSION, CACHE and USAGE sections, stacked from the top, each in its own
// rounded panel. Drawn from (0, 0) at a unit a pixel; scene.ts places it. To reorder sections, change SECTIONS; to
// reorder a section's rows, its index.ts.

import type { Figures } from '../figures'
import type { Ids } from '../svg'
import { cache } from './cache'
import { CLOCK_PANEL_BOTTOM, clock } from './clock'
import { type Ctx, PANEL_GAP, type Section, WARM_MS, header, label, panel } from './parts'
import { session } from './session'
import { usage } from './usage'

const SECTIONS: readonly Section[] = [session, cache, usage]

/** A panel's top edge to its header's baseline, a header to its first row, between rows, and last row to panel's bottom. */
const PANEL_TO_HEADER = 26
const HEADER_TO_ROW = 24
const ROW_STEP = 22
const ROW_TO_PANEL = 14

/** The whole stats monitor. The reels' clip paths go into `defs`. */
export function statsMonitor(ids: Ids, defs: string[], f: Figures): string {
  // Seconds until the cache goes cold (0 once it is), for the badge and the bars; null while Claude works or before
  // the first reply, when there is no warm or cold to show.
  const coldIn = f.isWorking || f.lastReplyAt === null ? null : Math.max(0, (WARM_MS - Math.max(0, f.at - f.lastReplyAt)) / 1000)
  const c: Ctx = { f, ids, defs, coldIn }

  let out = panel(0, CLOCK_PANEL_BOTTOM) + clock(c)
  let top = CLOCK_PANEL_BOTTOM + PANEL_GAP
  for (const section of SECTIONS) {
    let y = top + PANEL_TO_HEADER
    let rows = header(y, section.title)
    y += HEADER_TO_ROW
    section.stats.forEach((stat, i) => {
      if (i > 0) y += ROW_STEP
      rows += label(y, stat.label) + stat.draw(y, c)
    })
    const bottom = y + ROW_TO_PANEL
    out += panel(top, bottom) + rows
    top = bottom + PANEL_GAP
  }

  return out
}
