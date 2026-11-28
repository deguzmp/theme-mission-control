// Which ring a call lights. Names only: the tool's name, a path or the first word of a command. Nothing else is kept.

import { COLORS, type ColorName } from './palette'

export type Station = 'model' | 'agents' | 'files' | 'browser' | 'network' | 'shell' | 'memory' | 'skills'

/** The rings, outermost first: the order they are drawn in, from the edge in. Reorder them here to move the rings. */
export const STATIONS: readonly Station[] = ['model', 'agents', 'files', 'browser', 'network', 'shell', 'memory', 'skills']

// ---- Ring colours -------------------------------------------------------------------------------------------------

/**
 * The colour each station's ring works in: a name from palette.ts. Change a ring's colour here, and here only; every
 * ring file reads its hue from ringHue. Give a ring a new name of its own by adding it to DEFAULT_COLORS first.
 */
export const RING_COLORS: Record<Station, ColorName> = {
  // Alternating outermost first (STATIONS order), so neighbouring rings stand apart.
  model: 'yellow',
  agents: 'blue',
  files: 'yellow',
  browser: 'blue',
  network: 'yellow',
  shell: 'blue',
  memory: 'yellow',
  skills: 'blue',
}

/** A station's ring colour, read from COLORS at draw time so a colour set with /theme-mission-control color reaches it. */
export const ringHue = (station: Station): string => COLORS[RING_COLORS[station]]

// ---- Background tasks ---------------------------------------------------------------------------------------------

/** A task id as the engine writes one, so nothing else (a path, a sentence) is ever taken for one. */
const taskId = (value: unknown): string | undefined => (typeof value === 'string' && /^[\w-]{1,64}$/.test(value) ? value : undefined)

/**
 * The background task a call started, read from its result, or undefined when it ran to its end in the call: a shell
 * command sent to the background (`backgroundTaskId`), or a subagent launched in the background (`async_launched`, or
 * `remote_launched`), whose `agentId` its own turn.complete and its notice carry.
 */
export function backgroundTaskOf(tool: string, result: unknown): string | undefined {
  if (typeof result !== 'object' || result === null) return undefined
  const record = result as Record<string, unknown>
  if (SHELL_TOOLS.has(tool)) return taskId(record.backgroundTaskId)
  if (AGENT_LAUNCH_TOOLS.has(tool) && (record.status === 'async_launched' || record.status === 'remote_launched')) return taskId(record.agentId)

  return undefined
}

/** The task a TaskStop call stops: stopping sends no notice, so the call itself closes the task's row. */
export function stoppedTaskOf(tool: string, input: Record<string, unknown>): string | undefined {
  if (tool !== 'TaskStop' && tool !== 'KillShell') return undefined

  return taskId(input.task_id) ?? taskId(input.shell_id)
}

/** A background task's notice, read for the task's id and whether it failed, and for nothing else. */
export function taskNotice(words: unknown): { id: string; status?: 'ok' | 'err' } | undefined {
  // A turn may start with no text at all.
  if (typeof words !== 'string' || !words.trimStart().startsWith('<task-notification>')) return undefined
  const id = taskId(/<task-id>([\w-]{1,64})<\/task-id>/.exec(words)?.[1])
  if (id === undefined) return undefined
  const word = /<status>(\w+)<\/status>/.exec(words)?.[1]
  // No status: the task spoke and goes on (a monitor's event).
  if (word === undefined) return { id }

  return { id, status: word === 'failed' ? 'err' : 'ok' }
}

// ---- Stations -----------------------------------------------------------------------------------------------------

const FILE_TOOLS = new Set(['Read', 'Write', 'Edit', 'MultiEdit', 'Grep', 'Glob', 'NotebookEdit', 'LSP'])
const WEB_TOOLS = new Set(['WebFetch', 'WebSearch'])
const SHELL_TOOLS = new Set(['Bash', 'PowerShell'])
/** Handing work to a subagent, a workflow of them, or a message to one already running. */
const AGENT_TOOLS = new Set(['Agent', 'Task', 'Workflow', 'SendMessage'])
/** The tools that launch a subagent, whose result may say it runs on in the background. */
const AGENT_LAUNCH_TOOLS = new Set(['Agent', 'Task'])

const NETWORK_COMMANDS = new Set([
  'curl', 'wget', 'gh', 'ssh', 'scp', 'sftp', 'rsync', 'npx', 'bunx', 'uvx', 'ping',
  'invoke-webrequest', 'invoke-restmethod', 'iwr', 'irm',
])
const NETWORK_SUBCOMMANDS: Record<string, readonly string[]> = {
  git: ['push', 'pull', 'fetch', 'clone', 'ls-remote'],
  npm: ['install', 'i', 'ci', 'publish', 'view'],
  pnpm: ['install', 'add', 'i'],
  yarn: ['add', 'install'],
  pip: ['install', 'download'],
  docker: ['pull', 'push'],
  claude: ['plugin'],
}
const FILE_COMMANDS = new Set([
  'cat', 'head', 'tail', 'less', 'grep', 'rg', 'find', 'ls', 'dir', 'tree', 'wc', 'sed', 'awk', 'cp', 'mv', 'rm', 'mkdir',
  'touch', 'tee', 'diff', 'stat', 'file',
  'get-content', 'set-content', 'add-content', 'get-childitem', 'select-string', 'copy-item', 'move-item', 'remove-item',
  'new-item', 'test-path', 'gc', 'gci',
])

