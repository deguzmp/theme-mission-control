// SESSION · LAST: how long the last turn took, as HH:MM:SS.

import { type Stat, duration, value } from '../parts'

export const lastRun: Stat = {
  label: 'LAST',
  draw: (y, c) => value(y, duration(c.f.lastTurnSeconds)),
}
