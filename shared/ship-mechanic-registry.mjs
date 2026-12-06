// Explicitly reviewed source-rule IDs. Add an entry only with a reusable engine
// implementation and passing rule tests; a source JSON cannot self-certify.
// Weapon and equipment availability is checked against their own registries.
export const SHIP_MECHANIC_REGISTRY=Object.freeze({});
export function reviewedShipMechanic(id){const m=SHIP_MECHANIC_REGISTRY[id];return !!(m?.implementation&&m?.tests&&m?.sourceReference);}
