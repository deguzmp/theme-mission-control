// USAGE · 7D: how much of the 7-day limit is used, as a ten-square bar and a percentage.

import { COLORS } from '../../palette'
import { type Stat, bar } from '../parts'

export const bar7d: Stat = {
  label: '7D',
  draw: (y, c) => bar(y, c.f.sevenDay?.percent ?? null, COLORS.usage7dBar, c.coldIn),
}
