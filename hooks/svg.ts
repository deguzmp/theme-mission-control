// Small helpers for writing SVG as text, shared by every part of the backdrop.

/** A number to two decimals, so the markup stays short. */
export const round = (n: number): number => Math.round(n * 100) / 100

/** Ids for clip paths, unique within one drawing. */
export class Ids {
  private n = 0
  next(prefix: string): string {
    this.n += 1
    return `${prefix}${this.n}`
  }
}

/** Text from a call, made safe to stand inside the SVG. */
export const esc = (words: string): string => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Words cut to `max` characters, the last of them `…`. */
export const cutTo = (words: string, max: number): string => (words.length > max ? `${words.slice(0, Math.max(1, max - 1))}…` : words)
