# Mission Control (theme-mission-control)

**Mission Control** turns the Claude desktop app's backdrop into a navy HUD built from two monitors: the **Stats Monitor** shows what you have left, and the **Steps Monitor** shows what Claude is doing.

![Mission Control: the Stats Monitor at the top left with session, cache and usage figures, and the Steps Monitor at the top right with eight station rings around a centre circle and a log of recent calls](docs/preview.png)

## Stats Monitor (top left)
Shows the time and metrics to help manage your sessions. Metrics are divided into three sections.

- **SESSION:**
  - CTX shows how much of the context window the session is using.
  - COST shows what the session has cost so far, in dollars.
  - LAST shows how long the last turn took.
- **CACHE:**
  - TEMP shows whether the cache is busy, warm or cold.
  - IDLE shows how long the session has been idle.
  - RECACHE shows the tokens needed to recache the session.
- **USAGE:**
  - 5H shows how much of your 5-hour limit you've used.
  - 5H RESET shows the time left until the 5-hour limit resets.
  - 5H AT shows the time the 5-hour limit resets.
  - 7D shows how much of your weekly limit you've used.
  - 7D RESET shows the time left until the weekly limit resets.

## Steps Monitor (top right)
Shows the steps Claude takes in the current task.

- **Stations:**
  - Each ring is one step category: Model, Agents, Memory, Skills, Files, Browser, Network and Shell.
  - A ring circles while Claude works there, with one arc for each call running there at the same time.
  - A background task (such as a shell command or a subagent sent to the background) keeps its ring circling slowly, and its log row open, until it finishes.
- **Centre Circle:**
  - Glows blue while Claude is idle.
  - Glows yellow while Claude works on a turn.
- **User Alert:**
  - The circle pulses red while something waits on you, such as a permission prompt or a question.
- **Process Log:**
  - Shows Claude's recent calls.
  - It shows names only (a command's description, the end of a path, a host).
  - It never shows file or page contents.

## Where it draws
Themes draw only in the Claude desktop app. In the terminal and in editors, the plugin loads but draws nothing.

## Install

```
/plugin marketplace add deguzmp/theme-mission-control
/plugin install theme-mission-control@theme-mission-control
```

Then start a new session, or run `/reload-plugins`, so it loads.

To try a local copy instead, name its folder in `CLAUDE_CODE_PLUGIN_DIRS`.

## Commands

| Command | What it does |
|---|---|
| `/theme-mission-control` | Turns the theme on |
| `/theme-mission-control off` | Turns it off for this session |
| `/theme-mission-control status` | Shows the build, the latest limit readings, which rings are lit, and the sidebar offsets |
| `/theme-mission-control color` | Lists the colors you can change |
| `/theme-mission-control color <name> <#hex>` | Sets one color |
| `/theme-mission-control color <name> reset` | Resets one color |
| `/theme-mission-control color reset` | Resets all colors |
| `/theme-mission-control offset-stats-monitor <px>` | Moves the Stats Monitor clear of the left sidebar (default 300) |
| `/theme-mission-control offset-steps-monitor <px>` | Moves the Steps Monitor clear of the right sidebar (default 480) |

The backdrop can't see the app's sidebars, so if a sidebar covers part of the HUD, use the two offset commands to move it.

## Development

`main` holds only what the theme needs to run, so an install stays small. The tests, the developer notes (`CLAUDE.md`) and the script that renders the preview live on the [`test`](https://github.com/deguzmp/theme-mission-control/tree/test) branch: work there, check a change with `claude plugin validate .` and `claude plugin test .`, then merge it into `main`.

## License

MIT. See [LICENSE](LICENSE).

`hooks/make-colors.js` and `hooks/make-colors.d.ts` are the Claude app's color helper, copied in unchanged for mods to use. They are not covered by this license.
