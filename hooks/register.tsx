// theme-mission-control (Mission Control): a navy look with a backdrop of eight rings, one ring a station (model, agents,
// memory, skills, files, browser, network, shell), a log of the latest calls under the rings, and a HUD of the session's figures.
//
// This file is the engine side only: the look, the hooks that follow Claude's work, the command, and the redraw.
// What is drawn is in scene.ts and the parts it places; what is read is in figures.ts; what is kept is in state.ts;
// which rings circle is in activity.ts; which ring a call lights is in stations.ts.

import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { LogEntry } from '../types'
import {
  callEnded,
  callStarted,
  closeCall,
  isSubagent,
  isWaiting,
  openCall,
  permissionAnswered,
  permissionAsked,
  subagentKnown,
  subagentStepEnded,
  subagentStepStarted,
} from './activity'
import { DEFAULT_LAYOUT, type Figures, type Layout, NO_FIGURES, collect, signature } from './figures'
import { makeColors } from './make-colors.js'
import { COLORS, COLOR_NAMES, type ColorOverrides, DEFAULT_COLORS, applyColors, cleanOverrides, colorName, isHex } from './palette'
import { sceneSvg } from './scene'
import { endTurn, expireTasks, logBackground, logEnd, logStart, markUsed, settleTask, startTurn } from './state'
import { type Station, backgroundTaskOf, labelOf, shortModel, stationOf, stoppedTaskOf, taskNotice } from './stations'

const COMMAND = 'theme-mission-control'
const SCENE = 'mission-control'
/** Which version of the code is running, as `/theme-mission-control status` reports it. Change it with every change. */
const BUILD = '2026-11-29.26 mission control'
/** How often the usage figures are looked at again; the picture is drawn only when they differ. */
const POLL_MS = 30_000
/** How often a lit ring is looked at again, to darken it once its time is over. */
const DARKEN_MS = 250
/** A background task whose end was never reported (no notice, no TaskStop) is closed after this long. */
const TASK_MAX_MS = 3 * 3_600_000

/** Background task `task` ended: its row closes and its ring stops, unless another task keeps it lit. Never throws. */
async function taskEnded($: EngineInterface, task: string, status: LogEntry['status']): Promise<void> {
  try {
    await settleTask($, task, status, await $.clock.now())
  } catch {
    // The time limit closes it instead.
  }
  await refresh($, false)
}

// ---- The look ----------------------------------------------------------------------------------------------------

const { theme, problems } = makeColors({
  label: 'Mission Control',
  only: 'dark',
  roles: { accent: '#3aa8ff', danger: '#e5383b', success: '#3ddc84', warning: '#f5b400', pro: '#9b7bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b1220',
        'surface-1': '#0f1828',
        'surface-2': '#131d30',
        'surface-3': '#172236',
        'text-primary': '#e6ecf5',
        'text-secondary': '#b8c2d3',
        'text-muted': '#8f9bb0',
      },
    },
  },
})

const LOOK: ThemeSetArgs = { colors: theme, backdrop: { scene: SCENE, glass: false } }

let wantsTheme = true
let isDrawn = false

async function show($: EngineInterface): Promise<string> {
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) return unpainted
  wantsTheme = true
  const set = await $.theme.set(LOOK)
  isDrawn = set.isDrawn

  return set.isDrawn ? 'The Mission Control theme is on.' : `The Mission Control theme is set, but this window does not draw it: ${set.reason}`
}

// ---- Where the two monitors stand --------------------------------------------------------------------------------

// How far in from the edges the stats monitor (left) and the steps monitor (right) stand. Kept across sessions in the mod's store.
let layout: Layout = DEFAULT_LAYOUT
const LAYOUT_KEY = 'layout'
/** The widest a sidebar inset may be set to, in pixels. */
const MOST_INSET = 2000

async function loadLayout($: EngineInterface): Promise<void> {
  try {
    const kept = (await $.store.get(LAYOUT_KEY)) as Partial<Layout> | undefined
    const pick = (n: unknown, fallback: number): number => (typeof n === 'number' && n >= 0 && n <= MOST_INSET ? Math.round(n) : fallback)
    layout = { left: pick(kept?.left, DEFAULT_LAYOUT.left), right: pick(kept?.right, DEFAULT_LAYOUT.right) }
  } catch {
    layout = DEFAULT_LAYOUT
  }
}

// ---- The backdrop's colours, as /theme-mission-control color sets them --------------------------------------------------

