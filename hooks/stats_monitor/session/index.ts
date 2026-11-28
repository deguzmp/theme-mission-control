// The SESSION section: its rows, in the order drawn. Reorder or remove a row here.

import type { Section } from '../parts'
import { context } from './context'
import { cost } from './cost'
import { lastRun } from './lastRun'

export const session: Section = {
  title: 'SESSION',
  stats: [context, cost, lastRun],
}
