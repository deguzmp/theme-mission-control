// The Memory ring: memory folders, the vault, and memory skills and servers.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const memory: RingSpec = {
  station: 'memory',
  name: 'Memory',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('memory')
  },
  spinsSlow: false,
}
