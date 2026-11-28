// The Model ring: the model writing a step, the main loop's or a subagent's. It circles slowly.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const model: RingSpec = {
  station: 'model',
  name: 'Model',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('model')
  },
  spinsSlow: true,
}
