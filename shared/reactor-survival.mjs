// Compendium, Ship Power: reactor destruction normally destroys the ship.
// Compendium Light Combat Vessels / Kitchen Sink 9.1: explicit exception.
// Do not infer survival for an ordinary medium ship or capital ship.
export const isLightCombatVessel=h=>['light_combat','lcv','light-combat-vessel','light_combat_vessel'].includes(h?.class);
export const reactorDestroysHull=h=>!isLightCombatVessel(h);
export const reactorOverloadAllowed=h=>!isLightCombatVessel(h);
