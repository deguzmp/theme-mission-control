import { expect, mock, test, type TestBody } from 'claude-code/testing'
import { DEFAULT_COLORS } from './palette'
import { RING_COLORS, type Station } from './stations'
import { nameOf, radiusOf } from './steps_monitor/rings'

/** A station's name lit in its ring's own colour, or dim. */
const lit = (station: Station): RegExp => new RegExp(`font-weight="700" fill="${DEFAULT_COLORS[RING_COLORS[station]]}">${nameOf(station)}</text>`)
const dim = (name: string): RegExp => new RegExp(`font-weight="400" fill="#8a96ab">${name}</text>`)

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

const LIT_SHELL = lit('shell')
const DIM_SHELL = /font-weight="400" fill="#8a96ab">Shell<\/text>/

test('a shell call lights the Shell ring and its name, and the name stays lit after the ring goes dark', async ($, on) => {
  // The engine beneath the mod: the answers its session start, figures and the call need.
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'build it' } as never)

  let ui = await $.ui.mount(BACKDROP)
  let source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(DIM_SHELL)
  await ui.unmount()

  await $.tool.call({ tool: 'Bash', command: 'npm run build', description: 'Build the site & check it' })

  // Right after the call: the ring circles (a spinning arc in its colour) and the name is lit.
  ui = await $.ui.mount(BACKDROP)
  source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(LIT_SHELL)
  expect(source).toMatch(new RegExp(`class="spin" r="${radiusOf('shell')}"`))
  // The log under the rings has a done row for it: its station, its description (made safe for the SVG) and a time.
  expect(source).toMatch(/>Shell<\/text><text [^>]*>Build the site &amp; check it<\/text><text [^>]*>\d+ ms<\/text>/)
  await ui.unmount()

  // Once the ring's least time is over it goes dark, but the name stays lit for the rest of the task.
  await clock.advance(2_000)
  ui = await $.ui.mount(BACKDROP)
  source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).not.toMatch(new RegExp(`class="spin" r="${radiusOf('shell')}"`))
  expect(source).toMatch(LIT_SHELL)
  await ui.unmount()

  // The next task starts with every name dim again.
  await $.turn.start({ turnId: 't2', prompt: 'again' } as never)
  ui = await $.ui.mount(BACKDROP)
  source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(DIM_SHELL)
  await ui.unmount()
})

/** Starts a session and a task with the engine answers the theme needs, and gives back how to read the drawing. */
async function started($: Parameters<TestBody>[0], on: Parameters<TestBody>[1]) {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: {} }))
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'agent-1' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'build it' } as never)

  const draw = async (): Promise<string> => {
    const ui = await $.ui.mount(BACKDROP)
    const source = String((await ui.find({ type: 'Svg' }))?.props.source)
    await ui.unmount()
    return source
  }
  // Moves past the time a ring keeps circling after its call, so its name is lit only by use.
  const settle = (): Promise<unknown> => clock.advance(2_000)

  return { draw, settle }
}


test('a skill lights the Skills ring, and a memory skill lights Memory instead', async ($, on) => {
  const { draw, settle } = await started($, on)
  expect(await draw()).toMatch(dim('Skills'))

  await $.tool.call({ tool: 'Skill', skill: 'frontend-design' } as never)
  let source = await draw()
  expect(source).toMatch(lit('skills'))
  expect(source).toMatch(new RegExp(`class="spin" r="${radiusOf('skills')}"`))
  expect(source).toMatch(dim('Memory'))

  await settle()
  await $.turn.start({ turnId: 't2', prompt: 'again' } as never)
  await $.tool.call({ tool: 'Skill', skill: 'brain:remember' } as never)
  source = await draw()
  expect(source).toMatch(lit('memory'))
  expect(source).toMatch(dim('Skills'))
})

test('handing work to a subagent and its steps light the Agents ring; the main loop\'s steps do not', async ($, on) => {
  const { draw, settle } = await started($, on)
  const step = async (agentId?: string): Promise<void> => {
    const e = { turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1, ...(agentId === undefined ? {} : { agentId }) }
    for await (const _ of $.turn.step(e as never)) void _
  }

  await step()
  let source = await draw()
  expect(source).toMatch(lit('model'))
  expect(source).toMatch(dim('Agents'))

  await $.tool.call({ tool: 'Agent', description: 'Survey the hooks', prompt: 'look' } as never)
  source = await draw()
  expect(source).toMatch(lit('agents'))
  expect(source).toMatch(new RegExp(`class="spin slow" r="${radiusOf('agents')}"`))
  expect(source).toMatch(/>Agents<\/text><text [^>]*>Survey the hooks<\/text>/)

  // A loop no spawn named (the engine's own: compaction, memory) lights the Model ring but not Agents.
  await settle()
  await $.turn.start({ turnId: 't2', prompt: 'again' } as never)
  expect(await draw()).toMatch(dim('Agents'))
  await step('engine-compact')
  source = await draw()
  expect(source).toMatch(lit('model'))
  expect(source).toMatch(dim('Agents'))

  // A subagent this session spawned: each of its steps circles the ring again.
  await settle()
  await $.turn.start({ turnId: 't3', prompt: 'again' } as never)
  await $.agent.spawn({ subagentType: 'Explore', prompt: 'look', description: 'Survey' } as never)
  await step('agent-1')
  source = await draw()
  expect(source).toMatch(lit('agents'))
  expect(source).toMatch(new RegExp(`class="spin slow" r="${radiusOf('agents')}"`))
})
