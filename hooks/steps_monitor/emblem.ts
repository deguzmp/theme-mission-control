// The emblem component: a circle at the centre of the rings. It rests while Claude works or idles, and pulses while
// something waits on the person: a permission prompt, a question, or a plan to approve. Drawn around (0, 0), in the
// rings' own units. The pulse is CSS (`.wait` in scene.ts), so it costs no redraws, and stops under reduced motion,
// where the waiting circle still reads apart by its colour and fill.

import { COLORS } from '../palette'

/** The circle's radius, in the rings' own units. 72 leaves room inside the innermost ring (radius 118). */
const RADIUS = 72

export function emblem(isWaiting: boolean): string {
  if (!isWaiting) {
    return `<circle r="${RADIUS}" fill="${COLORS.emblem}" fill-opacity=".06" stroke="${COLORS.emblem}" stroke-opacity=".55" stroke-width="3"/>`
  }

  return (
    // A halo that swells and fades, over a steady ring and a solid core that breathes with it.
    `<circle class="halo" r="${RADIUS}" fill="${COLORS.emblemWaiting}" fill-opacity=".22"/>` +
    `<circle r="${RADIUS}" fill="none" stroke="${COLORS.emblemWaiting}" stroke-width="4"/>` +
    `<circle class="wait" r="${RADIUS * 0.55}" fill="${COLORS.emblemWaiting}"/>`
  )
}
