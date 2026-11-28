// The figures the backdrop is drawn from: their shape, how they are read from the session, and what counts as a change
// worth a redraw. A redraw flashes the whole backdrop, so only a real change draws again.

import type { EngineInterface } from 'claude-code'

import type { LogEntry } from '../types'
import { activeAt, isWaiting, runningAt } from './activity'
import { readLog, readTally, readTurn, readUsed } from './state'
import { STATIONS, type Station } from './stations'

export type Limit = { percent: number; resetsAt: number | null }

/** How far in from each edge, in pixels, the stats monitor (left) and the steps monitor (right) stand. */
export type Layout = { left: number; right: number }

export const DEFAULT_LAYOUT: Layout = { left: 300, right: 480 }

export type Figures = {
  /** When the figures were read, ms since epoch. */
  at: number
  layout: Layout
  /** The stations at work now: a call under way or just ended, or a background task still running. */
  active: readonly Station[]
  /** The stations at work only through a background task: their rings circle slowly. */
  background: readonly Station[]
  /** How many arcs circle each active station's ring: one a call or background task at work there side by side, at least one. */
  arcs: Readonly<Partial<Record<Station, number>>>
  /** Whether something waits on the person: a permission prompt, a question or a plan to approve. The circle pulses. */
  isWaiting: boolean
  /** Whether a ring is lit by a call under way or just ended (not only by background tasks): it darkens on a timer. */
  isBusy: boolean
  /** The stations the current task called, or the last task once it ended: their names stay lit. */
  used: readonly Station[]
  /** The newest calls, oldest first, for the log under the rings. */
  log: readonly LogEntry[]
  isWorking: boolean
  contextPercent: number | null
  contextTokens: number | null
  usd: number | null
  lastTurnSeconds: number | null
  lastReplyAt: number | null
  fiveHour: Limit | null
  sevenDay: Limit | null
}

export const NO_FIGURES: Figures = {
  at: 0,
  layout: DEFAULT_LAYOUT,
  active: [],
  background: [],
  arcs: {},
  isBusy: false,
  isWaiting: false,
  used: [],
  log: [],
  isWorking: false,
  contextPercent: null,
  contextTokens: null,
  usd: null,
  lastTurnSeconds: null,
  lastReplyAt: null,
  fiveHour: null,
  sevenDay: null,
}

function limitOf(limits: readonly { kind: string; percentUsed: number; resetsAt?: string }[], kind: string): Limit | null {
  const found = limits.find(limit => limit.kind === kind)
  if (found === undefined) return null
  const at = found.resetsAt === undefined ? NaN : Date.parse(found.resetsAt)

  return { percent: found.percentUsed, resetsAt: Number.isNaN(at) ? null : at }
}

/** Reads every figure the backdrop shows, now. Throws when the session cannot be read; the caller keeps the old ones. */
export async function collect($: EngineInterface, layout: Layout): Promise<Figures> {
  const now = await $.clock.now()
  const usage = await $.session.usage()
  const tally = await readTally($)
  const turn = await readTurn($)
  const used = await readUsed($)
  const log = await readLog($)
  const busy = activeAt(now)
  const openTasks = log.filter(x => x.task !== undefined && x.status === 'run').map(x => x.station)
  const tasks = new Set(openTasks)
  const active = STATIONS.filter(s => busy.includes(s) || tasks.has(s))
  // A ring lit only by a call that just ended still shows one arc.
  const arcs = Object.fromEntries(active.map(s => [s, Math.max(1, runningAt(s) + openTasks.filter(t => t === s).length)]))

  return {
    at: now,
    layout,
    active,
    background: STATIONS.filter(s => tasks.has(s) && !busy.includes(s)),
    arcs,
    isBusy: busy.length > 0,
    isWaiting: isWaiting(),
    used: STATIONS.filter(s => used.includes(s)),
    log,
    isWorking: (turn?.startedAt ?? 0) > 0,
    contextPercent: usage.context.percent ?? null,
    contextTokens: usage.context.tokens ?? null,
    usd: usage.cost?.usd ?? null,
    lastTurnSeconds: tally?.lastTurnSeconds ?? null,
    lastReplyAt: tally?.lastReplyAt ?? null,
    fiveHour: limitOf(usage.rateLimits, 'five_hour'),
    sevenDay: limitOf(usage.rateLimits, 'seven_day'),
  }
}

/** What the picture shows, less what keeps time by itself: when it is the same, nothing is drawn again. */
export const signature = (f: Figures): string =>
  JSON.stringify([
    f.layout,
    f.active,
    f.background,
    f.active.map(s => f.arcs[s] ?? 1),
    f.used,
    f.isWaiting,
    f.log.map(x => `${x.id}:${x.status}`),
    f.isWorking,
    f.contextPercent,
    f.contextTokens === null ? null : Math.round(f.contextTokens / 1000),
    f.usd === null ? null : Math.round(f.usd * 100),
    f.lastTurnSeconds,
    f.lastReplyAt,
    f.fiveHour?.percent,
    f.fiveHour?.resetsAt,
    f.sevenDay?.percent,
    f.sevenDay?.resetsAt,
  ])
