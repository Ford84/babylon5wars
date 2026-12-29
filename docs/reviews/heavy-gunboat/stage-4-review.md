# Heavy Gunboat — Stage 4 disabled import candidate

## Scope and provenance

The candidate transcribes the original *Belt Alliance Heavy Gunboat*, Version 2: 2E/SF2, page 1. The parent PDF SHA-256 is `2d1d8a197c02ea6f4c2b9bccbbcb0a75d09b7c5809a9f6ea064185b651abe559`. Stage 2's reviewed vector-cell ownership supplies the physical tracks. Stage 3 supplies the registered weapon cards. The original PDF and earlier review remain the source of record.

The JSON is a disabled review candidate, not a registered ship or a source-review receipt. Its chart treatment for 18 is provisional. No artwork has been approved, and the referenced SVG path is reserved for later work.

## Mapping

The candidate contains 24 physical systems, 275 ship damage boxes, ten mounts, four ammunition tracks containing 10/20/30/30 boxes, and two separate ten-box shuttle tracks. The 90 ammunition boxes and 20 shuttle boxes are excluded from the 275 ship boxes. Six external fighter-rail squares and three legend samples are excluded from ship damage. The sheet lists zero internal fighters, six external fighter positions and two shuttles. External rail squares do not establish a purchased fighter complement.

Source-positioned thrust groups map to the runtime's forward retro, aft main, port and starboard groups. The side thrusters belong to the primary damage section and have separate `thrustSection` values. The candidate retains the printed +12 initiative, 475 CP, 2213 service year, 33% limited deployment and no Energy Web. No elite-crew override is applied to the standard parent. War-specific crew settings belong to a separate custom record.

The arc candidates were associated with the nearest numbered mount by position on the original vector sheet and quantised to the simulator's canonical hex-lane boundaries. Angles are clockwise from the bow. These are source interpretations for this disabled candidate.

| Mount | Start | End | Coverage |
|---:|---:|---:|---:|
| 1 | 300° | 60° | 120° |
| 2 | 270° | 90° | 180° |
| 3 | 240° | 60° | 180° |
| 4 | 300° | 120° | 180° |
| 5 | 180° | 60° | 240° |
| 6 | 300° | 180° | 240° |
| 7 | 120° | 0° | 240° |
| 8 | 0° | 240° | 240° |
| 9 | 270° | 90° | 180° |
| 10 | 90° | 270° | 180° |

## Source ambiguities

The forward and aft charts each print structure 12–18 and PRIMARY Hit 18–20. The candidate preserves 12–18 and uses 19–20 for the redirect solely to produce a continuous testable chart. Assigning 18 to the redirect and ending structure at 17 is another possible reading. Neither is established as an official correction. Record an explicit decision or obtain authoritative errata before approval.

The SCS says the interceptor prototype applies before 2235. *Raiders, Pirates & Privateers*, printed p. 23, says before 2210. The candidate uses the printed base card and does not create an automatic historical conversion. Resolve the date before adding a historical configuration.

## Validation and remaining work

The v2 schema and structural importer preparation pass with zero warnings. The schema now recognises the heavy blast card through the shared blast catalogue. Focused tests check physical counts, unique rectangles, ammunition capacities, thrust grouping, arc values and chart references. The capability report still blocks the unrecognised Belt Alliance faction. No source approval receipt exists.

Next establish faction support and deployment rules, resolve the chart and prototype decisions, prepare and review both SVGs with actual source typography, validate the live overlay and shuttle/rail handling, and complete source approval and in-game acceptance. Import and availability must be staged together only after those checks. No registration, activation, push or merge was performed here.
