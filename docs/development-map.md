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
| Player view / passive opponent / AI | shared/battle-view.mjs; battle-passive.mjs; battle-ai.mjs; battle-ai-combat.mjs; battle-ai-navigation.mjs; battle-ai-speed.mjs; battle-ai-tactics.mjs; battle-ai-roles.mjs; battle-ai-carrier.mjs; battle-ai-vorlon.mjs; opponent-behaviour.mjs | src/ShipSummaries.jsx; src/LobbyScreen.jsx |
| Hull data | shared/hull-registry.mjs (HULL_PROFILES); ship-catalog.mjs; ship-validation.mjs; individual hull records | src/FleetSetup.jsx |
| SCS | shared/scs-markers.mjs; ship-assets.mjs; scripts/import-scs.py | src/ShipSystems.jsx; src/ScsArtwork.jsx; src/ship-negative-effects.mjs; src/style.css |
| Models | shared/ship-assets.mjs; shared/visual-size-catalogue.mjs ([visual sizing](visual-ship-sizing.md)); vorchan-models.mjs | src/Map3D.jsx; src/VorchanShowcase.jsx (selection/SCS); src/ModelViewport.jsx (lifecycle); src/showcase-camera.js; src/showcase-model-geometry.js; src/model-loaders.js |
| Asset audit / CI | scripts/audit-assets.mjs; scripts/ci-plan.mjs; scripts/ci-test-dependencies.mjs; scripts/ci-browser-suites.mjs; scripts/preflight.mjs; .github/workflows/regression.yml; package.json | — |
| Optional Starship Designer | modules/starship-designer/; worker/optional-modules.mjs; shared/module-features.mjs | modules/starship-designer/ui/ |
Unprefixed filenames in the shared column are under shared/. Historical ship/race names do not imply exclusive applicability. Preserve existing public APIs and state compatibility.
## Boundaries
- Controller orchestrates phases; command handlers validate actions; rules helpers calculate outcomes; battle-view controls information exposure.
- UI submits commands and displays authoritative results; do not duplicate rules or reveal private orders.
- Catalogues own weapon/fighter/hull data; assets are resolved separately. Do not infer missing source statistics.
- SCS artwork is presentation, not authoritative damage data. Keep original coordinate system and overlay tracks.
- Interactive dice use the shared dice port and a saved server-side command checkpoint; further universal hull schema/mechanics extraction remains incremental. hull-registry.mjs owns generic lookups; vorchar-data.mjs owns the Vorchar record; vorchar.mjs re-exports legacy API.

## Ship import
scripts/import-ship.mjs validates bundles and writes shared/imported-ships.mjs, consumed by hull-registry and ship-catalog. Raw records remain disabled pending review; stage reviewed availability in the same PR using npm run stage:ship. See ship-import-guide.md.

Scenario reproduction: scripts/battle-scenarios.mjs, scripts/run-scenario.mjs, tests/battle-scenarios.test.mjs. See testing-guide.md.

For weapon development, read [Weapon rules reference](weapon-rules-reference.md) first: source-referenced categories, firing modes, special behaviours, implementation coverage and proposed regression cases. Reopen individual source entries before implementing exceptions.

## Stage 18 — initial weapon-type registry
shared/weapon-types.mjs recognises ten categories, rejects unknown types and refuses executable armour defaults for unsupported categories. weapon-catalog.mjs now derives existing armourMode metadata from the registry without changing card shape or statistics. Legacy fighter cards are mapped explicitly. Overkill and interception metadata are descriptive until their consumers are migrated; ionic support remains partial. tests/weapon-types.test.mjs adds four compatibility/validation tests. CI and deployment verification pending. No unsupported mechanics enabled; further rule implementation requires reopening the original Compendium.

## Registry modularisation
Imported hull modules: `shared/ships/<ID prefix>/<hull ID>.mjs` and companion `-scs.mjs`; `shared/imported-ships.mjs` is a generated static index. `HULL_PROFILES` is the single ordered list used by the combat registry and catalogue projection. `scripts/write-imported-ships.mjs` appends only new modules and checks the old index before replacement.

## Phase and operations interfaces
`battle-phase-registry.mjs` combines the public phase order with actor providers, phase commands, per-ship handlers and automatic progression. Contextual dice and pending choices keep their global precedence. `battle-state-access.mjs` owns common authoritative state accessors. `vorchan-operations.mjs` is a compatibility facade over `small-craft-state.mjs`, `operations-initialisation.mjs`, `jump-operations.mjs`, `carrier-operations.mjs` and `small-craft-movement.mjs`. Keep equipment mechanics source-backed; no faction-specific default should be introduced just for a new hull.

## Revision-based acceptance and activation
Follow testing-guide.md and ship-import-guide.md. The central activation registry projects reviewed availability from the manifest and evidence store. Raw v2 definitions remain disabled. The stage:ship command creates a review declaration and stages availability in the same import PR; the consolidated integrated PR gate runs ship acceptance once for actual ship imports; importer and model-only maintenance use fast validation. Changed merge-gate declarations are tested with enabled fleet selection and exact candidate browser checks. Historical authenticated evidence is retained. Dedicated acceptance and full preflight are manual diagnostics only; no post-merge activation tests. Verify deployment status independently. Do not bypass required checks.

