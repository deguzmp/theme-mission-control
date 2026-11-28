// The Shell ring: shell commands that are no file or network work (stations.ts decides).

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const shell: RingSpec = {
  station: 'shell',
  name: 'Shell',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('shell')
  },
  spinsSlow: false,
}
