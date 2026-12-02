# Development map
## Entry points
- shared/automated-battle.mjs: battle state, phase transitions, command dispatch and battle view. Avoid full-file reads where targeted search suffices.
- worker/index.mjs: Cloudflare API and persistence.
- src/main.jsx: application shell.
- src/BattleActions.jsx: phase-specific player controls.
## Existing modules
- shared/fleet-setup.mjs and src/FleetSetup.jsx: fleet selection, purchase and totals.
- shared/vorchan-operations.mjs and src/OperationsActions.jsx: hangar, small craft, jump and movement operations.
- shared/centauri-combat-data.mjs: fighter data, damage and EW helpers.
- shared/fighter-combat.mjs, fighter-orders.mjs, fighter-targeting.mjs: fighter exchange, orders and targeting.
- shared/elint.mjs, close-combat-ew.mjs and src/ElintActions.jsx: EW and ELINT.
- shared/weapon-resolution.mjs, weapon-targeting.mjs, guided-combat.mjs: ship weapon combat.
- src/Map3D.jsx and src/VorchanShowcase.jsx: battlefield and showcase models.
## Verification
npm test; npm run build. GitHub Actions regression workflow exists; inspect actual results before claiming success.
User reports manual testing of deployed changes succeeds. Exact deployed commit and automated regression results remain unverified.
## Efficiency programme
Preserve behaviour; extract phase handlers incrementally with tests, then standardise ship and asset records. Benchmark comparable tasks using file reads, bytes, tool calls and elapsed time; Work quota telemetry is not available here.

## Battle controller extraction
- battle-phase-data.mjs: phase metadata; battle-view.mjs: player-visible state; battle-initialisation.mjs: setup.
- battle-initiative.mjs: initiative ordering; battle-movement-phase.mjs: movement setup.
- battle-ew-phase.mjs: EW phase completion; battle-combat-phase.mjs: ship combat resolution.
- battle-passive.mjs: passive opponent; battle-automatic-phases.mjs: automatic progression.
- battle-command-dispatch.mjs: common validation, fighter commands, initiative rolls and small craft movement.
- battle-command-power.mjs, battle-command-ew.mjs, battle-command-operations.mjs, battle-command-movement.mjs, battle-command-combat.mjs: dedicated ship command handlers.
- automated-battle.mjs retains public API and phase callbacks. Controller reduced from 55,135 to 12,230 characters before import cleanup. Regression and deployment verification pending.

## Stage 4: interface modules
- src/BattleActions.jsx: phase routing, acting ship selection, existing phase panels. Reduced from 30,879 to 4,276 characters.
- src/PowerActions.jsx: power allocation; MovementActions.jsx: movement and manoeuvres; WeaponActions.jsx: weapon orders and defence; FighterActions.jsx: fighter orders, damage, aspect, pivots and carrier escape; CloseCombatActions.jsx: close combat EW; BattleActionInputs.jsx: shared numeric input.
- src/main.jsx: application state, API calls, polling, tactical map and dialogs. Reduced from 15,448 to 7,626 characters.
- src/PlayerAccess.jsx: authentication presentation; LobbyScreen.jsx: lobby and setup; BattleTimeline.jsx: turn sequence and jump checks; ShipSummaries.jsx: ownership-coloured tactical summaries.
- src/ShipSystems.jsx and ship-negative-effects.mjs: collapsible SCS tracks and current effects. Preserve existing information visibility.
- Stage 4 extraction committed; automated build, regression and deployment verification pending. No intentional rules or layout changes.

## Stage 5: ship and asset integration (initial pass)
- HULL_PROFILES in shared/vorchar.mjs is the runtime hull registry; shared/ship-catalog.mjs is the verified fleet catalogue. Keep IDs aligned.
- shared/ship-assets.mjs centralises schematic resolution, small craft model paths and SCS typography roles. Font roles are metadata only; no font binaries added. Omni Black identity pending.
- New hull workflow: transcribe source SCS with provenance, verify system tracks and armour, weapon mounts/arcs, hit charts, movement and hangar data; register hull and catalogue entry; assign schematic/model assets; add regression fixtures; test fleet setup and combat. Never mark incomplete records combat-ready.
- tests/ship-assets.test.mjs checks catalogue/registry consistency and asset roles. Asset existence, full schema validation, racial fighter purchase and model generalisation remain follow-up work.
- 2 December: user confirmed Stage 4 visual changes on live deployment; Cloudflare GitHub main build trigger configured and initial build succeeded. Full regression results not yet verified.

