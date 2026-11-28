// The Network ring: web fetch and search, MCP servers, and shell commands that reach the network.

import { ringHue } from '../../stations'
import type { RingSpec } from './ring'

export const network: RingSpec = {
  station: 'network',
  name: 'Network',
  // A getter, so a colour set with /theme-mission-control color reaches the ring. The colour itself is set in stations.ts.
  get hue() {
    return ringHue('network')
  },
  spinsSlow: false,
}