## Routine model replacement
Use [model-replacement-guide.md](model-replacement-guide.md), `.github/workflows/replace-registered-model.yml`, `scripts/replace-model.mjs` and targeted tactical generation/review. New viewer-only model registration or replacement using shared/model-imports.json; no mechanics or activation changes. Model-only and importer maintenance PRs use fast validation without gameplay, Designer or mandatory browser suites. Actual ship imports use the ship acceptance route.

## Tactical Campaign (feature branch)
Read [tactical-campaign-roadmap.md](tactical-campaign-roadmap.md) first. Campaign state and projections: `shared/campaign-state.mjs`; scenario/map/deployment and consent reducer: `shared/campaign-setup.mjs`; shared fleet catalogue validation port: `shared/campaign-fleet.mjs`; internal persistence: `worker/campaign-persistence.mjs`; authenticated setup API: `worker/campaign-routes.mjs` via `worker/optional-modules.mjs` (default off). Focused tests: `tests/campaign-stage*.test.mjs`. Do not open a PR, deploy or run full regression for intermediate milestones.
Stage 3–4 movement/pulse resolver: `shared/campaign-movement.mjs`; detection ranks, mission modifiers, private contacts and sensor-aware pursuit: `shared/campaign-intelligence.mjs`; catalogue capability adapter: `shared/campaign-fleet.mjs`; contact projection: `shared/campaign-state.mjs`. Movement endpoint: POST /api/campaigns/:id/movement. See roadmap for verification and provisional rule interpretations.
Stage 5 partial battle integration: `shared/campaign-battle.mjs` (encounter plan, ship mapping, result handoff), `worker/campaign-battle-engine.mjs` (normal engine adapter and limited readiness), `worker/campaign-battle-persistence.mjs` (atomic D1 link/launch/status), `worker/campaign-routes.mjs` (auto-launch and /battle retry/status), `migrations/20261215_campaign_battle_links.sql` (revision and delete guards). Read roadmap for blockers before progressing. Full surprise/cruise and persistent condition import are unfinished.
Stage 5 continuation: `shared/campaign-readiness.mjs` (activation/recovery and surprise effects), `shared/campaign-condition.mjs` (portable condition v1 capture/validate/restore), `worker/campaign-battle-engine.mjs` (conventional mission initialisation, condition restore, specialist guards); hooks in normal power/initiative/hangar/weapon/damage engine. `tests/campaign-stage5-readiness.test.mjs` and updated actual engine fixtures. Roadmap records isolated pass evidence and outstanding specialist/full-engine acceptance; Stage 6 can use conventional handoff/condition contract.
Stage 6: `shared/campaign-aftermath.mjs` (authoritative finished-result reducer and retreat), `shared/campaign-craft-aftermath.mjs` (surviving craft recovery and casualty records), `worker/campaign-battle-persistence.mjs` (dual-revision CAS and replay), `worker/campaign-routes.mjs` (aftermath retry), `worker/automated-game.mjs` (post-finish auto settlement). Damage-derived strategic capability in `shared/campaign-fleet.mjs`; archived battle links and retreat obligations in campaign-state/movement. Tests `campaign-stage6*.test.mjs`; conventional implementation delivered, actual engine and specialist acceptance still open.
Stage 8: `shared/campaign-economy.mjs` (scenario economics, guarded EP/CP spending, production, convoy route progress, pulse settlement and reinforcement), setup/state/movement/aftermath hooks, `/api/campaigns/:id/economy`, economic template query, `tests/campaign-stage8*.test.mjs` and central test planners. Stage 7 remains pending; repair expenditure and supply/endurance coupling must be integrated before release.
Stage 7: `shared/campaign-logistics.mjs` (repair planning, supply, endurance, tow/recommissioning and pulse ledgers); setup/logistics template, movement/aftermath settlement hooks, `worker/campaign-routes.mjs` logistics API, `shared/campaign-fleet.mjs` hull profile, `shared/critical-repair.mjs` tracked critical effects, `shared/ship-condition.mjs` and `worker/campaign-battle-engine.mjs` fatigue. Tests `campaign-stage7*.test.mjs`; shared Stage 8 economy spending integrated. Stage 9 next; roadmap records specialist and full-engine acceptance gaps.
Stage 9: `shared/campaign-progression.mjs` (shared pulse settlement, objective hold streaks, optional elimination, time limit and final result); setup combined template and `worker/campaign-routes.mjs` progression finalise endpoint, movement/aftermath hooks, state validation and private summary. `tests/campaign-stage9.test.mjs` and central test planners. Stages 7–8 are coupled; Stage 10 interface next. Roadmap records remaining specialist and actual integration checks.
