# SCS import and efficiency follow-up

## Import contract
- [x] Add capability-specific coverage checks for core and specialist systems, crew/officers, movement, boarding, hangars, deployment and unknown fields. Full source-specific semantics and detailed gameplay acceptance remain incremental; unsupported/missing checks block activation.
- [x] Produce coverage reports and require revision-specific source, rules, full-battle and browser review references plus record/asset hashes for new activation; structural schema success alone is not readiness.
- [x] Migrate 22 historical source bundles to v2, preserve their exact originals, reconcile only identified runtime additions and compare round trips without changing runtime records.
- [x] Unify hull registration/asset planning and transactions; retain carrier-specific source checks; retire historical one-off hull/Sitara workflow on main. Temporary fixture tests cover single/batch imports, deferred/reused models and rollback.
- [ ] Reproduce editable SVG extraction from official source PDFs, check safe SVG content, fonts and geometry; confirm actual live artwork and damage alignment.
- [x] Audit legacy Centauri-only template data (0 rows, 0 linked ships) and retire new writes. Preserve reads, tables and migration; no production data deleted.
- [ ] Extend faction-specific technologies only from verified rules; add schema fields, capability implementation and tests together. Avoid inventing missing source data.

## Previously identified efficiency follow-up
- [ ] Benchmark representative large fleets: frame times, GPU/heap usage, actual request counts and payloads, Worker/database work. Do not infer quota/cost savings.
- [ ] Profile and create optional tactical LOD/mesh and GPU-compressed texture variants after visual comparison. Keep original showcase models.
- [ ] Consider bounded asset caching and further Worker account/lobby route separation where justified.
- [ ] Extend the common hull acceptance harness with full battle scenarios and per-hull browser verification; verify same-hex breaching pod WebGL footprints/separation/coordinates.
- [ ] Complete outstanding carrier manual gameplay and remastered White Star visual acceptance; resolve font/model distribution permissions.
- [ ] Consolidate historical milestone documents without losing source citations or test evidence.

See [architecture](architecture.md), [import guide](ship-import-guide.md), [testing guide](testing-guide.md) and [project status](project-status.md). Update the checklist only when implementation and verification are both complete.

## Stage 1 → Stage 2 integration
PR #67 includes PR #66's complete seven-commit history (integration commit 1f405808b0d575d18b8c6498427a39a60dc9df51). The independent Stage 2 candidate e0b9485224d48c75b5a90605a47bc8172f78b4c2 passed all four acceptance jobs, including 34 playable-hull battles and 34 editable SCS browser checks, the four-carrier gameplay scenario and breaching pod/White Star WebGL tests. See [Stage 2 acceptance](stage2-acceptance.md) and [standalone CI evidence](https://github.com/Ford84/babylon5wars/actions/runs/47505702827). Full combined regression, source comparison and final visual sign-off remain separate requirements. Do not mark unresolved source or redistribution issues complete on the basis of automated checks alone.
