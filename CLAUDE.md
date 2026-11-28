# theme-mission-control (Mission Control)

A Claude desktop app theme (a mod): a navy backdrop with a HUD of session figures at the top left, a circle at the centre of eight named rings at the top right that pulses red while something waits on the person (one ring per station: Model, Agents, Memory, Skills, Files, Browser, Network, Shell, which circle while Claude works there), and a lot-map-style log of calls under the rings.

**Read this file first. Use the map below to open only the files a change needs. Don't read the whole repo.**

This repository is the one working copy. Edit it here, never in a copy under `~/.claude/dev-mods` or `~/.claude/plugins/cache`.

## Branches: work on `test`, ship from `main`

`main` is what `/plugin install` gives people, kept as slim as possible: only what the theme runs, plus README, LICENSE, the manifests and the preview image. The development files live on `test` only: every `hooks/*.test.ts(x)`, this `CLAUDE.md`, and `scripts/`.

- **Work on `test`.** Make and check every change there (`claude plugin validate .`, `claude plugin test .`), and commit it there.
- **Release by merging `test` into `main`, then dropping the development files:**
  ```
  git checkout main
  git merge --no-commit test
  git rm -r -q --ignore-unmatch CLAUDE.md scripts "hooks/*.test.ts" "hooks/*.test.tsx"
  git commit
  git checkout test
  ```
  A test changed on `test` since the last release shows as a modify/delete conflict on `main`: the `git rm` above settles it (keep it deleted). A new test file arrives with the merge: the `git rm` drops it too. Check `git ls-files` on `main` lists no test, no `CLAUDE.md`, no `scripts/` before pushing. Checking out `test` again brings the files back.
- **Never merge `main` into `test`:** it would delete the tests there. A fix made straight on `main` goes to `test` with `git cherry-pick`.

## File map

Paths are relative to this folder.

### Drawing: two components, one folder each, one file per thing on screen

```
hooks/scene.ts            places the two components; EDGE_GAP, TOP; all CSS animations (STYLE)
hooks/stats_monitor/      stats monitor
  index.ts                  stacks clock + SECTIONS (session, cache, usage), each in a rounded panel; header/row spacing
  parts.ts                  Stat/Section/Ctx types; label, value, bar, badge, header, panel (PANEL_WIDTH, PANEL_GAP); duration; WARM_MS
  reels.ts                  CSS digit strips: clock (up), counter (up), countdown (down, holds at zero)
  clock.ts                  clock: local time HH:MM:SS, centred in its panel (CLOCK_PANEL_BOTTOM)
  session/index.ts          SESSION rows, in order
    context.ts                CTX bar
    cost.ts                   COST
    lastRun.ts                LAST (HH:MM:SS)
  cache/index.ts            CACHE rows, in order
    temp.ts                   TEMP badge: BUSY / WARM → COLD
    idle.ts                   IDLE counter (HH:MM:SS, up) or WORKING
    recache.ts                RECACHE tokens
  usage/index.ts            USAGE rows, in order
    bar5h.ts                  5H bar
    reset5hCountdown.ts       5H RESET countdown (HH:MM:SS)
    resetTime5h.ts            5H AT: the reset moment (HH:MM:SS)
    bar7d.ts                  7D bar
    reset7dCountdown.ts       7D RESET countdown (D HH:MM:SS)
    resets.ts                 shared: resetCountdown, resetMoment
hooks/steps_monitor/      steps monitor
  index.ts                  rings + emblem (scaled together), process log under them; STEPS_WIDTH, LOG_GAP
  emblem.ts                 emblem component: the centre circle, a core in a soft radial-gradient glow, in three states (`emblemState`): idle (steady blue, `emblem`), running while isWorking (steady yellow, `emblemRunning`), waiting while isWaiting (red, breathing: `.glow` and `.wait`); RADIUS, GLOW, CORE
  rings/index.ts            progress rings component: SPECS, ORDER (from STATIONS), HIDDEN, radii, nameOf, radiusOf
    ring.ts                   RingSpec; ringArc (dotted ring + spinning arcs, one a parallel call via arcDashes, MOST_ARCS; in phase with the draw time via spinDelay), ringName; SPIN_S, SLOW_S (lap times STYLE uses)
    shell.ts, network.ts, browser.ts, files.ts, skills.ts, memory.ts, agents.ts, model.ts   one RingSpec each: name, spinsSlow; hue comes from RING_COLORS in hooks/stations.ts
  processLog.ts             process log component: "now" line, rows, folding with +N, LOG_ROWS
```

