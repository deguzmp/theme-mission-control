// SESSION · COST: what the session has cost so far, in dollars.

import { type Stat, value } from '../parts'

const money = (usd: number | null): string => (usd === null ? '—' : `$ ${usd.toFixed(2)}`)

export const cost: Stat = {
  label: 'COST',
  draw: (y, c) => value(y, money(c.f.usd)),
}
