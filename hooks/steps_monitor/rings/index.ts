// The progress rings component: which rings are shown and in what order, and drawing them around (0, 0) in their own
// RING_UNITS-wide box (steps_monitor/index.ts scales it, with the emblem, to its size on screen). Each ring's name, hue and
// speed are in its own file.

import { STATIONS, type Station } from '../../stations'
import { agents } from './agents'
import { browser } from './browser'
import { files } from './files'
import { memory } from './memory'
import { model } from './model'
import { network } from './network'
import { type RingSpec, ringArc, ringName } from './ring'
import { shell } from './shell'
import { skills } from './skills'

/** How wide the rings' own units are. */
export const RING_UNITS = 640
/** The outermost ring's radius, and the room from one ring to the next, in the rings' own units. */
const OUTER_RADIUS = 300
// 26 fits eight rings and keeps the innermost (radius 118) clear of the emblem; 32 would bring it to 76.
const RING_STEP = 26

/** Every station's ring. A station with no ring here is a type error. */
const SPECS: Record<Station, RingSpec> = { model, agents, memory, skills, files, browser, network, shell }

/** Every ring, innermost first. The order comes from STATIONS in stations.ts (outermost first): reorder them there. */
const ORDER: readonly RingSpec[] = [...STATIONS].reverse().map(station => SPECS[station])

/** Rings not drawn. Their calls still show in the process log. To hide one, add its station, e.g. 'browser'. */
const HIDDEN: readonly Station[] = []

/** The rings drawn, innermost first. */
const SHOWN = ORDER.filter(spec => !HIDDEN.includes(spec.station))

/** A station's name, as its ring and the process log write it. */
export function nameOf(station: Station): string {
  return ORDER.find(spec => spec.station === station)?.name ?? station
}

/** The radius a station's ring is drawn at, in the rings' own units, or undefined for a hidden ring. */
export function radiusOf(station: Station): number | undefined {
  const fromOutside = [...SHOWN].reverse().findIndex(spec => spec.station === station)
  return fromOutside < 0 ? undefined : OUTER_RADIUS - fromOutside * RING_STEP
}

/** What the rings show: which stations work now, which only through a background task, and which this task used. */
export type RingState = {
  /** When the figures were read, ms since epoch: the spinning arcs are drawn in phase with it. */
  at: number
  active: readonly Station[]
  background: readonly Station[]
  /** How many arcs circle each active ring: one a call at work there side by side. Missing means one. */
  arcs: Readonly<Partial<Record<Station, number>>>
  used: readonly Station[]
}

/** Every shown ring, outermost first, then every name over them, so no ring crosses a name. Centred on (0, 0). */
export function progressRings(state: RingState): string {
  // The outermost shown ring keeps OUTER_RADIUS; each one in sits RING_STEP closer to the centre.
  const outerFirst = [...SHOWN].reverse().map((spec, i) => ({ spec, radius: OUTER_RADIUS - i * RING_STEP }))
  const arcs = outerFirst
    .map(({ spec, radius }) => ringArc(spec, radius, state.active.includes(spec.station), state.background.includes(spec.station), state.at, state.arcs[spec.station] ?? 1))
    .join('')
  const names = outerFirst
    .map(({ spec, radius }) => ringName(spec, radius, state.used.includes(spec.station), state.active.includes(spec.station)))
    .join('')

  return arcs + names
}
