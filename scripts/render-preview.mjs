// Renders docs/preview.png: a fixed sample of the scene (sceneSvg) drawn by headless Chrome in a 1280x720 window at 1.5x, so 1920x1080.
// Run it from the repo folder when the look changes:  node scripts/render-preview.mjs
// Needs Node 23+ (it runs the TypeScript drawing code as is) and Google Chrome. Draws nothing from a real session.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// The hooks import their neighbours without an extension (`./palette`), as the engine allows; Node needs one.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (!specifier.startsWith('.')) throw error
      for (const tail of ['.ts', '/index.ts']) {
        try {
          return next(specifier + tail, context)
        } catch {
          // Try the next way of naming it.
        }
      }
      throw error
    }
  },
})

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { sceneSvg } = await import(pathToFileURL(join(root, 'hooks/scene.ts')).href)

// 23:33:21 local time, the moment the sample shows.
const at = new Date(2026, 10, 29, 23, 33, 21).getTime()
const s = 1000
let n = 0
const row = (station, label, startedAgo, took, extra = {}) => ({
  id: `p${++n}`,
  station,
  label,
  startedAt: at - startedAgo,
  ...(took === undefined ? { status: 'run' } : { status: 'ok', endedAt: at - startedAgo + took }),
  ...extra,
})

/** A busy moment: two reads side by side, two subagents and a dev watcher in the background, the model at work. */
const figures = {
  at,
  // Both monitors 64 px in from the edges, as with no sidebars open.
  layout: { left: 40, right: 40 },
  active: ['model', 'agents', 'files', 'shell'],
  background: ['agents', 'shell'],
  arcs: { model: 1, agents: 2, files: 2, shell: 1 },
  isBusy: true,
  isWaiting: false,
  used: ['model', 'agents', 'files', 'browser', 'network', 'shell', 'memory', 'skills'],
  log: [
    row('memory', 'MEMORY.md', 60 * s, 400),
    row('skills', 'plugin-authoring', 55 * s, 1200),
    row('files', 'hooks/scene.ts', 50 * s, 300),
    row('browser', 'buildwithclaude.com', 45 * s, 2500),
    row('network', 'raw.githubusercontent.com', 40 * s, 900),
    row('shell', 'Run plugin tests', 35 * s, 6600),
    row('shell', 'Start dev watcher', 30 * s, undefined, { task: 'bg1' }),
    row('agents', 'Survey the ring code', 20 * s, undefined, { task: 'sub1' }),
    row('agents', 'Check the tests', 18 * s, undefined, { task: 'sub2' }),
    row('files', 'rings/ring.ts', 1 * s, undefined),
    row('files', 'stats_monitor/index.ts', 1 * s, undefined),
  ],
  isWorking: true,
  contextPercent: 42,
  contextTokens: 84_000,
  usd: 3.17,
  lastTurnSeconds: 48,
  lastReplyAt: at - 120 * s,
  fiveHour: { percent: 37, resetsAt: at + (2 * 3600 + 13 * 60 + 59) * s },
  sevenDay: { percent: 61, resetsAt: at + (3 * 86400 + 4 * 3600 + 59 * 60 + 59) * s },
}

const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(path => path !== undefined && existsSync(path))
if (chrome === undefined) throw new Error('No Chrome found: set CHROME to its path.')

const work = mkdtempSync(join(tmpdir(), 'mission-control-preview-'))
try {
  const page = join(work, 'preview.html')
  writeFileSync(page, `<!DOCTYPE html><html style="margin:0;height:100%"><body style="margin:0;height:100%;overflow:hidden">${sceneSvg(figures)}</body></html>`)
  const out = join(root, 'docs/preview.png')
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1.5',
    '--window-size=1280,720',
    `--user-data-dir=${join(work, 'profile')}`,
    `--screenshot=${out}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' })
  console.log(`Wrote ${out}`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
