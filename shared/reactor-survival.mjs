import {isStarbase} from './starbase-rules.mjs';
// Compendium, Ship Power: reactor destruction normally destroys the ship.
// Compendium Light Combat Vessels / Kitchen Sink 9.1: explicit exception.
// Do not infer survival for an ordinary medium ship or capital ship.
export const isLightCombatVessel=h=>['light_combat','lcv','light-combat-vessel','light_combat_vessel'].includes(h?.class);
export const reactorDestroysHull=h=>h?.powerModel!=='capacitor'&&!isLightCombatVessel(h)&&!isStarbase(h);
export const reactorOverloadAllowed=h=>h?.powerModel!=='capacitor'&&!isLightCombatVessel(h);

// Compendium 2E PDF p.153: improved reactors double containment explosion chance.
export function reactorContainmentChance(hull,marked){if(!Number.isSafeInteger(marked)||marked<0)throw new RangeError('Invalid reactor damage');return Math.min(100,marked*(hull?.improvedReactor===true?2:1));}