- To add a HUD row: write a `Stat` file in its section's folder and list it in that section's `index.ts`. Its label and row spacing come for free.
- To reorder rings: `STATIONS` in `hooks/stations.ts` (outermost first); `ORDER` in `steps_monitor/rings/index.ts` follows it. To hide one: `HIDDEN` there. A ring's colour is in `RING_COLORS` in `hooks/stations.ts` (all eight in one place); its name and speed are in its own file.

| File | What it holds | Open it to… |
|---|---|---|
| `hooks/palette.ts` | `DEFAULT_COLORS`, and `COLORS` (the defaults with `/theme-mission-control color` overrides laid over them by `applyColors`) and the `MONO` font, shared by every part, the emblem's colors (`emblem` while idle, `emblemRunning` while a turn runs, `emblemWaiting` while it pulses), plus the HUD's own colors by group: `statsPanel` (the rounded panels), `displayClock`, `statsHeader` (SESSION/CACHE/USAGE), `statsLabels` (every label), `statsValues` (every value text, the bar percentages included), `sessionContextBar`, `usage5hBar`, `usage7dBar` (bar fills), `cacheBadgeWarm`/`Cold`/`Busy` (TEMP badges; the bar fills turn `cacheBadgeCold` once the cache is cold) | recolor anything drawn; recolor one HUD group alone |
| `hooks/svg.ts` | Helpers: `round`, `Ids` (clip-path ids), `esc` (makes text safe in SVG), `cutTo` | rarely |

### Data and engine
| File | What it holds | Open it to… |
|---|---|---|
| `hooks/register.tsx` | Engine side only: the app colors (`makeColors`), `LOOK`, the sidebar insets (`layout`, kept in `$.store`), `refresh` (redraw), `begin`/`end` of a call, `taskEnded`, `TASK_MAX_MS`, every hook, the `/theme-mission-control` command, the `Backdrop` render | add a hook or command, change app colors |
| `hooks/figures.ts` | The `Figures` the scene draws from, `collect` (reads `$.session.usage()` and state; works out `active`, `background` and `isBusy`), `signature` (what counts as a change worth a redraw), `Layout` and its defaults | show a new number (read it here, draw it as a `Stat` under `stats_monitor/`) |
| `hooks/state.ts` | Every `$.state` value (tally, turn, used, log) and every read or write of them, including background rows (`logBackground`, `settleTask`, `expireTasks`) | keep a new value for the session |
| `hooks/activity.ts` | Which rings circle now because of a call under way or just ended (`running`, `litUntil`), how many calls run at a station side by side (`runningAt`, which `collect` turns into `arcs`), `LIT_MS`. Background tasks aren't here: they're open rows in the log. Also which agent ids are this session's subagents (`subagentKnown`, `isSubagent`, from `agent.spawn` and background Agent launches) and whose model steps stream now (`subagentStepStarted`/`Ended`), which keeps Agents lit with no arc of its own. Also whether anything waits on the person (`isWaiting`): a permission prompt (`permissionAsked` from `classic.PermissionRequest`, `permissionAnswered` from `tool.run`), or an `AskUserQuestion` / `ExitPlanMode` call while it runs (`ASKING_TOOLS`) | change how long a ring stays lit; change what makes the emblem pulse |
| `hooks/stations.ts` | `stationOf` (which ring a tool call lights), `labelOf` (its log label, names only), `shortModel`, and background tasks: `backgroundTaskOf`, `stoppedTaskOf`, `taskNotice` | change which ring a tool lights or its label |
| `types/index.d.ts` | The state contract: `Tally`, `Turn`, `Used`, `LogEntry`, `Log`, declared in `PluginState` | add or change a state value (also `state.ts`) |

