// The USAGE section: its rows, in the order drawn. Reorder or remove a row here.

import type { Section } from '../parts'
import { bar5h } from './bar5h'
import { bar7d } from './bar7d'
import { reset5hCountdown } from './reset5hCountdown'
import { resetTime5h } from './resetTime5h'
import { reset7dCountdown } from './reset7dCountdown'

export const usage: Section = {
  title: 'USAGE',
  stats: [bar5h, reset5hCountdown, resetTime5h, bar7d, reset7dCountdown],
}