// The overrides laid over palette.ts's defaults. Kept across sessions in the mod's store.
let colorOverrides: ColorOverrides = {}
const COLORS_KEY = 'colors'

async function loadColors($: EngineInterface): Promise<void> {
  try {
    colorOverrides = cleanOverrides(await $.store.get(COLORS_KEY))
  } catch {
    colorOverrides = {}
  }
  applyColors(colorOverrides)
}

const COLOR_USAGE = `Use: /${COMMAND} color (lists them), color <name> <#hex>, color <name> reset, color reset.`

/** `/theme-mission-control color …`: `rest` is what follows the word color. Answers with the text to show. */
async function colorCommand($: EngineInterface, rest: string): Promise<string> {
  const words = rest.split(/\s+/).filter(w => w !== '')
  if (words.length === 0) {
    const width = Math.max(...COLOR_NAMES.map(n => n.length))
    const rows = COLOR_NAMES.map(n => `${n.padEnd(width)}  ${COLORS[n]}${colorOverrides[n] === undefined ? '' : `  (set; default ${DEFAULT_COLORS[n]})`}`)
    return [`Mission Control theme colors:`, ...rows, COLOR_USAGE].join('\n')
  }
  let text: string
  if (words.length === 1 && words[0] === 'reset') {
    colorOverrides = {}
    text = 'Every color is back to its default.'
  } else {
    const name = colorName(words[0] ?? '')
    if (name === null) return `No color named "${words[0]}". /${COMMAND} color lists them.`
    if (words.length !== 2) return COLOR_USAGE
    if (words[1] === 'reset') {
      const { [name]: _, ...others } = colorOverrides
      colorOverrides = others
      text = `${name} is back to its default, ${DEFAULT_COLORS[name]}.`
    } else if (isHex(words[1] ?? '')) {
      colorOverrides = { ...colorOverrides, [name]: words[1] }
      text = `${name} is now ${words[1]} (default ${DEFAULT_COLORS[name]}).`
    } else {
      return `"${words[1]}" isn't a color. Give it as #rgb, #rrggbb or #rrggbbaa.`
    }
  }
  applyColors(colorOverrides)
  await $.store.set(COLORS_KEY, colorOverrides)
  await refresh($, true)

  return text
}

// ---- The redraw --------------------------------------------------------------------------------------------------

// The backdrop hook must answer at once, so it draws from this snapshot and never reads anything itself.
let latest: Figures = NO_FIGURES
let built: { from: Figures; source: string } | undefined
let lastKey = ''
let problem: string | null = null
/** Numbers a call that came with no tool_use_id, so it still has a key of its own. */
let callCount = 0

function backdropSource(): string {
  if (built?.from !== latest) built = { from: latest, source: sceneSvg(latest) }
  return built.source
}

const describe = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/**
 * Reads the figures and asks for a redraw when they differ from the picture's, or when `force` says so. Never throws.
 * Called from inside the hooks, while their `$` is alive: a short hook's `$` (a tool call that ends at once) is gone
 * by the time a timer it started fires, and a refresh made with it fails quietly.
 */
async function refresh($: EngineInterface, force: boolean): Promise<void> {
  try {
    const figures = await collect($, layout)
    const key = signature(figures)
    problem = null
    if (!force && key === lastKey) return
    lastKey = key
    latest = figures
    $.ui.invalidate('ui.render')
  } catch (error) {
    problem = describe(error)
  }
}

// ---- A call, from its start to its end ---------------------------------------------------------------------------

type Started = { startedAt: number; id: string | undefined }

/** A call to `station` starts: its ring circles, its name lights and a running row joins the log. */
async function begin($: EngineInterface, station: Station, label: string): Promise<Started> {
  callStarted(station)
  let startedAt = 0
  try {
    startedAt = await $.clock.now()
  } catch {
    // The row's time reads from the epoch; the ring still lights.
  }
  await markUsed($, station)
  const id = await logStart($, station, label, startedAt)
  await refresh($, false)

  return { startedAt, id }
}

/** A call to `station` ends: its row closes; its ring keeps circling a moment, and the DARKEN_MS timer darkens it. */
async function end($: EngineInterface, station: Station, started: Started, status: LogEntry['status']): Promise<void> {
  callEnded(station, started.startedAt)
  let endedAt = started.startedAt
  try {
    endedAt = await $.clock.now()
  } catch {
    // The row reads as taking no time.
  }
  await logEnd($, started.id, status, endedAt)
  await refresh($, false)
}

