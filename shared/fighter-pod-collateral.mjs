// Independent automatic ship hits from fighters firing at an attached hostile pod.
import {podCollateralHost,podCollateralAspect,collateralAttackId} from './pod-collateral.mjs';
import {scopedDice} from './dice.mjs';
import {rollFighterWeaponDamage} from './fighter-weapons.mjs';
import {defenceState,shieldForAttack} from './advanced-defences.mjs';
import {hexDistance} from './phases.mjs';
export function prepareFighterPodCollateral({attacker,pod,ships,weapon,attackId,count,turn},die){
 const host=podCollateralHost(attacker,pod,ships);if(!host)return null;
 const incoming=podCollateralAspect(pod),context={actorId:attacker.owner_id,unitId:attacker.id,targetId:host.id};
 const advanced=defenceState(host,turn),category=weapon.weaponClass??weapon.class??({'Light Particle Gun':'particle','Ultralight Particle Beam':'particle'})[weapon.name];
 const defensive=advanced?{shield:shieldForAttack({attacker,target:host,turn,range:hexDistance(attacker,host)}),adaptiveArmour:{allocated:advanced.adaptiveArmour},weaponCategory:category?.toLowerCase()}:null;
 const shots=Array.from({length:count},(_,i)=>{
  const locationRoll=scopedDice(die,{...context,label:'Collateral Hit Location'})(20),primaryRoll=die.interactive?null:scopedDice(die,{...context,label:'Collateral Primary Location'})(20);
  return {hitIndex:i+1,volleys:Array.from({length:weapon.guns},()=>({damage:rollFighterWeaponDamage(weapon,scopedDice(die,{...context,label:'Collateral Weapon Damage',formula:weapon.damage+(weapon.damageLossPerHex?' - '+hexDistance(attacker,host)*weapon.damageLossPerHex:'')}),hexDistance(attacker,host)),locationRoll,primaryRoll}))};
 });
 return {attackId:collateralAttackId(attackId),attackerId:attacker.id,defenderId:host.owner_id,targetId:host.id,collateralFor:pod.id,automaticHit:true,preview:{direction:incoming.direction,incoming,weapon,...(category?.toLowerCase()==='plasma'?{weaponCategory:'plasma'}:{}),...(defensive?{advancedDefence:defensive}:{})},result:{roll:null,hits:count,activeCount:count,linked:!!weapon.linked},shots,flight:{owner_id:attacker.owner_id}};
}
