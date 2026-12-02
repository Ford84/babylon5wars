# Project status — 2 December 2026
Last verified application release: e855c484623d628235347e87cbe3096add3b2321.
GitHub import run 46955920035: 402/402 tests, build successful, five editable SVGs pushed. Cloudflare build 12cd3635-e677-4902-a78d-15a44973b7a6 succeeded. These are historical verified results, not a guarantee about later HEAD.
## Implemented
- Modular battle controller and UI, shared weapon/fighter catalogues, hull validation, asset registry and loaders.
- Vorchan, Vorchar, Mograth, Mogratti and Primus catalogue entries; Sentri, Razik and Rutarian fighter purchases and combat paths.
- Fighter declarations, ship/fighter targeting, defensive allocation, guided attack acknowledgement and damage paths. Full interactive dice system is not complete.
- Textured fighter and Primus models; five editable SCS assets and static fallback renderer.
- Locked dependency installation, asset audit, regression tests and production build gate.
## Outstanding / verification debt
- Centurion v2 complete import bundle prepared in `ship-imports/centurion/` (26 systems, 485 squares, nine mounts, two SCS SVGs, textured gzip GLB). Full importer dry run passes; not registered or enabled. Model root normalised to canonical facing and 20 map units. Baseline `4eff756`: 438 local tests and build passed. WebGL unavailable in QA browser; battlefield rendering/gameplay and deployment remain unverified. See bundle README.
- Browser-test actual editable SCS activation (fallback can mask failures), font fidelity, model orientation/scale, damage alignment and complete fighter gameplay.
- Review fighter drop-out timing and other source-dependent edge cases before changing rules.
- Reproduce SCS importer output from original PDFs; successful archive import does not prove the checked-in converter reproduces it. Verify font embedding rights.
- Stage 12 implemented (921b18f): login version/build/date from release.json and Vite build metadata; CI and browser verification pending. Increment release.json for intentional releases; build commit/date are automatic. Stage 13 initial neutral hull registry and Vorchar compatibility exports committed (f5faaf3); tests/deployment pending. Further universal mechanics extraction remains incremental; stage 14: bundle importer and shared imported registry implemented (41558b2); end-to-end execution and deployment pending; stage 15: six reusable deterministic scenarios implemented (f3d20c7); execution pending; carrier/ELINT and browser coverage outstanding; stage 16: universal interactive dice (Work mode).
## Efficiency baseline
At refactoring milestone: controller 55,135 -> 14,910 characters; BattleActions 30,879 -> 4,539; main 15,448 -> 7,626. Combined 101,462 -> 27,075 (73.3% reduction in entry-point size, not total code). Compare matched future tasks by file reads, bytes, tool calls, elapsed time and regressions. No Work quota telemetry available.

## Stage 17 weapon research
Weapon categories (10), general modes (7), initial special-behaviour register and current catalogue mapping documented in docs/weapon-rules-reference.md (d6f9a07). Source references are one-based PDF pages. No mechanics changed. Named weapon exceptions and supplements are not exhaustively audited. Stages 18–22 remain implementation work. User reports existing game works correctly after stages 12–15; exact visual test coverage not independently observed.

## Stage 18 — initial weapon-type registry
shared/weapon-types.mjs recognises ten categories, rejects unknown types and refuses executable armour defaults for unsupported categories. weapon-catalog.mjs now derives existing armourMode metadata from the registry without changing card shape or statistics. Legacy fighter cards are mapped explicitly. Overkill and interception metadata are descriptive until their consumers are migrated; ionic support remains partial. tests/weapon-types.test.mjs adds four compatibility/validation tests. CI and deployment verification pending. No unsupported mechanics enabled; further rule implementation requires reopening the original Compendium.

Stage 18 follow-up: ship damage derives legacy matter flag from type overkill policy; ship interception resolution, defensive command and UI eligibility use type metadata. Existing fighter-specific flags and interception ratings remain unchanged. Five type tests added in total. Unsupported categories remain disabled at catalogue construction. Legacy matter flag still couples armour bypass and overkill in downstream APIs; decouple if future types require different combinations. CI run not yet available; deployment and browser verification pending.

## Stage 19 — firing mode registry
shared/weapon-modes.mjs registers seven modes; Standard, Raking (including parameterised legacy labels) and Piercing are executable for ships. Linked remains partial in existing fighter engine. Sustained, Flash and Pulse are unsupported. Catalogue validates ship mode declarations; targeting reads hit modifier, excluded targets and minimum OEW; damage reads small-hull dice loss and raking size; guided combat reads resolution category. Existing weapon-specific raking overrides and downstream section/volley adjudication retained. Five tests added. No new mode algorithms or weapon statistics introduced. CI/deployment and browser verification pending. Source basis is Stage 17 research register and existing code, not a fresh Compendium audit.

## Stage 20 — special weapon behaviours
shared/weapon-behaviours.mjs registers 17 behaviours and composes three existing flags (variable charge, armour erosion, guardian interception). Catalogue assignments replace specialRules; legacy raking overrides retained. Weapon resolution uses variable-charge flag and firing-option shot count for initial history; guardian geometry and interception eligibility use guardian flag. Other Guardian mode switching, UI, command validation and fighter exclusive-energy-fire remain legacy paths; unsupported registry entries reject composition. Four tests added. No new rule algorithms or source corrections; Stage 17 register and current code are the compatibility basis. CI/deployment pending.

## Stage 21
Weapon JSON validator, dry-run/apply CLI, isolated staged catalogue, four tests and docs/weapon-import-guide.md added. Fixed-charge single-shot ship records only; no special behaviour or fighter imports, no automated promotion. No official weapon imported. CI and end-to-end CLI verification pending.

## Stage 22 verification
Commit 9223a30: GitHub run 46966160320, job 143767560441, 433/433 tests passed, zero failed/skipped; asset audit 13 checked, zero errors, one legacy Vorchan path warning; Vite build 2.15s. Cloudflare build d9019b0b-e274-4965-948c-e3daccc70a64 succeeded 2026-12-02 20:43:51 UTC. Added isolated CLI integration test in d91775d (expected 434 tests; execution pending). Remaining limitations: staged promotion manual, fighter imports and special behaviour imports blocked, legacy Guardian UI/commands and fighter energy restrictions, downstream matter flag coupling, unsupported types/modes, browser gameplay not independently verified. Passing tests demonstrate covered compatibility, not full rulebook fidelity. No production data changed.

Stage 22 follow-up: GitHub run 46966657197, job 143769390758, commit 1e654df: CLI integration test passed (test 393); 434/434 tests passed, zero failures/skips, build 2.21s. Isolated synthetic weapon dry run, apply, catalogue reload, duplicate rejection and unapproved ship installation rejection verified. Manual promotion and live firing of a newly imported official weapon remain untested.
