// Every value the mod keeps in the session's state, and every read and write of them, in one place: the engine lists a
// module's state reads and writes from the file that names each value, and the contract is in ../types.

import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Log, LogEntry, Tally, Turn, Used } from '../types'
import type { Station } from './stations'

const TALLY = { plugin: 'theme-mission-control', key: 'tally' } as const
const TURN = { plugin: 'theme-mission-control', key: 'turn' } as const
/** The stations this task used. Written with `update` too: calls to two stations side by side would otherwise each
 * read the old list and the second write would drop the first's station. */
const USED = atom({ plugin: 'theme-mission-control', key: 'used' } as const, { stations: [] } as Used)
/** The log under the rings. Written with `update`, which retries on a clash, since calls run side by side. */
const LOG = atom({ plugin: 'theme-mission-control', key: 'log' } as const, { entries: [] } as Log)

/** How many calls the log keeps; the drawing shows the newest that fit. */
const LOG_KEEP = 60

// ---- The turn and what it left behind -----------------------------------------------------------------------------

export async function readTally($: EngineInterface): Promise<Tally | undefined> {
  return (await $.state.get(TALLY)).value
}

export async function readTurn($: EngineInterface): Promise<Turn | undefined> {
  return (await $.state.get(TURN)).value
}

/** A task starts: it is under way from `now`, and no station is lit for it yet. */
export async function startTurn($: EngineInterface, now: number): Promise<void> {
  await $.state.set(TURN, { startedAt: now } satisfies Turn)
  await update($, USED, () => ({ stations: [] }))
}

/** A task ends at `now`: how long it took, and when, for LAST and IDLE. */
export async function endTurn($: EngineInterface, now: number): Promise<void> {
  const startedAt = (await readTurn($))?.startedAt ?? 0
  const tally: Tally = { lastTurnSeconds: startedAt > 0 ? Math.round((now - startedAt) / 1000) : 0, lastReplyAt: now }
  await $.state.set(TALLY, tally)
  await $.state.set(TURN, { startedAt: 0 })
}

// ---- The stations this task used ----------------------------------------------------------------------------------

export async function readUsed($: EngineInterface): Promise<Station[]> {
  return (await read($, USED)).stations
}

/** Marks a station as used in this task, so its name stays lit until the next task starts. Never throws. */
export async function markUsed($: EngineInterface, station: Station): Promise<void> {
  try {
    await update($, USED, used => (used.stations.includes(station) ? used : { stations: [...used.stations, station] }))
  } catch {
    // The name lights at the next call to that station instead.
  }
}

// ---- The log ------------------------------------------------------------------------------------------------------

export async function readLog($: EngineInterface): Promise<LogEntry[]> {
  return (await read($, LOG)).entries
}

const newId = (now: number): string => `${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** A row whose background task still runs: it keeps its station's ring lit, so it is never trimmed away. */
const isOpenTask = (x: LogEntry): boolean => x.task !== undefined && x.status === 'run'

/** The newest LOG_KEEP rows, and every open background row however old. */
function trim(entries: LogEntry[]): LogEntry[] {
  let extra = entries.length - LOG_KEEP
  if (extra <= 0) return entries

  return entries.filter(x => {
    if (extra <= 0 || isOpenTask(x)) return true
    extra -= 1
    return false
  })
}

/** Adds a running row to the log and answers its id, or undefined when the log cannot be written. Never throws. */
export async function logStart($: EngineInterface, station: Station, label: string, startedAt: number): Promise<string | undefined> {
  try {
    const id = newId(startedAt)
    const entry: LogEntry = { id, station, label, startedAt, status: 'run' }
    await update($, LOG, log => ({ entries: trim([...log.entries, entry]) }))
    return id
  } catch {
    return undefined
  }
}

/** Closes a row of the log with how it went. A row that started a background task stays open (settleTask closes it). Never throws. */
export async function logEnd($: EngineInterface, id: string | undefined, status: LogEntry['status'], endedAt: number): Promise<void> {
  if (id === undefined) return
  try {
    await update($, LOG, log => ({ entries: log.entries.map(x => (x.id === id && x.task === undefined ? { ...x, status, endedAt } : x)) }))
  } catch {
    // The row stays as running until it scrolls out.
  }
}

/** The call behind a row started background task `task`: the row stays running and names it, until it ends. Never throws. */
export async function logBackground($: EngineInterface, id: string | undefined, task: string): Promise<void> {
  if (id === undefined) return
  try {
    await update($, LOG, log => ({ entries: log.entries.map(x => (x.id === id && x.status === 'run' ? { ...x, task } : x)) }))
  } catch {
    // The row closes as the call itself does.
  }
}

/** Background task `task` ended: its row closes, timed from the call's start. Never throws. */
export async function settleTask($: EngineInterface, task: string, status: LogEntry['status'], endedAt: number): Promise<void> {
  try {
    await update($, LOG, log => {
      if (!log.entries.some(x => x.task === task && isOpenTask(x))) return log
      return { entries: log.entries.map(x => (x.task === task && isOpenTask(x) ? { ...x, status, endedAt } : x)) }
    })
  } catch {
    // The time limit closes it instead.
  }
}

/** Closes background rows still open past `maxMs`: tasks whose end was never reported. Never throws. */
export async function expireTasks($: EngineInterface, now: number, maxMs: number): Promise<void> {
  try {
    await update($, LOG, log => {
      const stale = (x: LogEntry): boolean => isOpenTask(x) && now - x.startedAt > maxMs
      if (!log.entries.some(stale)) return log
      return { entries: log.entries.map(x => (stale(x) ? { ...x, status: 'ok' as const, endedAt: now } : x)) }
    })
  } catch {
    // Tried again at the next poll.
  }
}
