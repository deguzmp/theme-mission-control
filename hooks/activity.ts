// Which rings circle now. Kept in the module, not the session's state: it changes many times a second while Claude
// works, and a reload never lands in the middle of a call.

import { STATIONS, type Station } from './stations'

/** A ring keeps circling at least this long, so a call that ends at once is still seen. */
export const LIT_MS = 1_500

// Calls at work on each station, and until when a station stays lit after its last call ended.
const running = new Map<Station, number>()
const litUntil = new Map<Station, number>()

/** The stations whose rings circle at `now`. */
export function activeAt(now: number): Station[] {
  return STATIONS.filter(s => (running.get(s) ?? 0) > 0 || (litUntil.get(s) ?? 0) > now || (s === 'agents' && stepping.size > 0))
}

// ---- Subagents ------------------------------------------------------------------------------------------------------

// The ids of the subagents this session started (from agent.spawn, or a background Agent launch's result), and the
// model steps streaming in each now. The engine's own loops (compaction, memory) carry ids that are in neither, so
// their steps light no Agents ring.
const subagents = new Set<string>()
const stepping = new Map<string, number>()

/** A subagent started under `id`: its model steps light the Agents ring from now on. */
export const subagentKnown = (id: string): void => void subagents.add(id)

/** Whether `id` names a subagent this session started, not one of the engine's own loops. */
export const isSubagent = (id: string): boolean => subagents.has(id)

/**
 * A model step of subagent `id` started: the Agents ring circles while it streams. It adds no arc: the subagent's
 * running Agent call, or its open background row, is its arc.
 */
export function subagentStepStarted(id: string): void {
  stepping.set(id, (stepping.get(id) ?? 0) + 1)
}

/** A model step of subagent `id` that started at `startedAt` ended: the ring keeps circling for what is left of LIT_MS. */
export function subagentStepEnded(id: string, startedAt: number): void {
  const left = (stepping.get(id) ?? 0) - 1
  if (left > 0) stepping.set(id, left)
  else stepping.delete(id)
  litUntil.set('agents', Math.max(litUntil.get('agents') ?? 0, startedAt + LIT_MS))
}

/** How many calls are at work on `station` now, side by side: one arc circles its ring for each. */
export const runningAt = (station: Station): number => running.get(station) ?? 0

/** A call to `station` started. */
export function callStarted(station: Station): void {
  running.set(station, (running.get(station) ?? 0) + 1)
}

/** A call to `station` that started at `startedAt` ended: its ring keeps circling for what is left of LIT_MS. */
export function callEnded(station: Station, startedAt: number): void {
  running.set(station, Math.max(0, (running.get(station) ?? 0) - 1))
  litUntil.set(station, Math.max(litUntil.get(station) ?? 0, startedAt + LIT_MS))
}

// ---- Waiting on the person ----------------------------------------------------------------------------------------

/** Tools that wait on the person for as long as they run: a question for them, a plan for them to approve. */
const ASKING_TOOLS = new Set(['AskUserQuestion', 'ExitPlanMode'])

// Every call under way, by its key, with its tool's name; and the calls waiting on the person now.
const open = new Map<string, string>()
const asking = new Set<string>()

/** A call started. A question or a plan waits on the person from its start. */
export function openCall(key: string, tool: string): void {
  open.set(key, tool)
  if (ASKING_TOOLS.has(tool)) asking.add(key)
}

/** A call ended, however it ended: it waits on no one any more. */
export function closeCall(key: string): void {
  open.delete(key)
  asking.delete(key)
}

/**
 * The app asks the person whether `tool` may run. The ask names only the tool, so it is pinned on the newest call of
 * that tool still under way and not yet waiting. Returns whether the wait changed.
 */
export function permissionAsked(tool: string): boolean {
  const key = [...open].reverse().find(([k, t]) => t === tool && !asking.has(k))?.[0]
  if (key === undefined) return false
  asking.add(key)
  return true
}

/** The call was allowed and runs now: its ask is answered (a question or plan keeps waiting while it runs). */
export function permissionAnswered(key: string): boolean {
  if (!asking.has(key) || ASKING_TOOLS.has(open.get(key) ?? '')) return false
  asking.delete(key)
  return true
}

/** Whether anything waits on the person now: a permission prompt, a question or a plan to approve. */
export const isWaiting = (): boolean => asking.size > 0
