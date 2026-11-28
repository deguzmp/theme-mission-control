// The Files ring: reading, writing and searching files, by tool or by shell command.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const files: RingSpec = {
  station: 'files',
  name: 'Files',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('files')
  },
  spinsSlow: false,
}
