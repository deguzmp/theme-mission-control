// USAGE · 5H RESET: a countdown to when the 5-hour window resets, as HH:MM:SS.

import type { Stat } from '../parts'
import { resetCountdown } from './resets'

export const reset5hCountdown: Stat = {
  label: '5H RESET',
  draw: (y, c) => resetCountdown(y, c, c.f.fiveHour, false),
}
