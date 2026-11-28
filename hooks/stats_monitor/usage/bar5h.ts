// USAGE · 5H: how much of the 5-hour limit is used, as a ten-square bar and a percentage.

import { COLORS } from '../../palette'
import { type Stat, bar } from '../parts'

export const bar5h: Stat = {
  label: '5H',
  draw: (y, c) => bar(y, c.f.fiveHour?.percent ?? null, COLORS.usage5hBar, c.coldIn),
}
