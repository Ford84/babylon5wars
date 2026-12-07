import {weaponBehaviourRoute} from './weapon-behaviours.mjs';
import {ballisticProfile as ENERGY_MINE} from './weapons/energy-mine.mjs';
// Explicit dispatch by reviewed weapon ID. Existing salvos without weaponId use the original Centauri profile.
import {ballisticProfile as BALLISTIC_TORPEDO} from './weapons/ballistic-torpedo.mjs';
import {ballisticProfile as ION_TORPEDO} from './weapons/ion-torpedo.mjs';
import {ballisticProfile as CLASS_S_MISSILE_RACK} from './weapons/class-s-missile-rack.mjs';
import LIGHT_BALLISTIC_TORPEDO from './weapons/light-ballistic-torpedo.mjs';
import LIGHT_ION_TORPEDO from './weapons/light-ion-torpedo.mjs';
import LIGHT_MOLECULAR_TORPEDO from './weapons/light-molecular-torpedo.mjs';
export {BALLISTIC_TORPEDO,ION_TORPEDO,CLASS_S_MISSILE_RACK,LIGHT_BALLISTIC_TORPEDO,LIGHT_ION_TORPEDO};
const ships=Object.freeze({[BALLISTIC_TORPEDO.id]:BALLISTIC_TORPEDO,[ION_TORPEDO.id]:ION_TORPEDO,[CLASS_S_MISSILE_RACK.id]:CLASS_S_MISSILE_RACK,[ENERGY_MINE.id]:ENERGY_MINE});
const fighterAmmo=Object.freeze({[LIGHT_BALLISTIC_TORPEDO.id]:LIGHT_BALLISTIC_TORPEDO,[LIGHT_ION_TORPEDO.id]:LIGHT_ION_TORPEDO,[LIGHT_MOLECULAR_TORPEDO.id]:LIGHT_MOLECULAR_TORPEDO});
// Both active and staged low-level profiles are intentionally available to
// deterministic research/tests and saved salvos. Catalogue selection remains separate.
function checkedProfiles(profiles,domain){
 for(const id of Object.keys(profiles))if(!weaponBehaviourRoute('ballistic-launch',id,domain))throw new Error('Unregistered ballistic behaviour route: '+id);
 for(const id of Object.keys(profiles))if(profiles[id].proximity&&!weaponBehaviourRoute('proximity-target',id,domain))throw new Error('Unregistered proximity route: '+id);
 return id=>Object.hasOwn(profiles,id)?profiles[id]:null;
}
export const shipBallisticProfile=checkedProfiles(ships,'ship');
export const fighterBallisticProfile=checkedProfiles(fighterAmmo,'fighter');
export function ballisticSalvoProfile(salvo){
 const fighter=fighterBallisticProfile(salvo.weaponId);
 const p=fighter?{...fighter,capacity:1,maximumLaunchRange:fighter.range,maximumTravelRange:fighter.range,saturationStep:4}:shipBallisticProfile(salvo.weaponId??BALLISTIC_TORPEDO.id);
 if(!p)throw new RangeError('Unknown ballistic weapon '+salvo.weaponId);
 return {...p,maximumTravelRange:salvo.maximumTravelRange??p.maximumTravelRange};
}