/** Folders that hold memory: Claude Code's own memory folder and the person's vault. */
const MEMORY_PATH = /[\\/](memory|vaults)[\\/]|MEMORY\.md$/i

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/** The first command of a shell line and the word after it, lower-cased, past `sudo`, `cd … &&` and the like. */
function firstCommand(line: string): { name: string; next: string } {
  const pieces = line.split(/&&|\|\||;|\|/)
  for (const piece of pieces) {
    const words = piece.trim().split(/\s+/).filter(word => !/^\w+=/.test(word))
    while (words[0] !== undefined && ['sudo', 'env', 'time', 'nohup', 'timeout', '&'].includes(words[0])) words.shift()
    const first = words[0]
    if (first === undefined || first === 'cd' || first === 'set-location' || first === 'echo') continue
    const name = (first.replace(/^["']|["']$/g, '').split(/[\\/]/).pop() ?? '').toLowerCase().replace(/\.exe$/, '')
    return { name, next: (words[1] ?? '').toLowerCase() }
  }

  return { name: '', next: '' }
}

function shellStation(line: string): Station {
  if (MEMORY_PATH.test(line)) return 'memory'
  const { name, next } = firstCommand(line)
  if (NETWORK_COMMANDS.has(name) || (NETWORK_SUBCOMMANDS[name]?.includes(next) ?? false)) return 'network'
  if (FILE_COMMANDS.has(name)) return 'files'

  return 'shell'
}

/** The last two parts of a path, `hooks/register.tsx`: never more of where a file is. */
const lastTwo = (path: string): string => path.replace(/\\/g, '/').split('/').filter(Boolean).slice(-2).join('/')

/** Only the host of an address: a login, a path or a query never reach a label. */
function hostOf(url: string): string {
  const match = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/?#]*@)?([^/?#:]+)/i.exec(url)
  return match?.[1] ?? 'web'
}

/** A short line for a label: one line, no more than `max` characters. */
const short = (words: string, max = 80): string => {
  const line = words.split('\n')[0]?.trim() ?? ''
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}

/**
 * What a call's row in the log says: the description the model gave a shell command (or its program's name), the
 * last two parts of a file's path, a site's host, a tool's own name. Names only, never what a file or page holds.
 */
export function labelOf(tool: string, input: Record<string, unknown>): string {
  if (SHELL_TOOLS.has(tool)) return short(text(input.description)) || firstCommand(text(input.command)).name || 'shell'
  if (FILE_TOOLS.has(tool)) {
    const path = text(input.file_path) || text(input.notebook_path) || text(input.path)
    return path === '' ? tool.toLowerCase() : lastTwo(path)
  }
  if (tool === 'WebFetch') return hostOf(text(input.url))
  if (tool === 'WebSearch') return 'web search'
  if (tool === 'Skill') return short(text(input.skill)) || 'skill'
  if (AGENT_TOOLS.has(tool)) return short(text(input.description)) || tool.toLowerCase()
  if (tool.startsWith('mcp__')) {
    const [, server = '', name = ''] = tool.split('__')
    const server_ = /^[0-9a-f]{8}-/.test(server) ? '' : `${server.replace(/^plugin_[^_]+_/, '')} · `
    return short(`${server_}${name.replace(/[_-]+/g, ' ')}`)
  }

  return tool
}

/** A model's id as a row says it: `claude-opus-5-5` is `opus 5.5`. */
export function shortModel(model: string): string {
  const parts = model.replace(/^claude-/, '').replace(/\[.*\]$/, '').split('-').filter(p => !/^\d{8}$/.test(p))
  const [family = model, ...version] = parts

  return version.length > 0 ? `${family} ${version.join('.')}` : family
}

/** The ring a tool call lights, or undefined for calls that light none (the app's own bookkeeping tools). */
export function stationOf(tool: string, input: Record<string, unknown>): Station | undefined {
  if (FILE_TOOLS.has(tool)) {
    return MEMORY_PATH.test(text(input.file_path) + text(input.path) + text(input.notebook_path)) ? 'memory' : 'files'
  }
  if (WEB_TOOLS.has(tool)) return 'network'
  if (SHELL_TOOLS.has(tool)) return shellStation(text(input.command))
  if (tool === 'Skill') return /remember|recall|memory/i.test(text(input.skill)) ? 'memory' : 'skills'
  if (AGENT_TOOLS.has(tool)) return 'agents'
  if (/browser|chrome|computer-use/i.test(tool)) return 'browser'
  if (tool.startsWith('mcp__')) {
    // The desktop app's own tools (task list, wrap-up, sessions, views) are bookkeeping, not work.
    if (/^mcp__(ccd_|plugin-authoring__)/.test(tool)) return undefined
    if (/memory/i.test(tool)) return 'memory'

    return 'network'
  }

  return undefined
}
