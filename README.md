# Mission Control (theme-mission-control)

**Mission Control** turns the Claude desktop app's backdrop into a live operations screen: a navy HUD that shows what Claude is doing while it works, and what you have left.

- **Stats monitor (top left):** a clock, then live session figures in three panels.
  - SESSION: context used (CTX), cost, and how long the last turn took.
  - CACHE: whether the prompt cache is busy, warm or cold, how long it has been idle, and how many tokens a recache would cost.
  - USAGE: your 5-hour and 7-day limits, with countdowns to each reset.
- **Steps monitor (top right):** eight dotted rings, one per station: Model, Agents, Memory, Skills, Files, Browser, Network and Shell. A ring circles while Claude works there. The circle in the middle pulses red while something waits on you, such as a permission prompt or a question.
- **Process log:** under the rings, a short log of recent calls. It shows names only (a command's description, the end of a path, a host), never file or page contents.

Themes draw only in the Claude desktop app. In the terminal and in editors, the plugin loads but draws nothing.

## Install

```
/plugin install theme-mission-control --marketplace <owner>/<repo>
```

To try a local copy instead, name its folder in `CLAUDE_CODE_PLUGIN_DIRS`.

## Commands

| Command | What it does |
|---|---|
| `/theme-mission-control` | Turns the theme on |
| `/theme-mission-control off` | Turns it off for this session |
| `/theme-mission-control status` | Shows the build, the latest limit readings, which rings are lit, and the sidebar offsets |
| `/theme-mission-control color` | Lists the colours you can change |
| `/theme-mission-control color <name> <#hex>` | Sets one colour |
| `/theme-mission-control color <name> reset` | Resets one colour |
| `/theme-mission-control color reset` | Resets all colours |
| `/theme-mission-control offset-stats-monitor <px>` | Moves the stats monitor clear of the left sidebar (default 300) |
| `/theme-mission-control offset-steps-monitor <px>` | Moves the steps monitor clear of the right sidebar (default 480) |

The backdrop can't see the app's sidebars, so if a sidebar covers part of the HUD, use the two offset commands to move it.

## Development

`CLAUDE.md` holds the file map and the rules that aren't obvious from the code. To check a change:

```
claude plugin validate .
claude plugin test .
```

## License

MIT. See [LICENSE](LICENSE).

`hooks/make-colors.js` and `hooks/make-colors.d.ts` are the Claude app's colour helper, copied in unchanged for mods to use. They are not covered by this license.
