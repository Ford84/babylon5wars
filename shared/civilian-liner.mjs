import {shipWeapon} from './weapon-catalog.mjs';
import source from './civilian-liner-source.mjs';
export const CIVILIAN_LINER_ID=source.id;
// Source record remains disabled for generic import; reviewed runtime entry is testable with a tactical counter.
export const CIVILIAN_LINER=Object.freeze({...source,weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts)),selectable:true,automaticCombatReady:true,verification:{sourceReviewed:true,readyForCombat:true,modelDeferred:true,lifeboatSpecialRulesVerified:false}});
