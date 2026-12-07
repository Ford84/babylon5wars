// Explicitly reviewed source-rule IDs. Add an entry only with a reusable engine
// implementation and passing rule tests; a source JSON cannot self-certify.
// Weapon and equipment availability is checked against their own registries.
export const SHIP_MECHANIC_REGISTRY=Object.freeze({
  "stationary-platform": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  "osat-pivot": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  "osat-control": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  "cargo-shuttle-independent-bay": {
  "implementation": "shared/hangar-bays.mjs; shared/carrier-bay-operations.mjs; shared/carrier-operations.mjs; shared/cargo-rules.mjs; shared/battle-cargo.mjs",
  "tests": "tests/narn-tlaca-integration.test.mjs; tests/hangar-bays.test.mjs; tests/cargo-rules.test.mjs",
  "sourceReference": "Raiders II T’Laca 2E/RP2 p.1; 2E Compendium PDF pp.121,135–136. Dedicated cargo slots only; two-box guest cargo recovery in independent ordinary bays remains unsupported."
},
  "class-s-missile-magazines": {
  "implementation": "shared/ballistic-profiles.mjs; shared/ballistic-battle.mjs; shared/ballistic-ship-impact.mjs; shared/missile-magazine.mjs; shared/guided-criticals.mjs; shared/missile-magazine-tracks.mjs",
  "tests": "tests/narn-missile-rack.test.mjs; tests/class-s-missile-rack.test.mjs; tests/narn-dagkur-integration.test.mjs",
  "sourceReference": "2E Compendium PDF pp.102–104; Dag’Kur Version 1: 2E/S9 p.1. Basic missiles only."
},
  "lcv-control": {
    "implementation": "shared/lcv-rules.mjs; shared/ship-condition.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Combined Control, sensor damage and one C&C critical on destruction."
  },
  "lcv-drive": {
    "implementation": "shared/lcv-rules.mjs; shared/manoeuvre-thrusters.mjs; shared/vorchan-stage-server.mjs; shared/ship-condition.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Combined Drive, all directions, no overthrust."
  },
  "lcv-ew": {
    "implementation": "shared/lcv-rules.mjs; shared/battle-command-ew.mjs; shared/battle-passive.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF p.112; Kitchen Sink 9.1.4. All but two EW points used offensively."
  },
  "lcv-damage": {
    "implementation": "shared/vorchan-damage.mjs; shared/lcv-hit-geometry.mjs; shared/reactor-survival.mjs; shared/breaching-pod-rules.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Single chart, weapon facing priority, reactor shutdown; called shots not yet offered globally."
  },
  "all-minbari-unit-initiative": {
    "implementation": "shared/fleet-initiative.mjs; shared/battle-command-dispatch.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs; tests/fleet-initiative.test.mjs",
    "sourceReference": "Drala Fi v1 B5Wars.net/R-1 SCS p1, +1 initiative to all Minbari units in scenario."
  },
  "initial-sustained-charge": {
    "implementation": "shared/advanced-ship-state.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs; tests/advanced-ship-state.test.mjs",
    "sourceReference": "Neshati v1 B5Wars.net/R-1 SCS p1, initially charged Improved Neutron Lasers."
  },
  "printed-absent-system-fallback": {
    "implementation": "shared/vorchan-damage.mjs; shared/flash-damage.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.39,46; original printed hit token preserved; no inferred replacement weapon."
  }
});
export function reviewedShipMechanic(id){const m=SHIP_MECHANIC_REGISTRY[id];return !!(m?.implementation&&m?.tests&&m?.sourceReference);}
