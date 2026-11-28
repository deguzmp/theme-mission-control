// The Browser ring: the browser and computer-use tools.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const browser: RingSpec = {
  station: 'browser',
  name: 'Browser',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('browser')
  },
  spinsSlow: false,
}
