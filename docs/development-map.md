# Development map
Read only the row relevant to the task, then targeted functions and tests. Paths in the table are relative to repository root. For status see project-status.md; for source research see rules-index.md; for new ships see ship-import-guide.md; for verification see testing-guide.md.
| Area | Server/shared | UI |
|---|---|---|
| Entry points | worker/index.mjs; worker/game-routes.mjs; shared/automated-battle.mjs | src/main.jsx; src/BattleActions.jsx |
| Login/lobby | worker/account-routes.mjs; worker/auth.mjs; worker/lobby-routes.mjs | src/PlayerAccess.jsx; src/LobbyScreen.jsx |
| Fleet setup | worker/staging-routes.mjs; shared/fleet-setup.mjs; shared/ship-catalog.mjs | src/FleetSetup.jsx |
| Phase routing | shared/battle-phase-data.mjs; battle-command-dispatch.mjs; battle-automatic-phases.mjs | src/BattleActions.jsx; src/BattleTimeline.jsx |
| Setup/initiative | shared/battle-initialisation.mjs; battle-initiative.mjs | src/BattleActions.jsx |
| Movement | shared/battle-movement-phase.mjs; battle-command-movement.mjs | src/MovementActions.jsx |
| Power | shared/battle-command-power.mjs | src/PowerActions.jsx |
| EW | shared/battle-ew-phase.mjs; battle-command-ew.mjs; elint.mjs; close-combat-ew.mjs | src/ElintActions.jsx; src/CloseCombatActions.jsx |
| Hangar/jump | shared/vorchan-operations.mjs; battle-command-operations.mjs | src/OperationsActions.jsx |
| Ship fire | shared/weapon-catalog.mjs; weapon-targeting.mjs; weapon-resolution.mjs; battle-command-combat.mjs; battle-combat-phase.mjs | src/WeaponActions.jsx |
| Guided damage | shared/guided-combat.mjs; vorchan-damage.mjs; vorchan-tier-adjudicator.mjs | src/GuidedCombat.jsx |
| Dice | shared/dice.mjs; battle-dice.mjs | src/DiceRequest.jsx; src/AnimatedDice.jsx |
| Fighters | shared/fighter-catalog.mjs; fighter-combat.mjs; fighter-orders.mjs; fighter-targeting.mjs; centauri-combat-data.mjs | src/FighterActions.jsx; src/WeaponActions.jsx |
| Player view / passive opponent | shared/battle-view.mjs; battle-passive.mjs | src/ShipSummaries.jsx |
| Hull data | shared/hull-registry.mjs (HULL_PROFILES); ship-catalog.mjs; ship-validation.mjs; individual hull records | src/FleetSetup.jsx |
| SCS | shared/scs-markers.mjs; ship-assets.mjs; scripts/import-scs.py | src/ShipSystems.jsx; src/ScsArtwork.jsx; src/ship-negative-effects.mjs; src/style.css |
| Models | shared/ship-assets.mjs; vorchan-models.mjs | src/Map3D.jsx; src/VorchanShowcase.jsx; src/model-loaders.js |
| Asset audit / CI | scripts/audit-assets.mjs; scripts/ci-plan.mjs; scripts/ci-browser-suites.mjs; scripts/preflight.mjs; .github/workflows/regression.yml; package.json | — |
| Optional Starship Designer | modules/starship-designer/; worker/optional-modules.mjs; shared/module-features.mjs | modules/starship-designer/ui/ |
Unprefixed filenames in the shared column are under shared/. Historical ship/race names do not imply exclusive applicability. Preserve existing public APIs and state compatibility.
## Boundaries
- Controller orchestrates phases; command handlers validate actions; rules helpers calculate outcomes; battle-view controls information exposure.
- UI submits commands and displays authoritative results; do not duplicate rules or reveal private orders.
- Catalogues own weapon/fighter/hull data; assets are resolved separately. Do not infer missing source statistics.
- SCS artwork is presentation, not authoritative damage data. Keep original coordinate system and overlay tracks.
- Interactive dice use the shared dice port and a saved server-side command checkpoint; further universal hull schema/mechanics extraction remains incremental. hull-registry.mjs owns generic lookups; vorchar-data.mjs owns the Vorchar record; vorchar.mjs re-exports legacy API.

