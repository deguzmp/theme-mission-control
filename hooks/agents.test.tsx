import { expect, mock, test } from 'claude-code/testing'

import { radiusOf } from './steps_monitor/rings'
import { arcDashes } from './steps_monitor/rings/ring'

const BACKDROP = {
  plugin: 'theme-mission-control',
  component: 'Backdrop',
  surface: 'desktop',
  props: { scene: 'mission-control', plugin: 'theme-mission-control', glass: false },
} as const

const USAGE = { startedAt: 0, context: { tokens: 50_000, window: 1_000_000, percent: 5 }, rateLimits: [], cost: { usd: 0.5 } }

/** The Agents ring's sharp arc: its dash pattern, or undefined while it doesn't circle. */
function agentArcs(source: string): string | undefined {
  return new RegExp(`class="spin slow" r="${radiusOf('agents')}" [^>]*stroke-width="3" stroke-dasharray="([^"]+)"`).exec(source)?.[1]
}
const AGENTS_AROUND = 2 * Math.PI * (radiusOf('agents') ?? 0)
const running = (label: string): RegExp => new RegExp(`>${label}</text><text [^>]*>running</text>`)
const closed = (label: string): RegExp => new RegExp(`>${label}</text><text [^>]*>\\d+(\\.\\d)? s</text>`)

test('a background subagent keeps its row running and the Agents ring circling until its own turn completes', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'theme-mission-control' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  // The Agent tool launches in the background and answers at once with the subagent's id, as it does in the app.
  let launched = 0
  on('tool.call', (_, e) => {
    if (e.tool !== 'Agent') return { result: {} }
    launched += 1
    return { result: { status: 'async_launched', agentId: `sub${launched}`, description: String((e as never as { description: string }).description) } }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', prompt: 'survey it' } as never)
  const draw = async (): Promise<string> => {
    const ui = await $.ui.mount(BACKDROP)
    const source = String((await ui.find({ type: 'Svg' }))?.props.source)
    await ui.unmount()
    return source
  }

  await $.tool.call({ tool: 'Agent', description: 'Survey the hooks', prompt: 'look', run_in_background: true } as never)
  await $.tool.call({ tool: 'Agent', description: 'Survey the tests', prompt: 'look', run_in_background: true } as never)

  // Long after both launches, both subagents still work: their rows run, and the ring circles one slow arc each.
  await clock.advance(10_000)
  let source = await draw()
  expect(source).toMatch(running('Survey the hooks'))
  expect(source).toMatch(running('Survey the tests'))
  expect(agentArcs(source)).toBe(arcDashes(AGENTS_AROUND, 2))

  // The first one's turn completes: its row closes with its time, and one arc goes on for the other.
  await $.turn.complete({ turnId: 's1', agentId: 'sub1', answer: 'done', durationMs: 10_000, isAborted: false, reason: 'answer' } as never)
  source = await draw()
  expect(source).toMatch(closed('Survey the hooks'))
  expect(source).toMatch(running('Survey the tests'))
  expect(agentArcs(source)).toBe(arcDashes(AGENTS_AROUND, 1))

  // The second ends with an error: its row closes as failed, and the ring goes dark.
  await clock.advance(1_000)
  await $.turn.complete({ turnId: 's2', agentId: 'sub2', answer: '', durationMs: 11_000, isAborted: false, reason: 'error' } as never)
  await clock.advance(2_000)
  source = await draw()
  expect(source).not.toMatch(running('Survey the tests'))
  expect(source).toMatch(/fill="#e5383b"[^>]*>[^<]*<text[^>]*>✕<\/text><text [^>]*>Agents<\/text><text [^>]*>Survey the tests<\/text>/)
  expect(agentArcs(source)).toBeUndefined()
})
