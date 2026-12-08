# EA Stage 8 — cruiser and historical variants
8 December 2026. Offline importer base ce3245c4240bdc567b36d10a9d9f2305bbf6eb43; cumulative Stage 7 applied before new imports. Four source-reviewed ship bundles registered and enabled by canonical batch importer. No mechanics code or model changes in this stage.

| Hull | CP | Systems | Ship cells | Mounts | Source |
|---|---:|---:|---:|---:|---|
| Hyperion Pulse Delta | 740 | 34 | 519 | 16 | Ships of the Fleet v2 2E/SF p1 |
| Olympus Alpha | 500 | 25 | 314 | 9 | Dilgar Invasion v1 2E/DW p1 |
| Hyperion Patrol Eta | 750 | 34 | 533 | 16 | Variants 4 v2 2E/V4 p1 |
| Hecate Alpha | 615 | 32 | 496 | 14 | Variants 3 v1 2E/V3 p1 |

All 1862 ship cells, 80 shuttle cells and 24 Olympus ammunition cells mapped from original vector rectangles. Two small unrelated illustration squares (one each on the Hyperions) excluded. All four static/live SVG pairs reproduce byte-for-byte with pinned converter. The Patrol's aft 10–11 medium pulse row is positioned in its printed chart, although the extracted text appends it at the end. The Olympus has a full-circle aft interceptor arc and port natural-20 C&C rule. Hecate 10% restricted deployment uses existing limitedDeploymentPercent, with Alpha as family anchor for later Beta review; the existing fleet rounding rule is retained. No end-of-service date or rarity inferred for Olympus Alpha. Existing promoted weapon cards cover all weapons.

Canonical dry run and batch apply pass. Eleven accumulated newly imported source records passed fingerprint and catalogue checks; 25 selectable EA hulls in offline snapshot; registry consistency passed. Targeted 34/34 tests include 13 new Stage 8 tests, nine Stage 7 tests and 12 Stage 6 tests. Tests check physical hit destinations for every direction/d20/primary d20, exact data counts, magazine capacities, deployment and activation evidence. Full game regression and integrated browser font fidelity not tested; direct git network access fails DNS resolution; GitHub activation manifest independently still lists 14 Earth Alliance ships. No commit of registration patch to remote, no production deployment. Do not bypass consolidated merge gate.

Armed shuttle: unchanged pending dependency; no authoritative EA racial weapon or cost found in prior research. Theta remains disabled. Stage 8 inspected Atlas of EA Wars extractable text, but text extraction produced no useful Hecate/armed-shuttle match; not an exhaustive visual source search. No inferred weapon, cost or newly claimed source confirmation.
