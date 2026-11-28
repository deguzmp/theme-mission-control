import { expect, mock, test } from 'claude-code/testing'

/** The test runner has timers; the plugin's type settings leave them out. */
declare function setTimeout(callback: (...args: never[]) => void, ms: number): unknown

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

const PULSING = /<circle class="wait" /
/** The core, idle or running: drawn without the breathing class. */
const RESTING = /<circle r="54" fill="#/

test('the circle pulses while a question waits on the person, and rests once it is answered', async ($, on) => {
  mock.clock(on)
  let answer: (() => void) | undefined
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  // The question stays open until the test answers it.
  on('tool.call', () => new Promise(resolve => (answer = () => resolve({ result: {} }))) as never)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'build it' } as never)
  const draw = async (): Promise<string> => {
    const ui = await $.ui.mount(BACKDROP)
    const source = String((await ui.find({ type: 'Svg' }))?.props.source)
    await ui.unmount()
    return source
  }

  let source = await draw()
  expect(source).toMatch(RESTING)
  expect(source).not.toMatch(PULSING)

  const asked = $.tool.call({ tool: 'AskUserQuestion', tool_use_id: 'q1', questions: [] } as never)
  for (let i = 0; i < 20 && answer === undefined; i++) await new Promise(r => setTimeout(r, 5))
  source = await draw()
  expect(source).toMatch(PULSING)
  expect(source).not.toMatch(RESTING)

  answer?.()
  await asked
  source = await draw()
  expect(source).toMatch(RESTING)
  expect(source).not.toMatch(PULSING)
})
