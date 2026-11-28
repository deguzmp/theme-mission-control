// CACHE · TEMP: a badge for the prompt cache: BUSY while Claude works, WARM for an hour after the last reply, then COLD.

import { COLORS } from '../../palette'
import { round } from '../../svg'
import { type Stat, WARM_MS, badge, value } from '../parts'

export const temp: Stat = {
  label: 'TEMP',
  draw: (y, c) => {
    const { f } = c
    if (f.isWorking) return badge(y, 'BUSY', COLORS.cacheBadgeBusy, '')
    if (f.lastReplyAt === null) return value(y, '—', COLORS.dim)
    const left = WARM_MS - Math.max(0, f.at - f.lastReplyAt)
    if (left <= 0) return badge(y, 'COLD', COLORS.cacheBadgeCold, '')

    // Both badges are drawn: at the moment the cache goes cold, WARM steps away and COLD is already there.
    return (
      badge(y, 'WARM', COLORS.cacheBadgeWarm, `class="expire" style="animation-delay:${round(left / 1000)}s"`) +
      badge(y, 'COLD', COLORS.cacheBadgeCold, `class="arrive" style="animation-delay:${round(left / 1000)}s"`)
    )
  },
}
