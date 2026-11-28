// The Agents ring: handing work to a subagent or workflow, and every step a subagent's model writes, so it circles for
// as long as a subagent works, even one that runs in the background. It circles slowly, like the model.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const agents: RingSpec = {
  station: 'agents',
  name: 'Agents',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('agents')
  },
  spinsSlow: true,
}
