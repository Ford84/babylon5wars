// Explicitly reviewed source-rule IDs. Add an entry only with a reusable engine
// implementation and passing rule tests; a source JSON cannot self-certify.
// Weapon and equipment availability is checked against their own registries.
export const SHIP_MECHANIC_REGISTRY=Object.freeze({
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
