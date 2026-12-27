import {ballisticProfile as CONFEDERATION_EM} from './weapons/confederation-em-missile.mjs';
import {ballisticProfile as CONFEDERATION_IONIC_ROCKET} from './weapons/confederation-ionic-rocket-pod.mjs';
import {ballisticProfile as CONFEDERATION_PHOTON} from './weapons/confederation-photon-torpedo.mjs';
import {CENTAURI_MINE_CARDS} from './minefield-scenario.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {weaponBehaviourRoute} from './weapon-behaviours.mjs';
import {ballisticProfile as CLASS_LH_MISSILE_RACK} from './weapons/class-lh-missile-rack.mjs';
import {ballisticProfile as CLASS_SO_MISSILE_RACK} from './weapons/class-so-missile-rack.mjs';
import {ballisticProfile as CLASS_R_MISSILE_RACK} from './weapons/class-r-missile-rack.mjs';
import {ballisticProfile as CLASS_L_MISSILE_RACK} from './weapons/class-l-missile-rack.mjs';
import {ballisticProfile as CLASS_B_MISSILE_RACK} from './weapons/class-b-missile-rack.mjs';
import {ballisticProfile as CLASS_A_MISSILE_RACK} from './weapons/class-a-missile-rack.mjs';
import {missileProfileForType} from './ship-missile-technology.mjs';
import {ballisticProfile as ENERGY_MINE} from './weapons/energy-mine.mjs';
// Explicit dispatch by reviewed weapon ID. Existing salvos without weaponId use the original Centauri profile.
import {ballisticProfile as BALLISTIC_TORPEDO} from './weapons/ballistic-torpedo.mjs';
import {ballisticProfile as ION_TORPEDO} from './weapons/ion-torpedo.mjs';
import {ballisticProfile as CLASS_S_MISSILE_RACK} from './weapons/class-s-missile-rack.mjs';
import LIGHT_BALLISTIC_TORPEDO from './weapons/light-ballistic-torpedo.mjs';
import LIGHT_ION_TORPEDO from './weapons/light-ion-torpedo.mjs';
import LIGHT_MOLECULAR_TORPEDO from './weapons/light-molecular-torpedo.mjs';
import BASIC_FIGHTER_MISSILE from './weapons/basic-fighter-missile.mjs';
import Y_FIGHTER_MISSILE from './weapons/y-fighter-missile.mjs';
export {CLASS_LH_MISSILE_RACK,CLASS_SO_MISSILE_RACK,CLASS_R_MISSILE_RACK,CLASS_L_MISSILE_RACK,CLASS_B_MISSILE_RACK,CLASS_A_MISSILE_RACK,Y_FIGHTER_MISSILE,BASIC_FIGHTER_MISSILE,BALLISTIC_TORPEDO,ION_TORPEDO,CLASS_S_MISSILE_RACK,LIGHT_BALLISTIC_TORPEDO,LIGHT_ION_TORPEDO};
const FEDERATION_PHOTON=Object.freeze({id:'federation-photon-torpedo',name:'Photon Torpedo',class:'Ballistic/Antimatter',generated:true,capacity:1,armingTurns:2,maximumLaunchRange:50,maximumTravelRange:50,fireControl:[4,2,-3],rangePenaltyPerHex:0,intercept:null,saturationStep:4,accuracyDamage:{multiplier:1,bonus:10,maximumX:20}});
const ships=Object.freeze({[FEDERATION_PHOTON.id]:FEDERATION_PHOTON,[CONFEDERATION_EM.id]:CONFEDERATION_EM,[CONFEDERATION_IONIC_ROCKET.id]:CONFEDERATION_IONIC_ROCKET,[CONFEDERATION_PHOTON.id]:CONFEDERATION_PHOTON,[BALLISTIC_TORPEDO.id]:BALLISTIC_TORPEDO,[ION_TORPEDO.id]:ION_TORPEDO,[CLASS_S_MISSILE_RACK.id]:CLASS_S_MISSILE_RACK,[CLASS_SO_MISSILE_RACK.id]:CLASS_SO_MISSILE_RACK,[CLASS_LH_MISSILE_RACK.id]:CLASS_LH_MISSILE_RACK,[CLASS_R_MISSILE_RACK.id]:CLASS_R_MISSILE_RACK,[CLASS_L_MISSILE_RACK.id]:CLASS_L_MISSILE_RACK,[CLASS_B_MISSILE_RACK.id]:CLASS_B_MISSILE_RACK,[CLASS_A_MISSILE_RACK.id]:CLASS_A_MISSILE_RACK,[ENERGY_MINE.id]:ENERGY_MINE});
const fighterAmmo=Object.freeze({[LIGHT_BALLISTIC_TORPEDO.id]:LIGHT_BALLISTIC_TORPEDO,[LIGHT_ION_TORPEDO.id]:LIGHT_ION_TORPEDO,[BASIC_FIGHTER_MISSILE.id]:BASIC_FIGHTER_MISSILE,[Y_FIGHTER_MISSILE.id]:Y_FIGHTER_MISSILE,[LIGHT_MOLECULAR_TORPEDO.id]:LIGHT_MOLECULAR_TORPEDO});
// Both active and staged low-level profiles are intentionally available to
// deterministic research/tests and saved salvos. Catalogue selection remains separate.
function checkedProfiles(profiles,domain){
 for(const id of Object.keys(profiles))if(!weaponBehaviourRoute('ballistic-launch',id,domain))throw new Error('Unregistered ballistic behaviour route: '+id);
 for(const id of Object.keys(profiles))if(profiles[id].proximity&&!weaponBehaviourRoute('proximity-target',id,domain))throw new Error('Unregistered proximity route: '+id);
 return id=>Object.hasOwn(profiles,id)?profiles[id]:null;
}
export const shipBallisticProfile=checkedProfiles(ships,'ship');
export const fighterBallisticProfile=checkedProfiles(fighterAmmo,'fighter');
export function isExplosiveMineSalvo(salvo){return typeof salvo?.mineCardId==='string'&&Object.hasOwn(CENTAURI_MINE_CARDS,salvo.mineCardId)&&['proximity','captor'].includes(CENTAURI_MINE_CARDS[salvo.mineCardId].kind)&&salvo.weaponId==='mine-'+salvo.mineCardId;}
export function ballisticSalvoProfile(salvo){
 if(isExplosiveMineSalvo(salvo)){const m=CENTAURI_MINE_CARDS[salvo.mineCardId];return {id:salvo.weaponId,name:m.name+' Mine',capacity:1,maximumTravelRange:Number.MAX_SAFE_INTEGER,saturationStep:4,fixedDamage:m.damage,fireControl:[0,0,0],missileAttackBonus:m.accuracy??0,technologyOrigin:'younger-race'};}
 const fighter=fighterBallisticProfile(salvo.weaponId);
 const p=fighter?{...fighter,capacity:1,maximumLaunchRange:fighter.range,maximumTravelRange:fighter.maximumTravelRange??fighter.range,saturationStep:4}:shipBallisticProfile(salvo.weaponId??BALLISTIC_TORPEDO.id);
 if(!p)throw new RangeError('Unknown ballistic weapon '+salvo.weaponId);
 const typed=p.magazine&&salvo.missileType?missileProfileForType(p,salvo.missileType):p;
 return {...typed,maximumTravelRange:salvo.maximumTravelRange??typed.maximumTravelRange};
}

// Resolve server-owned salvo technology from the reviewed physical mount or
// fighter ammunition record, not the defender or the race name. Legacy salvos
// without an origin retain the existing profile fallback.
export function ballisticWeaponOrigin(salvo,sourceProfile){
 const profile=ballisticSalvoProfile(salvo);
 const mount=sourceProfile?.weaponMounts?.find(m=>m.id===salvo.mountId);
 const card=sourceProfile?.weapons?.find(w=>w.id===(mount?.weaponId??salvo.weaponId));
 const weapon=card?{...profile,...card}:profile;
 return weaponTechnologyOrigin({...weapon,technologyOrigin:salvo.technologyOrigin??salvo.weaponOrigin??weapon.technologyOrigin??weapon.weaponOrigin??weapon.technology?.origin},sourceProfile);
}
