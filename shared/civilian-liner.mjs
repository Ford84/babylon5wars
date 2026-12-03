import {shipWeapon} from './weapon-catalog.mjs';
import source from './civilian-liner-source.mjs';
export const CIVILIAN_LINER_ID=source.id;
// The Orto provides the visual model for the Civilian Passenger Liner.
export const CIVILIAN_LINER=Object.freeze({...source,modelUrl:'/models/ships/centauri-orto-painted.glb.gz',modelFormat:'glb-gzip',weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts)),selectable:true,automaticCombatReady:true,verification:{sourceReviewed:true,readyForCombat:true,lifeboatSpecialRulesVerified:false}});
