// Export the subjects of the audit, never the expected reference values.
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {hullAssets,hullModel,FIGHTER_MODELS} from '../shared/ship-assets.mjs';
const hulls=HULL_PROFILES.map(h=>({...h,auditAssets:hullAssets(h.id),auditModel:hullModel(h.id)}));
console.log(JSON.stringify({hulls,fighters:FIGHTER_CATALOG,weaponCards:{...STAGED_WEAPON_CATALOG,...WEAPON_CATALOG},fighterModels:FIGHTER_MODELS}));