- Stage 5 structural audit: shared/ship-validation.mjs and auditBuiltinShipRecords() report errors/warnings; tests/ship-validation.test.mjs. Existing eligibility unchanged pending verification.
- Fighter catalogue: shared/fighter-catalog.mjs holds source-backed fighter records, faction aliases and fighterOptionsForCarrier(ship). Optional hangar.allowedFighterIds restricts availability. Fleet UI and purchase validation share this function. Existing combat imports remain compatible through centauri-combat-data.mjs. New fighters must still be verified against combat/movement/model support; six-fighter flights remain the supported purchase unit. tests/fighter-catalog.test.mjs covers faction, capacity, cost and compatibility. Test execution pending.

- Model integration: shared/ship-assets.mjs exports hullModel, fighterModel, SHOWCASE_MODELS and default transforms. Hull modelUrl/modelFormat/modelConfig and mapToken define assets; fighter configurations define formation and map transforms. src/model-loaders.js shares retryable STL/GLB/gzip GLB cache; consumers clone before geometry transforms. Existing Vorchan local override and token fallbacks retained. Custom palettes, additional token shapes and non-STL fighter rendering still need implementation when required. tests/model-registry.test.mjs checks registry coverage; browser rendering and regression execution pending.

- Asset audit: npm run audit:assets checks registered public paths, SVG root, STL structure, GLB headers and gzip decompression. npm run audit:assets:strict also fails on warnings. GitHub regression workflow runs normal audit; known missing Sentri STL and legacy Vorchan fallback GLB are optional warnings pending replacement. This is structural validation, not full visual/mesh validation. Cloudflare deployment is not yet gated by regression.
- Omni Black identity confirmed from supplied TrueType metadata: PostScript OmniBlack, Image Club Graphics copyright 1992, Fontographer 3.5 dated 12/2/92. Font role mapping unchanged; no font binaries committed. Web embedding rights not established.

## Stage 6 — CI and deployment
- Stage 5 baseline verified: GitHub Actions run 46924273450, 379/379 tests passed, 10 assets checked (0 errors, 2 known missing-model warnings), Vite build 2.67s. Browser gameplay remains unverified.
- Single GitHub workflow .github/workflows/regression.yml handles asset audit, tests, build, frontend artifact and generated dependency-lock artifact. Uses npm ci when lockfile exists, npm install otherwise. Duplicate ci.yml removed.
- Cloudflare production trigger updated 2026-12-02 to build command npm run audit:assets && npm test && npm run build, deploy command npx wrangler deploy, main branch only. Cloudflare independently gates deployment on successful validation; no new credentials or database changes. GitHub workflow is independent, not the deployment trigger.
- Remaining: retrieve generated lockfile and commit it, verify consolidated workflow and gated Cloudflare build. Live browser gameplay and failure-path deployment verification outstanding.
- Status: GitHub Actions https://github.com/Ford84/babylon5wars/actions ; Cloudflare Workers Builds dashboard. Never claim deployment from a successful GitHub run alone.

### Stage 6 verification update
- Consolidated workflow run 46924708952 passed all steps and exported both artifacts. package-lock.json is committed (blob 0c2ffd6012e1c91db641117a3250bc47781c0e06, lockfileVersion 3).
- Protected Cloudflare build 049b1679-b194-4971-8af9-e656b62fc176 succeeded; deployment 49274777-cc6e-4102-a838-b5f9307a26c0 at 16:22:59 UTC, 100% traffic.
- GitHub CI now requires npm ci, read-only contents permissions and checkout without persisted credentials; temporary lockfile writer removed. Cloudflare build command now requires npm ci before audit, tests and build. Final locked pipeline execution still to be confirmed. Known optional model warnings and browser gameplay verification remain outstanding.
