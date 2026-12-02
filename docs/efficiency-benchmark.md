# Stage 7 — Development efficiency benchmark
Date: 2026-12-02
## Measured structural comparison
Baseline recorded in development-map.md and earlier project audit; current sizes measured from GitHub source strings (characters, not bytes or tokens).
| File | Before | After |
|---|---:|---:|
| shared/automated-battle.mjs | 55135 | 10322 |
| src/BattleActions.jsx | 30879 | 4276 |
| src/main.jsx | 15448 | 7626 |
| Total | 101462 | 22224 |
Reduction 78.1% in these entry points, not total repository size.
## Read-only task walkthroughs
A: Primus points adjustment: shared/primus.mjs (4581 chars), catalogue (2132), fleet setup (3485) for verification. Expected one production data edit plus any explicit points fixtures. No stat change performed.
B: Existing-hull variant: Mogratti example (2874 chars), parent hull, source vector tracks, schematic, hull registry and catalogue; shared validation/assets and tests. New weapon or racial rules may need engine changes. No fabricated variant added.
C: EW rule extension: command EW (3427 chars), ELINT (7146), EW phase (692), ElintActions (6271), targeted tests. Four inspected modules total 17536 chars; exact change scope depends on rule. Not a measured implementation-time comparison.
## Verification
Baseline run 46924273450: 379/379 tests, asset audit 10 paths, two optional warnings, Vite build 2.67s. Consolidated run 46924708952 passed. Protected Cloudflare deployment succeeded. Final npm-ci-only pipeline still to be confirmed.
## Repeatable future measurements
For each real change record task, source revision, files and characters actually read, files edited, tool calls, elapsed time, test count/results, build and deployment identifiers. Compare matched tasks; do not infer token usage or Work quota savings from source size alone. No historical task-level timing or quota telemetry available. Browser gameplay and missing optional assets remain outstanding.
