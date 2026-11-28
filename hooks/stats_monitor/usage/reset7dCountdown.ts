// USAGE · 7D RESET: a countdown to when the 7-day window resets, as D HH:MM:SS.

import type { Stat } from '../parts'
import { resetCountdown } from './resets'

export const reset7dCountdown: Stat = {
  label: '7D RESET',
  draw: (y, c) => resetCountdown(y, c, c.f.sevenDay, true),
}