### Other
| File | What it is |
|---|---|
| `hooks/colors.test.tsx` | Test: `/theme-mission-control color` sets a color (any case), redraws, rejects bad names and values, and resets one or all |
| `hooks/emblem.test.ts` | Test: the circle's state (idle, running, waiting wins), its color in each, and that only the waiting circle breathes |
| `hooks/waiting.test.tsx` | Test: the emblem pulses while a question waits on the person, and rests once it is answered |
| `hooks/rings.test.tsx` | Test: a shell call lights the Shell ring, name and log row; the ring darkens after `LIT_MS`; the next task resets names; a skill lights Skills (a memory skill lights Memory); an Agent call and a subagent's steps light Agents |
| `hooks/parallel.test.tsx` | Tests: arcs share a ring evenly (shorter past three, at most `MOST_ARCS`); calls side by side circle one arc each; parallel calls to two stations keep both names lit |
| `hooks/spin.test.ts` | Test: a spinning arc is drawn in phase with the draw time (normal and slow laps), so a redraw doesn't send it back to its start |
| `hooks/background.test.tsx` | Tests: a background shell's row and ring stay lit until TaskStop, until its notice, or until `TASK_MAX_MS` passes |
| `hooks/agents.test.tsx` | Test: background subagents keep their rows running and one slow Agents arc each until their own `turn.complete` (a failed one closes as failed) |
| `hooks/hooks.json` | Names `register.tsx` as the module |
| `.claude-plugin/plugin.json` | Manifest (name, version, description, author, keywords, `types`) |
| `README.md` | What the theme shows, how to install it, its commands. Update it when a command or a station changes |
| `docs/preview.png` | The 16:9 preview (1920×1080) shown in the README and on buildwithclaude.com: a sample `sceneSvg` rendered in a headless browser. Render it again when the look changes: `node scripts/render-preview.mjs` |
| `scripts/render-preview.mjs` | (`test` only) Draws `docs/preview.png`: a fixed sample of figures through `sceneSvg`, screenshotted by headless Chrome (1280×720 at 1.5×). Needs Node 23+ and Chrome (or `CHROME` set to its path). Change the sample there to show something new |
| `.claude-plugin/marketplace.json` | Marketplace manifest, so `/plugin marketplace add deguzmp/theme-mission-control` works |
| `LICENSE` | MIT |
| `.gitignore`, `.gitattributes` | What git leaves out (engine-written types, local settings, secrets, OS and editor files); LF line endings |
| `hooks/make-colors.js`, `.d.ts` | The app's color helper, copied in unchanged. Don't edit; recopy when the build updates |
| `.claude-plugin/types/`, `tsconfig.json` | Written by the engine for editors. Don't edit or read |

## Rules that aren't obvious from the code
- **Redraw from inside a hook.** `refresh($)` must run while the hook's `$` is alive. A timer started by a short hook (a quick tool call) fires after its `$` is gone and fails silently; that once kept the tool rings dark. Long-lived timers go in `session.start` (`$.clock.every`).
- **Never store `$` in a variable.** The engine refuses to load the module.
- **Every redraw flashes the backdrop.** Anything that ticks by itself (clock, idle counter, WARM→COLD) is CSS in the SVG, not a redraw. `signature` leaves those out.
- **Every redraw restarts every CSS animation.** Anything that moves on its own is drawn with a negative `animation-delay` worked out from the draw time, so it picks up where it was: the reels (`reels.ts`) and the spinning arcs (`spinDelay` in `ring.ts`).
- **The backdrop is pure SVG.** No images, scripts or embedded fonts; under 131,072 characters (`LARGEST` falls back to a plain field). Make call text safe with `esc`.
- **The backdrop can't see the sidebars.** It fills the whole window under them, so the stats monitor and steps monitor sit at fixed pixel insets (`/theme-mission-control offset-stats-monitor N`, `offset-steps-monitor N`; defaults 300 and 480).
- **Read `COLORS` when drawing, never when a file loads.** `/theme-mission-control color` changes `COLORS` in place, so a value copied out at load time (a ring's `hue`) never changes. The rings read theirs through a getter. Overrides are kept in `$.store` under `colors`.
- **Labels hold names only:** a command's description, the last two parts of a path, a host. Never file or page contents.
- **Only this session's subagents light Agents.** The engine's own loops (compaction, memory) also send `turn.step` with an `agentId`, but no `agent.spawn` names it: their steps light Model, not Agents.
- **The app's own bookkeeping tools** (`mcp__ccd_*`, `mcp__plugin-authoring__*`) light no ring and log no row.
- **Background tasks outlive their call.** A shell command sent to the background, or a subagent launched in the background (the Agent result's `status: 'async_launched'`, keyed by its `agentId`), ends its tool call at once, but its log row keeps `task` and stays `run`, and its ring circles slowly (`spin slow`), until one of these ends it:
  - its `<task-notification>`, which arrives as a turn's text or a `prompt.submit` with `origin.kind === 'task-notification'`;
  - for a subagent, its own `turn.complete` (`e.agentId`);
  - a `TaskStop` call naming it, since stopping sends no notice;
  - `TASK_MAX_MS` (3 hours), checked at every poll and every new task.

  Open background rows are never trimmed from the log, since they keep a ring lit. The quarter-second darken timer runs only while `isBusy`, so a long background task costs no constant redraws.

## Checking a change
```
claude plugin validate .
```
```
claude plugin test .
```
For a change meant to leave the picture unchanged, render a fixed sample of `sceneSvg` before and after the change and compare the two.

When adding, removing or renaming a file, update the file map above.

With every change, bump `BUILD` in `hooks/register.tsx`: `/theme-mission-control status` reports it, which is how to tell which version a window is running. If the window runs an older build than the files hold (the reload after a save never came), `/reload-plugins` loads the current one.
