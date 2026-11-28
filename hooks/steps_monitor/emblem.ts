// The emblem component: a circle at the centre of the rings, drawn as a solid core inside a soft glow, in one of three
// states. Drawn around (0, 0), in the rings' own units.
//
// - Idle: a steady blue glow and a dim core.
// - Running (a turn under way): a steady yellow glow and a bright core.
// - Waiting (a permission prompt, a question, or a plan to approve): a red glow and core that breathe together. This wins
//   over running, and is the only state that moves, so it stands out. The breathing is CSS (`.glow` and `.wait` in
//   scene.ts), so it costs no redraws, and stops under reduced motion, where the waiting circle still reads apart by its
//   colour.

import { COLORS } from '../palette'

/** The circle's radius, in the rings' own units. 72 leaves room inside the innermost ring (radius 118). */
const RADIUS = 72
/** How far the glow reaches, as a multiple of RADIUS. It fades to nothing at its edge, inside the inner ring. */
const GLOW = 1.45
/** The core's radius, as a multiple of RADIUS. */
const CORE = 0.75

export type EmblemState = 'idle' | 'running' | 'waiting'

/** How each state looks: its colour, how strong its glow is at the centre, and how solid its core is. */
type Look = { color: string; glow: number; core: number; breathes: boolean }

function lookOf(state: EmblemState): Look {
  switch (state) {
    case 'waiting':
      return { color: COLORS.emblemWaiting, glow: 0.3, core: 0.85, breathes: true }
    case 'running':
      return { color: COLORS.emblemRunning, glow: 0.26, core: 0.8, breathes: false }
    case 'idle':
      return { color: COLORS.emblem, glow: 0.14, core: 0.28, breathes: false }
  }
}

export function emblemState(isWaiting: boolean, isWorking: boolean): EmblemState {
  return isWaiting ? 'waiting' : isWorking ? 'running' : 'idle'
}

export function emblem(state: EmblemState): string {
  const { color, glow, core, breathes } = lookOf(state)

  return (
    // A glow that fades out from the centre with no hard edge, under a solid core. Only one emblem is ever drawn, so its
    // gradient id is fixed.
    `<defs><radialGradient id="emblem-glow">` +
    `<stop offset="0" stop-color="${color}" stop-opacity="${glow}"/>` +
    `<stop offset=".7" stop-color="${color}" stop-opacity="${round2(glow * 0.47)}"/>` +
    `<stop offset="1" stop-color="${color}" stop-opacity="0"/>` +
    `</radialGradient></defs>` +
    `<circle${breathes ? ' class="glow"' : ''} r="${RADIUS * GLOW}" fill="url(#emblem-glow)"/>` +
    `<circle${breathes ? ' class="wait"' : ''} r="${RADIUS * CORE}" fill="${color}" fill-opacity="${core}"/>`
  )
}

const round2 = (n: number): number => Math.round(n * 100) / 100
