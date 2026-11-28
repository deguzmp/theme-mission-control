// What the USAGE rows about a window's reset share: the countdown to it, and the moment it comes.

import type { Limit } from '../../figures'
import { COLORS } from '../../palette'
import { type Ctx, SMALL, VALUE_X, two, value } from '../parts'
import { countdown } from '../reels'

/**
 * A countdown to when `limit` resets, ticking down by itself (CSS reels) and holding at zero until a new reading comes,
 * or a dash with no reading. `withDays` for the 7-day window: 4D 06:00:05.
 */
export function resetCountdown(y: number, c: Ctx, limit: Limit | null, withDays: boolean): string {
  if (limit?.resetsAt == null) return value(y, '—')

  return countdown(c.ids, c.defs, VALUE_X, y, SMALL, COLORS.statsValues, (limit.resetsAt - c.f.at) / 1000, withDays)
}

/** The moment `limit` resets, in local time, as HH:MM:SS, or a dash with no reading. */
export function resetMoment(y: number, limit: Limit | null): string {
  if (limit?.resetsAt == null) return value(y, '—')
  const date = new Date(limit.resetsAt)

  return value(y, `${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`)
}
