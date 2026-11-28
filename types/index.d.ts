/** What the last turn left behind, for LAST and the idle counter. */
export type Tally = {
  /** How long the last turn took, in seconds. */
  lastTurnSeconds: number
  /** When the last turn ended, ms since epoch. */
  lastReplyAt: number
}

/** The turn under way, if any. */
export type Turn = {
  /** When it started, ms since epoch; 0 when no turn runs. */
  startedAt: number
}

export type StationName = 'model' | 'agents' | 'memory' | 'skills' | 'files' | 'browser' | 'network' | 'shell'

/** The stations the current task (or the last one, once it ended) called, whose names stay lit. */
export type Used = {
  stations: StationName[]
}

/** One call in the log under the rings: which station, a short name for it, and how it went. */
export type LogEntry = {
  id: string
  station: StationName
  /** A name only: a command's description, a file's last two path parts, a host. Never what a file or page holds. */
  label: string
  startedAt: number
  /** Absent while the call runs, or while the background task it started runs. */
  endedAt?: number
  /** The background task the call started (a shell command sent to the background), which keeps the row running. */
  task?: string
  status: 'run' | 'ok' | 'err' | 'block'
}

/** The newest calls, oldest first. */
export type Log = {
  entries: LogEntry[]
}

declare module 'claude-code' {
  interface PluginState {
    'theme-mission-control': {
      tally: Tally
      turn: Turn
      used: Used
      log: Log
    }
  }
}
