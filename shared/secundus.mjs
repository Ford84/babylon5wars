import {shipWeapon} from './weapon-catalog.mjs';
import {prepareSecundusMounts} from './secundus-mounts.mjs';
import {PRIMUS} from './primus.mjs';
import source from './secundus-source.mjs';
export const SECUNDUS_ID=source.id;
export const SECUNDUS=Object.freeze({...prepareSecundusMounts(source),assaultShip:true,marineComplement:4,weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts)),modelUrl:PRIMUS.modelUrl,modelFormat:PRIMUS.modelFormat,modelConfig:{...PRIMUS.modelConfig},selectable:true,automaticCombatReady:true,verification:{...source.verification,readyForCombat:true,testingRequired:true}});
