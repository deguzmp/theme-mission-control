// CACHE · RECACHE: what re-caching the context would cost, in tokens: the context's size now.

import { type Stat, value } from '../parts'

const tokens = (count: number | null): string => (count === null ? '—' : count >= 1000 ? `${Math.round(count / 1000)}K TOK` : `${count} TOK`)

export const recache: Stat = {
  label: 'RECACHE',
  draw: (y, c) => value(y, tokens(c.f.contextTokens)),
}
