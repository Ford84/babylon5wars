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
