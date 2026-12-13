import {phaseDefenceModifier} from './shadow-phasing.mjs';
import {individualFighterLoans} from './elint.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {chaffPenalty} from './ship-missile-technology.mjs';
import {fighterAttackCalculation} from './roll-presentation.mjs';
import {jammerState} from './jammers.mjs';
import {havocLockOn} from './marine-mission-effects.mjs';
import {crewDefence} from './crew-rules.mjs';
import {scopedDice} from './dice.mjs';
// Individual armed-shuttle attacks. Never apply flight-level hit counts.
import {armedShuttleProfile,armedShuttleArcs,armedShuttleName,flyerAttackPreview,resolveFlyerShot} from './combat-flyers.mjs';
import {isCombatFlyer,shuttleDefence} from './flyer-shuttle.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {checkMountArc,facingDirections,lineOfSight,enormousBlockingHexes} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {defenceState,jammerAgainst,shieldForAttack,interceptorWebForAttack,sensorBypasses} from './advanced-defences.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const unit=x=>({...x,public_state:{...x.public_state,rolled:x.rolled??x.public_state?.rolled??false}});
const available=x=>!x.withdrawn&&!x.public_state?.damage?.shipDestroyed&&!x.private_state?.trial?.condition?.damage?.shipDestroyed&&!['destroyed','aboard','escaped','captured','dropped-out'].includes(x.status);
const adapt=(x,turn)=>({...x,kind:'combat-flyer',movement:{...x.movement,turn,complete:x.movement?.remaining===0,combatPivot:x.combatPivoted||x.movement?.combatPivot}});
export const flyerAttackId=(id,turn,gun)=>JSON.stringify(['combat-flyer',id,turn,gun]);
export function combatFlyerTargeting(flyer,target,{gun,turn,defenderDirection=null,blockingHexes=[],intercept=0,selectedShieldId=null,ewContext=null}={}){
 const profile=armedShuttleProfile(flyer),arcs=armedShuttleArcs(flyer);
 check(isCombatFlyer(flyer)&&arcs[gun]&&target&&available(target),'Invalid Combat Flyer attack');
 const a=unit(flyer),b=unit(target),sameHexPrevious=a.sameHexPrevious?.[b.id]??null,incoming=facingDirections(a,b,{sameHexPrevious});
 const direction=incoming.requiresChoice?(incoming.choices?.includes(defenderDirection)?defenderDirection:null):incoming.direction;
 const hull=hullProfile(target.public_state?.libraryId??target.private_state?.trial?.libraryId);
 const def=target.kind==='fighter-flight'?fighterOperationalStats(target).defence:target.kind==='shuttle'?(shuttleDefence(target)??{forward:8,aft:8,port:10,starboard:10}):crewDefence(hull,target);
 check(def,'Missing verified target defence');
 const range=hexDistance(a,b),arc=checkMountArc({shooter:a,target:b,arc:arcs[gun],sameHexPrevious,collateralSupported:true}),shield=shieldForAttack({attacker:a,target:b,turn,range,selectedId:selectedShieldId});
 const advanced=defenceState(target,turn),jammer=jammerAgainst(a,b,turn);
 const interceptorWeb=interceptorWebForAttack({attacker:a,target:b,turn,sameHexPrevious,weapon:profile.weapon});
 const loan=individualFighterLoans({attacker:flyer,target,defence:direction?def[direction]:null,turn,context:ewContext}).loanedDefensiveEW??0;
 const p=flyerAttackPreview(adapt(flyer,turn),target,{gun,turn,range,baseDefence:direction?def[direction]+phaseDefenceModifier(target,turn):0,otherModifier:havocLockOn(target,turn,jammerState(jammer)==='none')+chaffPenalty(flyer,turn),arcVerified:true,arcAllows:arc.allowed,lineOfSight:lineOfSight({shooter:a,target:b,blockingHexes}).clear,intercept,jammer,shieldModifier:sensorBypasses(a,b)?0:-(shield?.strength??0),interceptorWeb,targetJinking:target.kind==='fighter-flight'&&range>0?(target.jinking??0):0});
 const weapon={...profile.weapon,guns:profile.weapon.guns??1,linked:profile.weapon.linked===true,interceptable:true};
 return {...p,threshold:p.threshold-loan,...(loan?{elintDefensive:-loan}:{}),allowed:p.ready,ready:p.ready&&!!direction,range,incoming,direction,weapon,...(shield?{shield}:{}),...(profile.weapon.class==='Plasma'?{weaponCategory:'plasma'}:{}),chanceToHit:direction?p.threshold-loan:null,...(advanced?{advancedDefence:{shield,adaptiveArmour:{allocated:advanced.adaptiveArmour},weaponCategory:profile.weapon.class.toLowerCase()}}:{})};
}
export function validateCombatFlyerOrders({flyers,targets,playerId,turn,orders,blockingHexes=[]}){
 check(Array.isArray(orders),'Invalid Flyer orders');const seen=new Set();
 return orders.map(o=>{
  const a=flyers.find(x=>x.id===o.attackerId&&x.owner_id===playerId&&!x.terrainLanded),b=targets.find(x=>x.id===o.targetId&&x.owner_id!==playerId);
  check(a&&b&&armedShuttleProfile(a)?.weapon.gunIds.includes(o.gun),'Invalid Flyer cannon or target');

  const id=flyerAttackId(a.id,turn,o.gun);
  check(!seen.has(id)&&combatFlyerTargeting(a,b,{gun:o.gun,turn,blockingHexes:[...blockingHexes,...enormousBlockingHexes(targets)]}).allowed,'Duplicate or illegal Flyer shot');
  seen.add(id);return {attackerId:a.id,targetId:b.id,gun:o.gun};
 });
}
export function combatFlyerInterceptionAttack(flyer,target,order,turn,defenderDirection){
 const p=combatFlyerTargeting(flyer,target,{gun:order.gun,turn,defenderDirection});
 return {id:flyerAttackId(flyer.id,turn,order.gun),source:flyer,target,direction:p.direction,interceptable:true,flightSize:1};
}
// The output deliberately uses the existing fighter-ship damage group shape,
// with a single independent gun. Defender location prompts are unchanged.
export function prepareCombatFlyerShipAttack(flyer,target,order,turn,die,{defenderDirection=null,intercepts={},selectedShieldId=null}={}){
 const id=flyerAttackId(flyer.id,turn,order.gun),intercept=intercepts[id]??{total:0,contributions:[]};
 check(Number.isInteger(intercept.total)&&intercept.total<=0,'Invalid interception');
 const preview=combatFlyerTargeting(flyer,target,{gun:order.gun,turn,defenderDirection,intercept:intercept.total,selectedShieldId});
 check(preview.ready,'Flyer attack not ready');
 const context={actorId:flyer.owner_id,unitId:flyer.id,targetId:target.id};
 const presentation={kind:'flyer-attack',threshold:preview.threshold,lines:fighterAttackCalculation(preview,intercept),intercept};
 const roll=scopedDice(die,{...context,label:armedShuttleName(flyer)+' Attack',presentation})(20),hit=roll<=preview.threshold;
 const damageDie=()=>scopedDice(die,{...context,label:armedShuttleName(flyer)+' Damage',formula:preview.weapon.damage.toUpperCase()+(preview.weapon.damageLossPerHex?' - '+preview.range*preview.weapon.damageLossPerHex:'')})(preview.weapon.damageDiceSides??6);
 const shot=resolveFlyerShot(adapt(flyer,turn),preview,roll,hit?(preview.weapon.linked?Array.from({length:preview.weapon.guns},damageDie):damageDie()):null);
 const damages=hit?(shot.result.volleys??[shot.result.damage]):[];
 const locationRoll=hit?scopedDice(die,{...context,label:armedShuttleName(flyer)+' Hit Location'})(20):null,primaryRoll=hit&&!die.interactive?scopedDice(die,{...context,label:armedShuttleName(flyer)+' Primary Location'})(20):null;
 return {attackId:id,attackerId:flyer.id,defenderId:target.owner_id,targetId:target.id,preview,presentation,roll,targetNumber:preview.threshold,intercept,result:{roll,chanceToHit:preview.threshold,hits:Number(hit),activeCount:1,linked:preview.weapon.linked},shots:hit?[{hitIndex:1,volleys:damages.map(damage=>({damage,locationRoll,primaryRoll}))}]:[],flyer:{...flyer,weaponHistory:shot.craft.weaponHistory}};
}

