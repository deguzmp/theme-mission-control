import { expect, test } from 'claude-code/testing'

import { DEFAULT_COLORS } from './palette'
import { emblem, emblemState } from './steps_monitor/emblem'

test('the circle glows blue while idle, yellow while running, and red while something waits, which wins', () => {
  expect(emblemState(false, false)).toBe('idle')
  expect(emblemState(false, true)).toBe('running')
  expect(emblemState(true, true)).toBe('waiting')
  expect(emblemState(true, false)).toBe('waiting')

  const idle = emblem('idle')
  const running = emblem('running')
  const waiting = emblem('waiting')
  expect(idle).toContain(`stop-color="${DEFAULT_COLORS.emblem}"`)
  expect(running).toContain(`stop-color="${DEFAULT_COLORS.emblemRunning}"`)
  expect(waiting).toContain(`stop-color="${DEFAULT_COLORS.emblemWaiting}"`)

  // Only the waiting circle breathes, so it is the one that moves.
  expect(idle).not.toContain('class="wait"')
  expect(running).not.toContain('class="wait"')
  expect(waiting).toContain('class="wait"')
})
