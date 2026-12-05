# SCS import and efficiency follow-up

## Import contract
- [ ] Expand capability-specific semantic validation for every supported system (power, movement, ELINT, adaptive armour, shield arcs, repair, boarding, fighter/crew/officer rules, deployment family); identify unknown nested fields rather than silently interpreting them.
- [ ] Produce a comprehensive source/coverage report: supported, unsupported, missing, unverified, asset pending; add activation gate using reviewed source evidence and actual gameplay/browser results. Structural schema success alone is not readiness.
- [ ] Migrate all existing unversioned source bundles to v2 only after exact round-trip comparison against the runtime records; do not silently overwrite approved runtime data. Resolve archived vs runtime data drift.
- [ ] Unify specialist batch/registration paths and model/asset verification with the general importer. Test end-to-end import, rollback, duplicate IDs, shared models and deferred models against temporary fixtures. Retain original master assets.
- [ ] Reproduce editable SVG extraction from official source PDFs, check safe SVG content, fonts and geometry; confirm actual live artwork and damage alignment.
- [ ] Audit legacy Centauri-only database SCS template API and migrate or retire only after checking old saved data and compatibility.
- [ ] Extend faction-specific technologies only from verified rules; add schema fields, capability implementation and tests together. Avoid inventing missing source data.

## Previously identified efficiency follow-up
- [ ] Benchmark representative large fleets: frame times, GPU/heap usage, actual request counts and payloads, Worker/database work. Do not infer quota/cost savings.
- [ ] Profile and create optional tactical LOD/mesh and GPU-compressed texture variants after visual comparison. Keep original showcase models.
- [ ] Consider bounded asset caching and further Worker account/lobby route separation where justified.
- [ ] Extend the common hull acceptance harness with full battle scenarios and per-hull browser verification; verify same-hex breaching pod WebGL footprints/separation/coordinates.
- [ ] Complete outstanding carrier manual gameplay and remastered White Star visual acceptance; resolve font/model distribution permissions.
- [ ] Consolidate historical milestone documents without losing source citations or test evidence.

See [architecture](architecture.md), [import guide](ship-import-guide.md), [testing guide](testing-guide.md) and [project status](project-status.md). Update the checklist only when implementation and verification are both complete.
