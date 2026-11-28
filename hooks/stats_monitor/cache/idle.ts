// CACHE · IDLE: how long since the last reply, as HH:MM:SS counting on by itself, or WORKING while Claude works.

import { COLORS } from '../../palette'
import { SMALL, type Stat, VALUE_X, value } from '../parts'
import { counter } from '../reels'

export const idle: Stat = {
  label: 'IDLE',
  draw: (y, c) => {
    const { f } = c
    if (f.isWorking) return value(y, 'WORKING', COLORS.cacheBadgeBusy)
    if (f.lastReplyAt === null) return value(y, '—', COLORS.dim)

    return counter(c.ids, c.defs, VALUE_X, y, SMALL, COLORS.statsValues, Math.max(0, f.at - f.lastReplyAt) / 1000)
  },
}