## Ship import
scripts/import-ship.mjs validates bundles and writes shared/imported-ships.mjs, consumed by hull-registry and ship-catalog. New records are disabled pending review. See ship-import-guide.md.

Scenario reproduction: scripts/battle-scenarios.mjs, scripts/run-scenario.mjs, tests/battle-scenarios.test.mjs. See testing-guide.md.

For weapon development, read [Weapon rules reference](weapon-rules-reference.md) first: source-referenced categories, firing modes, special behaviours, implementation coverage and proposed regression cases. Reopen individual source entries before implementing exceptions.

## Stage 18 — initial weapon-type registry
shared/weapon-types.mjs recognises ten categories, rejects unknown types and refuses executable armour defaults for unsupported categories. weapon-catalog.mjs now derives existing armourMode metadata from the registry without changing card shape or statistics. Legacy fighter cards are mapped explicitly. Overkill and interception metadata are descriptive until their consumers are migrated; ionic support remains partial. tests/weapon-types.test.mjs adds four compatibility/validation tests. CI and deployment verification pending. No unsupported mechanics enabled; further rule implementation requires reopening the original Compendium.

## Registry modularisation
Imported hull modules: `shared/ships/<ID prefix>/<hull ID>.mjs` and companion `-scs.mjs`; `shared/imported-ships.mjs` is a generated static index. `HULL_PROFILES` is the single ordered list used by the combat registry and catalogue projection. `scripts/write-imported-ships.mjs` appends only new modules and checks the old index before replacement.

## Phase and operations interfaces
`battle-phase-registry.mjs` combines the public phase order with actor providers, phase commands, per-ship handlers and automatic progression. Contextual dice and pending choices keep their global precedence. `battle-state-access.mjs` owns common authoritative state accessors. `vorchan-operations.mjs` is a compatibility facade over `small-craft-state.mjs`, `operations-initialisation.mjs`, `jump-operations.mjs`, `carrier-operations.mjs` and `small-craft-movement.mjs`. Keep equipment mechanics source-backed; no faction-specific default should be introduced just for a new hull.

## Revision-based acceptance and activation
Follow [testing-guide.md](testing-guide.md) and [ship-import-guide.md](ship-import-guide.md). `shared/imported-ships.mjs` exposes immutable source definitions as IMPORTED_SHIP_DEFINITIONS and projected reviewed records as IMPORTED_SHIP_SOURCES. `shared/ship-activation-registry.mjs` projects availability from `shared/ship-activations.json` and `shared/ship-acceptance-evidence.json`; the grandfathered/core approved IDs are explicit. New v2 definitions remain disabled, independent of availability. `scripts/verify-ship-activation.mjs` validates registry consistency, capability coverage and exact source/record/asset fingerprints. `scripts/acceptance-revision.mjs` conservatively fingerprints the tracked dependency tree (including test/CI code); `scripts/ship-acceptance-ci.mjs` authenticates actual GitHub runs and jobs; `scripts/ship-promotion.mjs` records or consumes reviewed evidence. `.github/workflows/ci-change-scope.yml` classifies integrated PR trees; the consolidated Simulator regression workflow consumes it. The consolidated merge gate requires the core, planned converter and all planned browser groups; the dedicated Designer workflow remains separate. Main pushes and workflow dispatches retain full testing. Finer-grained routing for changed data/assets and fighter-specific acceptance remain separate work: uncertain dependencies mean full regression. Do not change branch protection or bypass required checks until rollout verification is complete.

## Routine model replacement
Use [model-replacement-guide.md](model-replacement-guide.md), `.github/workflows/replace-registered-model.yml`, `scripts/replace-model.mjs` and targeted tactical generation/review. Existing registered models only; no mechanics or activation changes.
