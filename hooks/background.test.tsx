import { expect, mock, test } from 'claude-code/testing'
import { radiusOf } from './steps_monitor/rings'

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

/** The Shell ring circling slowly: lit only by a background task. */
const SLOW_SHELL = new RegExp(`class="spin slow" r="${radiusOf('shell')}"`)
/** The Shell ring circling at any speed. */
const ANY_SHELL = new RegExp(`class="spin[^"]*" r="${radiusOf('shell')}"`)
/** The server's row: still running, or closed with a time. */
const ROW_RUNNING = />Serve the preview<\/text><text [^>]*>running<\/text>/
const ROW_CLOSED = />Serve the preview<\/text><text [^>]*>\d+(\.\d)? s<\/text>/

test('a background shell keeps its row running and its ring circling until TaskStop ends it', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  // The launch answers at once with the task's id, as the Bash tool does for run_in_background.
  on('tool.call', (_, e) => (e.tool === 'Bash' ? { result: { backgroundTaskId: 'bg42' } } : { result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'preview it' } as never)
  await $.tool.call({ tool: 'Bash', command: 'node serve.mjs', description: 'Serve the preview', run_in_background: true })

  // Long after the launch, the task still runs: the row says so and the ring circles slowly.
  await clock.advance(10_000)
  let ui = await $.ui.mount(BACKDROP)
  let source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(ROW_RUNNING)
  expect(source).toMatch(SLOW_SHELL)
  await ui.unmount()

  // Stopping it closes the row, timed from the launch, and the ring goes dark.
  await $.tool.call({ tool: 'TaskStop', task_id: 'bg42' } as never)
  ui = await $.ui.mount(BACKDROP)
  source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(ROW_CLOSED)
  expect(source).not.toMatch(ANY_SHELL)
  await ui.unmount()
})

test('a background task\'s notice closes its row', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: { backgroundTaskId: 'bg7' } }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'node serve.mjs', description: 'Serve the preview', run_in_background: true })
  await clock.advance(5_000)

  // The task reports back: a turn starts with its notice as the text.
  await $.turn.start({ turnId: 't2', text: '<task-notification><task-id>bg7</task-id><status>completed</status></task-notification>' } as never)

  const ui = await $.ui.mount(BACKDROP)
  const source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).toMatch(ROW_CLOSED)
  expect(source).not.toMatch(ANY_SHELL)
  await ui.unmount()
})

test('a background task never reported as ended is closed after three hours', async ($, on) => {
  // No session start here, so none of its timers run: the next task's start is what closes the stale row.
  const clock = mock.clock(on)
  on('session.usage', () => ({ value: USAGE }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: { backgroundTaskId: 'bg9' } }))

  await $.tool.call({ tool: 'Bash', command: 'node serve.mjs', description: 'Serve the preview', run_in_background: true })
  await clock.advance(3 * 3_600_000 + 60_000)
  await $.turn.start({ turnId: 't3', prompt: 'next task' } as never)

  const ui = await $.ui.mount(BACKDROP)
  const source = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(source).not.toMatch(ROW_RUNNING)
  expect(source).not.toMatch(ANY_SHELL)
  await ui.unmount()
})
