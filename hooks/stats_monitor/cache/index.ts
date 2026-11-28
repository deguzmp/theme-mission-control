// The CACHE section: its rows, in the order drawn. Reorder or remove a row here.

import type { Section } from '../parts'
import { idle } from './idle'
import { recache } from './recache'
import { temp } from './temp'

export const cache: Section = {
  title: 'CACHE',
  stats: [temp, idle, recache],
}
