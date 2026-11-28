import { expect, mock, test } from 'claude-code/testing'

import { DEFAULT_COLORS } from './palette'
import { RING_COLORS, type Station } from './stations'
import { nameOf, radiusOf } from './steps_monitor/rings'
import { MOST_ARCS, arcDashes } from './steps_monitor/rings/ring'

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

/** The dash pattern the sharp arc of `station`'s ring is drawn with, or undefined while it doesn't circle. */
function dashesOf(source: string, station: Station): string | undefined {
  const found = new RegExp(`class="spin[^"]*" r="${radiusOf(station)}" [^>]*stroke-width="3" stroke-dasharray="([^"]+)"`).exec(source)
  return found?.[1]
}

const around = (station: Station): number => 2 * Math.PI * (radiusOf(station) ?? 0)
const lit = (station: Station): RegExp => new RegExp(`font-weight="700" fill="${DEFAULT_COLORS[RING_COLORS[station]]}">${nameOf(station)}</text>`)

test('arcs share the ring evenly: one for each call, shorter once they would crowd, and never more than MOST_ARCS', () => {
  const lap = 1000
  const parts = (dashes: string): number[] => dashes.split(' ').map(Number)

  // One arc: 22% of the ring, with a whole lap of gap so it never repeats.
  expect(parts(arcDashes(lap, 1))).toEqual([220, 1000])
  // Two and three keep their length, and the pattern repeats exactly once a call around the ring.
  for (const n of [2, 3]) {
    const [arc = 0, gap = 0] = parts(arcDashes(lap, n))
    expect(arc).toBe(220)
    expect(Math.abs((arc + gap) * n - lap) < 0.05).toBe(true)
  }
  // Four would cover 88%, so they share 80% instead and keep gaps between them.
  const [four = 0, fourGap = 0] = parts(arcDashes(lap, 4))
  expect(four).toBe(200)
  expect(fourGap).toBe(50)
  // Past MOST_ARCS, the ring shows MOST_ARCS.
  expect(arcDashes(lap, MOST_ARCS + 4)).toBe(arcDashes(lap, MOST_ARCS))
  expect(arcDashes(lap, 0)).toBe(arcDashes(lap, 1))
})

test('calls side by side circle one arc each, and a parallel call to another station keeps its name lit', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  // Every call waits until the test lets them all end, so they are at work side by side.
  let release: () => void = () => undefined
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  on('tool.call', async () => {
    await gate
    return { result: {} }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'look around' } as never)
  const draw = async (): Promise<string> => {
    const ui = await $.ui.mount(BACKDROP)
    const source = String((await ui.find({ type: 'Svg' }))?.props.source)
    await ui.unmount()
    return source
  }

  // Three reads and a shell command start together.
  const calls = [
    $.tool.call({ tool: 'Read', file_path: '/repo/a.ts' }),
    $.tool.call({ tool: 'Read', file_path: '/repo/b.ts' }),
    $.tool.call({ tool: 'Read', file_path: '/repo/c.ts' }),
    $.tool.call({ tool: 'Bash', command: 'npm run build', description: 'Build it' }),
  ]
  await clock.advance(100)

  // The Files ring circles three arcs, the Shell ring one.
  let source = await draw()
  expect(dashesOf(source, 'files')).toBe(arcDashes(around('files'), 3))
  expect(dashesOf(source, 'shell')).toBe(arcDashes(around('shell'), 1))

  // Once they end, the rings go dark, but both names stay lit: neither write dropped the other's station.
  release()
  await Promise.all(calls)
  await clock.advance(2_000)
  source = await draw()
  expect(dashesOf(source, 'files')).toBeUndefined()
  expect(source).toMatch(lit('files'))
  expect(source).toMatch(lit('shell'))
})
