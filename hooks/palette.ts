// The theme's colours and type, shared by every part of the backdrop. The app's own colours (the chat, menus and
// panels) are made from the same hues in register.tsx with makeColors.
//
// DEFAULT_COLORS are the colours as shipped. COLORS is what every part draws with: the defaults with the overrides
// from `/theme-mission-control color` laid over them (applyColors). Read COLORS when drawing, never copy a value out of it
// when a file loads, or an override would never reach it.

export const DEFAULT_COLORS = {
  /** The field behind everything, and the app's page colour. */
  void: '#0b1220',
  ink: '#e6ecf5',
  head: '#cfd8e6',
  dim: '#8a96ab',
  ring: '#cfd8e6',
  /** Tools at work, running rows in the log, filled bars, the clock. */
  yellow: '#f5b400',
  /** The model at work, a busy or cold cache. */
  blue: '#3aa8ff',
  /** The circle at the centre of the rings while idle: a blue glow, the same blue as `blue`. */
  emblem: '#3aa8ff',
  /** The circle while a turn runs: a yellow glow. */
  emblemRunning: '#f5b400',
  /** The circle while something waits on the person: it pulses. */
  emblemWaiting: '#e5383b',
  /** Failed and blocked calls in the log. The same red as `emblemWaiting` and the app's `danger`. */
  red: '#e5383b',
  /** The log's panel. */
  panel: '#161d2b',

  // ---- The HUD's own colours, by group, so each can be changed alone ----------------------------------------------

  /** The rounded panels behind the clock and each section of the HUD. */
  statsPanel: '#1d2739',
  /** The clock at the top of the HUD. */
  displayClock: '#f5b400',
  /** The section headers: SESSION, CACHE, USAGE. */
  statsHeader: '#cfd8e6',
  /** The labels: CTX, COST, LAST, TEMP, IDLE, RECACHE, 5H, 5H RESET, 7D, 7D RESET. */
  statsLabels: '#8a96ab',
  /** The values beside the labels: the cost, the last turn's time, the idle counter, the re-cache size, the reset times. */
  statsValues: '#e6ecf5',

  /** The filled squares of the CTX bar. */
  sessionContextBar: '#f5b400',
  /** The filled squares of the 5H bar. */
  usage5hBar: '#f5b400',
  /** The filled squares of the 7D bar. */
  usage7dBar: '#f5b400',

  /** The TEMP badge while the prompt cache is warm. */
  cacheBadgeWarm: '#f5b400',
  /** The TEMP badge once the cache has gone cold. */
  cacheBadgeCold: '#3aa8ff',
  /** The TEMP badge while Claude works, and IDLE's WORKING beside it. */
  cacheBadgeBusy: '#3aa8ff',
} as const

/** The name of one colour, as `/theme-mission-control color` takes it. */
export type ColorName = keyof typeof DEFAULT_COLORS
/** Colours set with `/theme-mission-control color`, kept in the mod's store. */
export type ColorOverrides = Partial<Record<ColorName, string>>

/** The colours every part draws with now. */
export const COLORS: Record<ColorName, string> = { ...DEFAULT_COLORS }

/** Every colour name, in the order palette.ts lists them. */
export const COLOR_NAMES = Object.keys(DEFAULT_COLORS) as ColorName[]

/** The colour named `word`, ignoring case (statspanel finds statsPanel), or null. */
export const colorName = (word: string): ColorName | null => COLOR_NAMES.find(n => n.toLowerCase() === word.toLowerCase()) ?? null

/** Whether `word` is a colour the backdrop can draw: #rgb, #rrggbb or #rrggbbaa. */
export const isHex = (word: string): boolean => /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(word)

/** Keeps only overrides that name a colour and hold a hex value, so a damaged store can't break the drawing. */
export function cleanOverrides(kept: unknown): ColorOverrides {
  const out: ColorOverrides = {}
  if (typeof kept !== 'object' || kept === null) return out
  for (const [key, value] of Object.entries(kept)) {
    const name = colorName(key)
    if (name !== null && typeof value === 'string' && isHex(value)) out[name] = value.toLowerCase()
  }
  return out
}

/** Resets COLORS to the defaults, then lays `overrides` over them. */
export function applyColors(overrides: ColorOverrides): void {
  Object.assign(COLORS, DEFAULT_COLORS, overrides)
}

export const MONO = "Consolas, 'Cascadia Mono', 'SF Mono', Menlo, monospace"