// ---- The hooks ---------------------------------------------------------------------------------------------------

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await $.command.register({
      name: COMMAND,
      description: 'Mission Control theme: alone it turns it on; "off" clears it; "status" reports; "offset-stats-monitor 300" or "offset-steps-monitor 480" sets how many pixels the stats monitor (left) or steps monitor (right) keeps clear of the sidebars; "color" lists the backdrop colors, "color statsPanel #1d2739" sets one, "color statsPanel reset" or "color reset" undoes.',
    })
    await loadLayout($)
    await loadColors($)
    await show($).catch(() => undefined)
    await refresh($, true)
    $.clock.every(POLL_MS, () => {
      if (wantsTheme && !isDrawn) void show($).catch(() => undefined)
      void (async () => {
        // A background task never reported as ended gets closed here, past TASK_MAX_MS.
        try {
          await expireTasks($, await $.clock.now(), TASK_MAX_MS)
        } catch {
          // Tried again at the next poll.
        }
        await refresh($, false)
      })()
    })
    // While a call's ring circles, look often, so it goes dark once its least time is over. A ring lit only by a
    // background task waits for the task's end instead, so this does nothing then.
    $.clock.every(DARKEN_MS, () => {
      if (latest.isBusy) void refresh($, false)
    })

    return result
  })

  // A new session sets its theme before its window attaches, so it is set again when the window does.
  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const result = await next(e)
    if (wantsTheme) await show($).catch(() => undefined)

    return result
  })

  // A background task's notice that arrives while a turn runs comes this way, and starts no turn of its own.
  on('prompt.submit', async ($, e, next) => {
    if (e.origin?.kind === 'task-notification') {
      const notice = taskNotice(e.text)
      if (notice?.status !== undefined) await taskEnded($, notice.id, notice.status)
    }

    return next(e)
  })

  // A new task: the turn is under way, and the names light again only for what this task calls. A turn that a
  // background task's notice starts is no new task of the person's: it only closes that task's row.
  on('turn.start', async ($, e, next) => {
    const notice = e.agentId === undefined ? taskNotice(e.text) : undefined
    if (notice !== undefined) {
      if (notice.status !== undefined) await taskEnded($, notice.id, notice.status)
    } else if (e.agentId === undefined) {
      try {
        const now = await $.clock.now()
        await startTurn($, now)
        // As at every poll: a background task never reported as ended is closed past TASK_MAX_MS.
        await expireTasks($, now, TASK_MAX_MS)
      } catch {
        // The HUD shows the turn as idle instead.
      }
      await refresh($, true)
    }

    return next(e)
  })

  // A subagent's turn ends when it has done its work: a background one's row closes and its arc stops.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) {
      await taskEnded($, e.agentId, e.reason === 'answer' ? 'ok' : 'err')
    } else {
      try {
        await endTurn($, await $.clock.now())
      } catch {
        // LAST and IDLE keep their old figures.
      }
      await refresh($, true)
    }

    return next(e)
  })

  // Every subagent this session starts (the Agent tool's, a workflow's), so its steps can be told from the engine's own
  // loops (compaction, memory), whose ids no spawn names. Nothing here may stop the spawn.
  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    if (spawned.agentId !== undefined) subagentKnown(spawned.agentId)

    return spawned
  })

  // The model ring circles while a model step streams, the main loop's or any agent's. A subagent's step also circles
  // the Agents ring (with no row or arc of its own), so a subagent shows at work while it thinks, in the background too.
  on('turn.step', async function* ($, e, next) {
    const agent = e.agentId !== undefined && isSubagent(e.agentId) ? e.agentId : undefined
    if (agent !== undefined) {
      subagentStepStarted(agent)
      await markUsed($, 'agents')
    }
    const label = `${shortModel(e.model)} · step ${e.index + 1}${e.agentId === undefined ? '' : ' · subagent'}`
    const started = await begin($, 'model', label)
    let status: LogEntry['status'] = 'err'
    try {
      const result = yield* next(e)
      status = 'ok'
      return result
    } finally {
      if (agent !== undefined) subagentStepEnded(agent, started.startedAt)
      await end($, 'model', started, status)
    }
  })

  // A tool call lights its station's ring from its start to its end and logs a row. A shell command sent to the
  // background keeps its row running and its ring circling until the task ends. Nothing here may stop the call.
  // Every call is also kept open until it ends, so a permission prompt can be pinned on it (the circle pulses).
  on('tool.call', async ($, e, next) => {
    const key = e.tool_use_id ?? `call-${++callCount}`
    openCall(key, e.tool)
    if (isWaiting()) await refresh($, false)
    try {
      return await lightAndRun()
    } finally {
      const wasWaiting = isWaiting()
      closeCall(key)
      if (wasWaiting && !isWaiting()) await refresh($, false)
    }

    async function lightAndRun() {
      const input = e as unknown as Record<string, unknown>
      const station = stationOf(e.tool, input)
      if (station === undefined) {
        // Stopping a background task sends no notice, so the stop itself closes the task's row.
        const stopped = stoppedTaskOf(e.tool, input)
        const ran = await next(e)
        if (stopped !== undefined && ran.deny === undefined && ran.isError !== true) await taskEnded($, stopped, 'ok')
        return ran
      }
      const started = await begin($, station, labelOf(e.tool, input))
      let status: LogEntry['status'] = 'err'
      try {
        const ran = await next(e)
        status = ran.deny !== undefined ? 'block' : ran.isError === true ? 'err' : 'ok'
        // A shell command or a subagent sent to the background: its row stays running, and its ring circles slowly,
        // until the task ends (its notice, a TaskStop, a subagent's own turn.complete, or TASK_MAX_MS).
        const task = status === 'ok' ? backgroundTaskOf(e.tool, ran.result) : undefined
        if (task !== undefined) {
          if (station === 'agents') subagentKnown(task)
          await logBackground($, started.id, task)
        }
        return ran
      } finally {
        await end($, station, started, status)
      }
    }
  })

  // The app asks the person whether a tool may run: the circle pulses until the call runs or ends.
  on('classic.PermissionRequest', async ($, e, next) => {
    if (permissionAsked(e.tool_name)) await refresh($, false)
    return next(e)
  })

  // The ask is answered with an allow: the call runs now, and the circle stops pulsing.
  on('tool.run', async ($, e, next) => {
    if (e.tool_use_id !== undefined && permissionAnswered(e.tool_use_id)) await refresh($, false)
    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    const color = /^colou?r(?:\s+(.*))?$/.exec(word)
    if (color !== null) return { text: await colorCommand($, color[1] ?? '') }
    const inset = /^offset-(stats|steps)-monitor\s+(\d+)$/.exec(word)
    if (inset !== null) {
      const side: keyof Layout = inset[1] === 'stats' ? 'left' : 'right'
      const pixels = Math.min(MOST_INSET, Number(inset[2]))
      layout = { ...layout, [side]: pixels }
      await $.store.set(LAYOUT_KEY, layout)
      await refresh($, true)

      return { text: `The ${side === 'left' ? 'stats monitor' : 'steps monitor'} now keeps ${pixels}px clear of the ${side} edge (stats monitor ${layout.left}px, steps monitor ${layout.right}px).` }
    }
    if (word === 'off') {
      await $.theme.clear()
      wantsTheme = false
      isDrawn = false

      return { text: `The Mission Control theme is off for this session. /${COMMAND} turns it on again.` }
    }
    const shown = await show($)
    await refresh($, true)
    if (word !== 'status') return { text: shown }

    return {
      text: [
        shown,
        `build: ${BUILD}`,
        `figures: ${problem ?? 'ok'}`,
        `limits: 5h ${latest.fiveHour === null ? 'no reading' : `${latest.fiveHour.percent}% resets ${latest.fiveHour.resetsAt === null ? 'unknown' : new Date(latest.fiveHour.resetsAt).toLocaleString()}`}; 7d ${latest.sevenDay === null ? 'no reading' : `${latest.sevenDay.percent}% resets ${latest.sevenDay.resetsAt === null ? 'unknown' : new Date(latest.sevenDay.resetsAt).toLocaleString()}`}`,
        `rings lit: ${latest.active.length === 0 ? 'none' : latest.active.join(', ')}`,
        `clear of the sidebars: stats monitor ${layout.left}px (left), steps monitor ${layout.right}px (right)`,
        `last drawn: ${latest.at === 0 ? 'never' : new Date(latest.at).toLocaleTimeString()}`,
      ].join('\n'),
    }
  }).catch(() => ({ text: `The Mission Control theme hit an error. Run /${COMMAND} again.` }))

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== SCENE || e.surface !== 'desktop') return next(e)
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        isInteractive
        alt="A navy field with a centre circle inside eight dotted station rings that circle while Claude works, a log of calls under them, and a panel of session figures at the left"
        source={backdropSource()}
      />
    )
  })
}