export function prepareCombatFlyerSmallCraftAttack(flyer,target,order,turn,die,{defenderDirection=null,intercepts={},selectedShieldId=null,ewContext=null}={}){
 const attackId=flyerAttackId(flyer.id,turn,order.gun),intercept=intercepts[attackId]??{total:0,contributions:[]};
 check(Number.isInteger(intercept.total)&&intercept.total<=0,'Invalid interception');
 const preview=combatFlyerTargeting(flyer,target,{gun:order.gun,turn,defenderDirection,intercept:intercept.total,selectedShieldId,ewContext});
 check(preview.ready,'Flyer attack not ready');
 const context={actorId:flyer.owner_id,unitId:flyer.id,targetId:target.id};
 const presentation={kind:'flyer-attack',threshold:preview.threshold,lines:fighterAttackCalculation(preview,intercept),intercept};
 const roll=scopedDice(die,{...context,label:armedShuttleName(flyer)+' Attack',presentation})(20),hit=roll<=preview.threshold;
 const damageDie=()=>scopedDice(die,{...context,label:armedShuttleName(flyer)+' Damage',formula:preview.weapon.damage.toUpperCase()+(preview.weapon.damageLossPerHex?' - '+preview.range*preview.weapon.damageLossPerHex:'')})(preview.weapon.damageDiceSides??6);
 const shot=resolveFlyerShot(adapt(flyer,turn),preview,roll,hit?(preview.weapon.linked?Array.from({length:preview.weapon.guns},damageDie):damageDie()):null);
 const damages=hit?(shot.result.volleys??[shot.result.damage]):[];
 return {attackId,attackerId:flyer.id,defenderId:target.owner_id,targetId:target.id,direction:preview.direction,range:preview.range,weaponCategory:preview.weapon.class?.toLowerCase()??preview.weaponCategory??null,weaponOrigin:weaponTechnologyOrigin(preview.weapon),...(preview.shield?{shield:preview.shield}:{}),intercept,presentation,targetNumber:preview.threshold,result:{roll,chanceToHit:preview.threshold,hits:Number(hit),activeCount:1,linked:preview.weapon.linked},volleys:hit?[damages]:[],flyer:{...flyer,weaponHistory:shot.craft.weaponHistory}};
}
