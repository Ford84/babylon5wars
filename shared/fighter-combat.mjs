import {isShadowFighter as shadowPolarityFlight} from './shadow-fighter-bombs.mjs';
import {isShadowFighter,fighterTendrilChoice} from './shadow-fighter-bombs.mjs';
import {individualFighterEW} from './elint.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {fighterPetalArmour} from './vorlon-fighter-petals.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {applyShockFighterDropout} from './shock-cannon-rules.mjs';
import {fighterAttackCalculation,dropoutExplanation} from './roll-presentation.mjs';
import {repairDropoutPenalty} from './fighter-repair.mjs';
import {prepareFighterPodCollateral} from './fighter-pod-collateral.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
import {podFireBlock} from './breaching-pod-rules.mjs';
import {scopedDice} from './dice.mjs';
import {applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState,isCombatFlyer} from './flyer-shuttle.mjs';
import {prepareCombatFlyerSmallCraftAttack} from './flyer-fire.mjs';
import {fighterFlightData,fighterFlightStatus,fighterEWModifiers,resolveFlightAttack,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage,fighterWeaponFireControl,fighterOrderKeys,fighterWeaponReadiness} from './fighter-weapons.mjs';
import {fighterAttackModifiers} from './fighter-targeting.mjs';
const fail=m=>{throw new RangeError(m);};
export function prepareFighterExchange(flights,orders,geometry,die,turn=1,intercepts={},options={}){
 const snapshot=structuredClone(flights),shuttles=structuredClone(options.shuttles??[]),seen=new Set(),attacks=[],collateralAttacks=[];
 for(const order of orders){
  const a=snapshot.find(f=>f.id===order.attackerId),b=[...snapshot,...shuttles].find(f=>f.id===order.targetId);
  const keys=a?fighterOrderKeys(a,fighterFlightData(a.flightType),order.weaponId??'primary'):[];
  if(!a||!b||podFireBlock(a,b,{collateralSupported:true})||a.owner_id===b.owner_id||a.status!=='deployed'||b.status!=='deployed'||!fighterFlightStatus(a).activeCount||b.kind!=='shuttle'&&!fighterFlightStatus(b).activeCount||keys.some(k=>seen.has(k)))fail('Invalid fighter fire order');
  keys.forEach(k=>seen.add(k));
  if((order.weaponId?.startsWith('snap-')||shadowPolarityFlight(a))&&!fighterWeaponReadiness(fighterFlightData(a.flightType),a,turn).some(w=>w.id===(order.weaponId??'primary')&&w.ready))continue;
  const g=geometry(a,b,order),d=fighterFlightData(a.flightType),target=b.kind==='shuttle'?{defence:b.stats?.defence??{forward:8,aft:8,port:10,starboard:10}}:fighterOperationalStats(b);
  if(!g.allowed||!Number.isInteger(g.range)||g.range<0||!Object.hasOwn(target.defence,g.direction))fail('Invalid firing geometry');
  const weapon=selectFighterWeapon(d,a,turn,order.weaponId??'primary');
  const preview=fighterAttackModifiers({attacker:a,target:b,weapon,range:g.range,defence:target.defence[g.direction],targetSizeIndex:2,targetJammer:g.targetJammer??undefined,turn,ewContext:options.ewContext});
  const attackId=JSON.stringify(['fighter-flight',a.id,turn,weapon.id]);
  const intercept=intercepts[attackId]??{total:0,contributions:[]};
  if(!Number.isInteger(intercept.total)||intercept.total>0||(intercept.total!==0&&weapon.interceptable!==true))fail('Invalid fighter interception modifier');
  const {ew,fireControl,chanceToHit:chance}=preview,targetNumber=chance+intercept.total;
  const presentation={kind:'fighter-attack',threshold:targetNumber,lines:fighterAttackCalculation(preview,intercept),intercept};
  const result=resolveFlightAttack(a,targetNumber,scopedDice(die,{actorId:a.owner_id,unitId:a.id,targetId:b.id,label:weapon.snapFire?'Y-Missile Snap Fire':individualFighterEW(a)?'Individual Fighter Attack':'Fighter Flight Attack',presentation})(20),weapon);
  const volleys=Array.from({length:result.hits},()=>Array.from({length:weapon.guns},()=>rollFighterWeaponDamage(weapon,scopedDice(die,{actorId:a.owner_id,unitId:a.id,targetId:b.id,label:'Fighter Weapon Damage',formula:weapon.damage}))));
  const collateral=prepareFighterPodCollateral({attacker:a,pod:b,ships:options.ships??[],weapon,attackId,count:result.activeCount,turn},die);if(collateral)collateralAttacks.push(collateral);
  Object.assign(a,recordFighterWeaponFire(d,a,turn,weapon.id));
  attacks.push({attackId,intercept,presentation,targetNumber,attackerId:a.id,targetId:b.id,defenderId:b.owner_id,direction:g.direction,range:g.range,ew,fireControl,weaponId:weapon.id,weaponCategory:weapon.class||weapon.weaponClass?weaponTypeForRecord(weapon).id:({'Light Particle Gun':'particle','Ultralight Particle Beam':'particle','Ion Bolt':'ionic'})[weapon.name]??null,weaponOrigin:weaponTechnologyOrigin(weapon,d),...(preview.shield?{shield:preview.shield}:{}),result,volleys});
 }
 for(const o of options.flyerOrders??[]){
  const a=shuttles.find(x=>x.id===o.attackerId),b=[...snapshot,...shuttles].find(x=>x.id===o.targetId);
  if(!a||!b||!isCombatFlyer(a)||a.owner_id===b.owner_id)fail('Invalid individual Flyer exchange');
  const r=prepareCombatFlyerSmallCraftAttack(a,b,o,turn,die,{defenderDirection:options.aspects?.find(x=>x.attackerId===a.id&&x.targetId===b.id)?.direction??null,intercepts,ewContext:options.ewContext});
  const collateral=prepareFighterPodCollateral({attacker:a,pod:b,ships:options.ships??[],weapon:{...armedShuttleProfile(a).weapon,guns:armedShuttleProfile(a).weapon.guns??1,linked:armedShuttleProfile(a).weapon.linked===true},attackId:r.attackId,count:1,turn},die);if(collateral)collateralAttacks.push(collateral);
  Object.assign(a,r.flyer);attacks.push(r);
 }
 return normaliseFighterExchange({flights:snapshot,turn,...(shuttles.length?{shuttles}:{}),attacks,collateralAttacks,attackIndex:0,volleyIndex:0,damageLog:[]});
}
export function advanceFighterExchange(exchange,playerId,slot,choice){
 const s=structuredClone(exchange);
 while(s.attackIndex<s.attacks.length){
  const a=s.attacks[s.attackIndex],i=s.flights.findIndex(f=>f.id===a.targetId);
  if(s.volleyIndex>=a.volleys.length||!fighterFlightStatus(s.flights[i]).activeCount){s.attackIndex++;s.volleyIndex=0;continue;}
  if(playerId!==a.defenderId)fail('Defender must select fighter');
  const pending=s.shadowTendrilPending;
  if(pending){
   if(slot!==pending.slot||!pending.choices.includes(choice))fail('Choose the pending fighter tendril');
   (s.shadowTendrilJournal??={})[pending.volleyIndex]=choice;
  }else if(choice!==undefined)fail('No fighter tendril choice is pending');
  if(!fighterFlightStatus(s.flights[i]).activeSlots.includes(slot))fail('Select a surviving fighter');
  applyExchangeVolley(s,a,i,slot);
  break;
 }
 return normaliseFighterExchange(s);
}
function applyExchangeVolley(s,a,i,slot){
  const volleys=a.volleys[s.volleyIndex],shadow=isShadowFighter(s.flights[i]);
  const journal=s.shadowTendrilJournal??{};
  const r=resolveFighterVolleys(s.flights[i],{slot,direction:a.direction,volleys,linked:a.result.linked,turn:s.turn,attackId:JSON.stringify([a.attackId,s.volleyIndex]),weaponCategory:a.weaponCategory??null,weaponOrigin:a.weaponOrigin??null,shieldStrength:a.shield?.strength??0,...(a.weaponCategory==='plasma'?{plasma:true}:{}),...(shadow?{requireShadowTendrilChoice:true,shadowTendrilChoices:volleys.map((_,n)=>Object.hasOwn(journal,n)?fighterTendrilChoice(journal[n]):undefined)}:{})});
  if(r.requiresChoice){s.shadowTendrilPending=r;return;}
  delete s.shadowTendrilPending;delete s.shadowTendrilJournal;
  const prior=s.flights[i];s.flights[i]=stampFighterDamage(prior,r.flight,s.turn);s.damageLog.push({attackerId:a.attackerId,targetId:a.targetId,results:r.results});s.volleyIndex++;
}
export function normaliseFighterExchange(s){
 while(s.attackIndex<s.attacks.length){
  const a=s.attacks[s.attackIndex],shuttle=s.shuttles?.find(x=>x.id===a.targetId);
  if(shuttle){
   while(s.volleyIndex<a.volleys.length&&shuttle.status==='deployed'){
    const group=a.volleys[s.volleyIndex++],traces=[];
    for(const damage of group){const r=applyShuttleVolleys(shuttle,shuttleDamageState(shuttle),{damage,...(a.weaponCategory==='plasma'?{plasma:true}:{})});applyShuttleDamageState(shuttle,r.state,s.turn);traces.push(...r.trace);}
    s.damageLog.push({attackerId:a.attackerId,targetId:a.targetId,results:traces});
   }
  }else{const i=s.flights.findIndex(f=>f.id===a.targetId),f=s.flights[i];if(individualFighterEW(f)){while(s.volleyIndex<a.volleys.length&&fighterFlightStatus(s.flights[i]).activeCount)applyExchangeVolley(s,a,i,fighterFlightStatus(s.flights[i]).activeSlots[0]);}else if(s.volleyIndex<a.volleys.length&&fighterFlightStatus(f).activeCount)break;}
  s.attackIndex++;s.volleyIndex=0;
 }
 return s;
}
export function fighterExchangePrompt(s){
 const a=s.attacks[s.attackIndex];if(!a)return null;
 const f=s.flights.find(f=>f.id===a.targetId),data=fighterFlightData(f.flightType),slots=fighterFlightStatus(f).activeSlots;
 return {actorId:a.defenderId,targetId:a.targetId,attackerId:a.attackerId,volleys:a.volleys[s.volleyIndex],slots,direction:a.direction,linked:a.result.linked,...(s.shadowTendrilPending?{shadowTendril:s.shadowTendrilPending}:{}),slotDetails:slots.map(slot=>{const x=f.fighters.find(y=>y.slot===slot);return {slot,remaining:data.structureBoxes-x.damage,armour:Math.max(0,fighterPetalArmour(f,data,a.direction)-(x.armourLoss?.[a.direction]??0))};})};
}

