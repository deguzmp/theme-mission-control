// The emblem component: a circle at the centre of the rings. It rests while Claude works or idles, and pulses while
// something waits on the person: a permission prompt, a question, or a plan to approve. Drawn around (0, 0), in the
// rings' own units. The pulse is CSS (`.glow` and `.wait` in scene.ts), so it costs no redraws, and stops under reduced motion,
// where the waiting circle still reads apart by its colour and fill.

import { COLORS } from '../palette'

/** The circle's radius, in the rings' own units. 72 leaves room inside the innermost ring (radius 118). */
const RADIUS = 72
/** How far the waiting glow reaches, as a multiple of RADIUS. It fades to nothing at its edge, inside the inner ring. */
const GLOW = 1.45
/** The waiting core's radius, as a multiple of RADIUS. */
const CORE = 0.75

export function emblem(isWaiting: boolean): string {
  if (!isWaiting) {
    return `<circle r="${RADIUS}" fill="${COLORS.emblem}" fill-opacity=".06" stroke="${COLORS.emblem}" stroke-opacity=".55" stroke-width="3"/>`
  }

  const red = COLORS.emblemWaiting

  return (
    // A soft glow that fades out from the centre and slowly brightens and dims (`.glow`), under a core that breathes
    // with it (`.wait`). No outline: the gradient has no hard edge, so nothing flashes. Only one emblem is ever drawn,
    // so its gradient id is fixed.
    `<defs><radialGradient id="emblem-glow">` +
    `<stop offset="0" stop-color="${red}" stop-opacity=".3"/>` +
    `<stop offset=".7" stop-color="${red}" stop-opacity=".14"/>` +
    `<stop offset="1" stop-color="${red}" stop-opacity="0"/>` +
    `</radialGradient></defs>` +
    `<circle class="glow" r="${RADIUS * GLOW}" fill="url(#emblem-glow)"/>` +
    `<circle class="wait" r="${RADIUS * CORE}" fill="${red}" fill-opacity=".85"/>`
  )
}
