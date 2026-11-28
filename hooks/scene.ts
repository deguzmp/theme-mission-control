// The backdrop as a whole: a dark navy field, the stats monitor (stats_monitor/) at the top left, and the steps monitor
// (steps_monitor/: the progress rings around the emblem, the process log under them) at the top right. This file only places
// the two components and holds the CSS that moves them; each part draws itself.
//
// The backdrop fills the whole window, under the app's sidebars, and is not told whether they are open. So the two
// components are pinned a set number of pixels in from the left and right edges, wide enough to clear the sidebars
// when they are open (Layout, which the person can change with /theme-mission-control left and right).

import type { Figures } from './figures'
import { statsMonitor } from './stats_monitor'
import { COLORS } from './palette'
import { STEPS_WIDTH, stepsMonitor } from './steps_monitor'
import { Ids } from './svg'

/** The app refuses a scene past 131,072 characters; past this, a plain field is drawn instead. */
const LARGEST = 120_000

/** Every animation in the picture. Reduced motion stops them all, and every part has a still look of its own. */
const STYLE = `
.spin{transform-box:fill-box;transform-origin:center;animation:spin 1.6s linear infinite}
.slow{animation-duration:2.6s}
.reel{animation-name:reel;animation-iteration-count:infinite}
.expire{animation:expire 1s steps(1) both}
.arrive{opacity:0;animation:arrive 1s steps(1) both}
.pulse{animation:pulse 2.4s ease-in-out infinite}
.wait{transform-box:fill-box;transform-origin:center;animation:wait 1.4s ease-in-out infinite}
.halo{transform-box:fill-box;transform-origin:center;animation:halo 1.4s ease-out infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes reel{to{transform:translateY(var(--far))}}
@keyframes expire{to{opacity:0}}
@keyframes arrive{to{opacity:1}}
@keyframes pulse{50%{opacity:.55}}
@keyframes wait{50%{transform:scale(.78);opacity:.6}}
@keyframes halo{from{transform:scale(1);opacity:1}to{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}.arrive{opacity:0}}`

/** How far past a sidebar's edge the two components keep, in pixels. */
const EDGE_GAP = 24
/** The components' top, in pixels: under the app's title bar and toolbar. */
const TOP = 64

export function sceneSvg(f: Figures): string {
  const ids = new Ids()
  const defs: string[] = []
  const left = statsMonitor(ids, defs, f)
  // The stats monitor just past where the left sidebar ends, under the title bar, at one unit a pixel.
  const leftAt = `translate(${f.layout.left + EDGE_GAP} ${TOP})`
  // The steps monitor just short of where the right sidebar starts. A zero-sized svg at the right edge gives it an
  // origin there, so it stands a fixed number of pixels in from it whatever the window's width.
  const rightLeft = -(f.layout.right + EDGE_GAP + STEPS_WIDTH)
  const body =
    `<rect width="100%" height="100%" fill="${COLORS.void}"/>` +
    `<svg x="100%" y="0" width="1" height="1" overflow="visible">${stepsMonitor(f, rightLeft, TOP)}</svg>` +
    `<g transform="${leftAt}">${left}</g>`
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${STYLE}</style><defs>${defs.join('')}</defs>${body}</svg>`

  return picture.length <= LARGEST ? picture : `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect width="100%" height="100%" fill="${COLORS.void}"/></svg>`
}
