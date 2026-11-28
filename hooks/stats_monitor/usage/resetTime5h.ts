// USAGE · 5H AT: the moment the 5-hour window resets, in local time, as HH:MM:SS.

import type { Stat } from '../parts'
import { resetMoment } from './resets'

export const resetTime5h: Stat = {
  label: '5H AT',
  draw: (y, c) => resetMoment(y, c.f.fiveHour),
}
