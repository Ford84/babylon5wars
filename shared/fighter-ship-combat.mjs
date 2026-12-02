import {fighterFlightData,fighterFlightStatus,fighterEWModifiers} from './centauri-combat-data.mjs';
import {selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage,fighterWeaponFireControl} from './fighter-weapons.mjs';
import {hullProfile} from './vorchar.mjs';
import {targetFireControlIndex,bearingDegrees,facingDirections,lineOfSight} from './weapon-targeting.mjs';
import {standardFighterArc} from './fighter-targeting.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
import {hexDistance} from './phases.mjs';
import {applyVorchanStandardVolley} from './vorchan-damage.mjs';

// Pure adapter; caller supplies the authoritative snapshot and defensive modifiers.
export function fighterShipPreview(flight,ship,{turn,weaponId='primary',defenderDirection=null,blockingHexes=[],sameHexPrevious=null,interceptionPenalty=0}){
 const hull=hullProfile(ship.public_state?.libraryId||ship.private_state?.trial?.libraryId);
 if(!hull)throw new RangeError('Unverified ship profile');
 if(!Number.isInteger(interceptionPenalty)||interceptionPenalty<0)throw new RangeError('Invalid interception penalty');
 const weapon=selectFighterWeapon(fighterFlightData(flight.flightType),flight,turn,weaponId);
 const range=hexDistance(flight,ship),bearing=bearingDegrees(flight,ship,{sameHexPrevious}),incoming=facingDirections(flight,ship,{sameHexPrevious});
 const direction=incoming.requiresChoice?(incoming.choices?.includes(defenderDirection)?defenderDirection:null):incoming.direction;
 const allowed=flight.owner_id!==ship.owner_id&&flight.status==='deployed'&&fighterFlightStatus(flight).activeCount>0&&!ship.withdrawn&&!ship.private_state?.trial?.condition?.damage?.shipDestroyed&&standardFighterArc(flight,ship,bearing)&&lineOfSight({shooter:flight,target:ship,blockingHexes}).clear;
 const ew=fighterEWModifiers({attacker:flight,target:ship,range});
 const fireControl=fighterWeaponFireControl(weapon,targetFireControlIndex(hull.class));
 const rangePenalty=weapon.rangePenaltyPerHex*range;
 return {allowed,ready:allowed&&!!direction,weapon,range,incoming,direction,fireControl,rangePenalty,ew,interceptionPenalty,chanceToHit:direction?hull.defence[direction]+fireControl+rangePenalty+ew.total-interceptionPenalty:null};
}
export function fighterShipAttackDeclarations(flight,ship,options){
 const preview=fighterShipPreview(flight,ship,options);
 if(!preview.ready)throw new RangeError('Fighter ship attack not ready');
 return fighterFlightStatus(flight).activeSlots.flatMap(slot=>Array.from({length:preview.weapon.guns},(_,i)=>({id:JSON.stringify(['fighter',flight.id,options.turn,slot,i+1]),source:flight,target:ship,slot,gun:i+1,direction:preview.direction,interceptable:preview.weapon.interceptable===true})));
}
export function fighterShipInterception({flight,ship,options,declarations,defences,ships,otherFighterAttacks=[]}){
 const attacks=fighterShipAttackDeclarations(flight,ship,options);
 return interceptModifiers({declarations,defences,ships,fighterAttacks:[...otherFighterAttacks,...attacks]});
}
// Each active fighter rolls separately against a ship. Keep rolls immutable for replay.
export function prepareFighterShipAttack(flight,ship,options,die){
 const preview=fighterShipPreview(flight,ship,options);
 if(!preview.ready)throw new RangeError('Fighter ship attack not ready');
 const {weapon}=preview;
 if(weapon.damageMode&&weapon.damageMode!=='standard')throw new RangeError('Unsupported fighter damage mode');
 const attacks=fighterShipAttackDeclarations(flight,ship,options);
 const intercepts=options.intercepts||{};
 if(weapon.guns!==1&&attacks.some(a=>intercepts[a.id]?.total))throw new RangeError('Linked gun interception requires verified allocation rules');
 const shots=[];
 for(const slot of fighterFlightStatus(flight).activeSlots){
  const roll=die(20);if(!Number.isInteger(roll)||roll<1||roll>20)throw new RangeError('Invalid hit roll');
  const attack=attacks.find(a=>a.slot===slot&&a.gun===1);
  const intercept=intercepts[attack.id]??{total:0,contributions:[]};
  if(!Number.isInteger(intercept.total)||intercept.total>0||(!attack.interceptable&&intercept.total!==0))throw new RangeError('Invalid individual interception modifier');
  const targetNumber=preview.chanceToHit+intercept.total;
  const hit=roll<=targetNumber;
  const volleys=hit?Array.from({length:weapon.guns},()=>({damage:rollFighterWeaponDamage(weapon,die),locationRoll:die(20),primaryRoll:die(20)})):[];
  shots.push({attackId:attack.id,slot,roll,hit,targetNumber,intercept:structuredClone(intercept),volleys});
 }
 return {preview,shots,flight:recordFighterWeaponFire(fighterFlightData(flight.flightType),flight,options.turn,weapon.id),targetId:ship.id};
}
export function applyFighterShipVolley(state,preview,volley,choices={}){
 if(state.shipDestroyed)return {requiresChoice:false,state,trace:[],alreadyDestroyed:true};
 return applyVorchanStandardVolley({state,damage:volley.damage,incoming:preview.direction,locationRoll:volley.locationRoll,primaryRoll:volley.primaryRoll,sideChoice:choices.sideChoice??null,systemChoice:choices.systemChoice??null});
}
