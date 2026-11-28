// The Skills ring: a skill loaded to follow its instructions. Memory skills (remember, recall) light Memory instead.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const skills: RingSpec = {
  station: 'skills',
  name: 'Skills',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('skills')
  },
  spinsSlow: false,
}
