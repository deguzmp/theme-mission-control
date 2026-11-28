// SESSION · CTX: how full the context window is, as a ten-square bar and a percentage.

import { COLORS } from '../../palette'
import { type Stat, bar } from '../parts'

export const context: Stat = {
  label: 'CTX',
  draw: (y, c) => bar(y, c.f.contextPercent, COLORS.sessionContextBar, c.coldIn),
}
