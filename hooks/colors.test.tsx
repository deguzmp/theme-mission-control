import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

const PANEL = (color: string): string => `rx="10" fill="${color}"`

test('/theme-mission-control color sets a color, keeps it in the store, and resets it', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const svg = async (): Promise<string> => {
    const ui = await $.ui.mount(BACKDROP)
    const source = String((await ui.find({ type: 'Svg' }))?.props.source)
    await ui.unmount()
    return source
  }
  const run = async (args: string): Promise<string> => String((await $.command.run({ command: 'theme-mission-control', args } as never))?.text)

  expect(await svg()).toContain(PANEL('#1d2739'))

  // The name is matched whatever its case; the panels redraw in the new color.
  expect(await run('color StatsPanel #F0F0F0')).toContain('statsPanel is now #f0f0f0')
  expect(await svg()).toContain(PANEL('#f0f0f0'))
  expect(await svg()).not.toContain(PANEL('#1d2739'))
  expect(await run('color')).toContain('(set; default #1d2739)')

  // Bad names and values change nothing.
  expect(await run('color nope #fff')).toContain('No color named "nope"')
  expect(await run('color statsPanel red')).toContain("isn't a color")
  expect(await svg()).toContain(PANEL('#f0f0f0'))

  expect(await run('color statsPanel reset')).toContain('back to its default, #1d2739')
  expect(await svg()).toContain(PANEL('#1d2739'))

  // Several colors can be set at once, and color reset clears them all.
  await run('color blue #123456')
  expect(await run('color')).toContain('#123456')
  await run('color reset')
  expect(await run('color')).not.toContain('(set;')
})
