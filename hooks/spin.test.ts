import { expect, test } from 'claude-code/testing'

import { progressRings, radiusOf } from './steps_monitor/rings'
import { SLOW_S, SPIN_S, spinDelay } from './steps_monitor/rings/ring'

/** The delay the arcs of `station`'s ring were drawn with, in seconds, or undefined when it has no spinning arc. */
function delayOf(source: string, station: Parameters<typeof radiusOf>[0]): number | undefined {
  const found = new RegExp(`class="spin[^"]*" r="${radiusOf(station)}" style="animation-delay:-([\\d.]+)s"`).exec(source)
  return found === null ? undefined : Number(found[1])
}

const rings = (at: number, active: Parameters<typeof radiusOf>[0][], background: Parameters<typeof radiusOf>[0][] = []) =>
  progressRings({ at, active, background, arcs: {}, used: [] })

test('a spinning arc carries on from where it stood at each redraw instead of starting over', () => {
  // Drawn 0.4 s apart, the Shell arc is drawn 0.4 s further into its lap, so a redraw doesn't send it back to the start.
  expect(delayOf(rings(10_000, ['shell']), 'shell')).toBe(spinDelay(10_000, SPIN_S))
  expect(Math.abs(spinDelay(10_400, SPIN_S) - (spinDelay(10_000, SPIN_S) + 0.4)) < 0.011).toBe(true)
  // A whole lap later it is in the same place.
  expect(delayOf(rings(10_000 + SPIN_S * 1000, ['shell']), 'shell')).toBe(delayOf(rings(10_000, ['shell']), 'shell'))

  // A slow ring (the model, or one lit only by a background task) keeps time with its own, longer lap.
  expect(delayOf(rings(3_000, ['model']), 'model')).toBe(spinDelay(3_000, SLOW_S))
  expect(delayOf(rings(3_000, ['shell'], ['shell']), 'shell')).toBe(spinDelay(3_000, SLOW_S))

  // The delay always falls within one lap, and an idle ring has no spinning arc at all.
  for (const at of [0, 1, 1_599, 1_600, 1_764_400_000_123]) {
    const delay = spinDelay(at, SPIN_S)
    expect(delay >= 0 && delay <= SPIN_S).toBe(true)
  }
  expect(delayOf(rings(10_000, ['shell']), 'files')).toBeUndefined()
})