// Compendium: damage must be received this turn, and check after the entire exchange.
export function stampFighterDamage(before,after,turn){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid damage turn');
 const result={...after,fighters:after.fighters.map(x=>x.damage>(before.fighters.find(f=>f.slot===x.slot)?.damage??0)?{...x,lastDamagedTurn:turn}:x)};
 if(result.status==='deployed'&&fighterFlightStatus(result).eliminated)result.status='destroyed';
 return result;
}
export function finishFighterExchange(exchange,die){if(fighterExchangePrompt(exchange))fail('Resolve all damage first');const flights=structuredClone(exchange.flights),checks=[];for(const f of flights){if(f.status!=='deployed')continue;const boxes=fighterFlightData(f.flightType).structureBoxes;for(const x of f.fighters){if(isShadowFighter(f))continue;const shock=applyShockFighterDropout(x,exchange.turn??1);if(shock.forced){Object.assign(x,shock.fighter);checks.push({flightId:f.id,slot:x.slot,roll:null,remaining:boxes-x.damage,droppedOut:true,forced:true,reason:'Shock Cannon'});continue;}if(x.destroyed||x.droppedOut||x.lastDamagedTurn!==(exchange.turn??1)||x.lastDropoutTurn===(exchange.turn??1)||boxes-x.damage>=10)continue;const roll=scopedDice(die,{actorId:f.owner_id,unitId:f.id,label:'Fighter '+x.slot+' Drop-Out',presentation:dropoutExplanation(boxes-x.damage,repairDropoutPenalty(x),fighterFlightData(f.flightType).specialRules?.dropoutModifier??0)})(10);if(!Number.isInteger(roll)||roll<1||roll>10)fail('Invalid dropout roll');x.lastDropoutTurn=exchange.turn??1;x.droppedOut=roll+(repairDropoutPenalty(x)+(fighterFlightData(f.flightType).specialRules?.dropoutModifier??0))>boxes-x.damage;checks.push({flightId:f.id,slot:x.slot,roll,remaining:boxes-x.damage,droppedOut:x.droppedOut});}if(fighterFlightStatus(f).eliminated||!fighterFlightStatus(f).activeCount&&f.fighters.some(x=>x.shockDropoutTurn===(exchange.turn??1)&&x.droppedOut))f.status=f.fighters.some(x=>!x.destroyed&&x.droppedOut)?'dropped-out':'destroyed';}return {flights,checks,damageLog:exchange.damageLog,...(exchange.shuttles?{shuttles:exchange.shuttles}:{})};}
