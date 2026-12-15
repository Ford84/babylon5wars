// Stationary mine targeting, Kitchen Sink pp.174–175, §§9.9.5–9.9.6.
// Explicit research-only Standard mode ship orders share the ordinary gun pool.
// A revealed mine is NOT a synthetic ship and is never added to the fleet roster.
import {mineAttackNumber,mineDamage,mineDistance} from './specialist-warfare.mjs';
import {hullProfile} from './hull-registry.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {variableRate,selectedFiringOption} from './weapon-rate-of-fire.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {physicalMountArc,lineOfSight,weaponRangePenalty} from './weapon-targeting.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {defensiveOnly} from './interception-policy.mjs';
import {guardianAllowsRole} from './guardian-array.mjs';
import {offensiveMisfire} from './unreliable-systems.mjs';
import {commitAdvancedFire} from './advanced-fire-resolution.mjs';
import {chaffPenalty} from './ship-missile-technology.mjs';
import {shipDamageDice} from './ship-damage-dice.mjs';
import {rollVorchanDamage} from './vorchan-damage.mjs';
import {rollDice,scopedDice} from './dice.mjs';
import {ballisticProfile} from './ballistic-battle.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=u=>u?.private_state?.trial;
const key=x=>JSON.stringify([x.mountId,x.gun]);
const stationary=m=>m&&!m.destroyed&&!m.launched&&(!m.pending||m.kind==='dew');
const visible=(s,ship,m)=>stationary(m)&&m.side!==ship.owner_id&&Object.hasOwn(s.minefield?.seen?.[ship.owner_id]??{},m.id);
const allowedKeys=new Set(['mountId','gun','mineId','rateOfFireTurns']);
function inspect(s,ship,order,units){
 if(!(s.minefield?.combatResearch||s.minefield?.dewShipCombatResearch)||s.scenario?.terrainType!=='clear-space')fail('Stationary mine fire is restricted to mine combat research');
 const t=trial(ship),h=hullProfile(t?.libraryId);
 if(!t||!h||ship.withdrawn||ship.escaped||h.powerModel==='capacitor')fail('Conventional ship required for mine fire');
 if(!order||typeof order!=='object'||Array.isArray(order)||Object.keys(order).some(k=>!allowedKeys.has(k))||typeof order.mountId!=='string'||typeof order.mineId!=='string'||!Number.isSafeInteger(order.gun))fail('Invalid mine shot');
 const m=s.minefield.mines.find(m=>m.id===order.mineId);
 if(!visible(s,ship,m))fail('Choose a detected stationary enemy mine');
 const mount=h.weaponMounts.find(x=>x.id===order.mountId),card=h.weapons.find(w=>w.id===mount?.weaponId);
 if(!card||!card.modes.includes('Standard')||card.weaponMovement||card.movementOnly||card.vorlonDynamicOnly||ballisticProfile(card.id)||['mass-driver','shock-cannon','plasma-stream','burst-beam'].includes(card.id))fail('Choose a reviewed damaging Standard mode ship gun');
 const w=weaponForMode(card,'Standard');
 if(defensiveOnly(w)||!guardianAllowsRole({weapon:w,trial:t,mountId:mount.id,role:'offensive',target:{kind:'fighter-flight'}})||!Array.isArray(w.fireControl)||!Number.isInteger(w.fireControl[1])&&!Number.isInteger(w.fireControl[2]))fail('Weapon cannot damage a stationary mine in offensive mode');
 if(variableRate(w)!==(order.rateOfFireTurns!==undefined)||order.rateOfFireTurns!==undefined&&!Number.isSafeInteger(order.rateOfFireTurns))fail('Choose the printed weapon firing interval');
 const option=selectedFiringOption(w,variableRate(w)?{rateOfFireTurns:order.rateOfFireTurns}:{});
 if(!option?.damageDice||option.damageDice.count===0&&!(option.fixedDamage>0))fail('Mine fire requires a damaging weapon');
 const e=effectiveCondition(t,s.turn);
 const r=weaponReadiness({trial:projectTrial(t,s.turn),mountId:mount.id,gun:order.gun,mode:'Standard',turn:s.turn,rateOfFireTurns:order.rateOfFireTurns??null});
 if(!r.ready||e.destroyedSystems.includes(mount.id))fail(r.reasons.join('; ')||'Gun destroyed');
 const sameHex=ship.q===m.q&&ship.r===m.r,previous=s.lastHexEntry?.[ship.id];
 const geometry={id:'mine:'+m.id,q:m.q,r:m.r,kind:'mine',owner_id:m.side};
 const prior=sameHex&&previous&&(previous.q!==m.q||previous.r!==m.r)?{shooter:previous,target:geometry}:null;
 if(!physicalMountArc({shooter:ship,target:geometry,arc:mount.arc,sameHexPrevious:prior}).allowed)fail('Mine outside verified firing arc');
 if(!lineOfSight({shooter:ship,target:geometry,units,blockingHexes:terrainBlockingHexes(s.scenario)}).clear)fail('Mine line of sight blocked');
 const range=mineDistance(ship,m);
 if(Number.isFinite(w.maximumRange)&&range>w.maximumRange)fail('Mine outside maximum weapon range');
 const rangePenalty=weaponRangePenalty({range,penaltyPerStep:w.rangePenaltyPerHex-(e.weapons[mount.id]?.rangeLoss??0),hexesPerStep:w.rangeHexesPerStep??1});
 const generalLock=s.minefield.turn===s.turn?s.minefield.general?.[ship.id]?.[m.id]??0:0;
 const specificEW=s.minefield.turn===s.turn?s.minefield.specificLocks?.find(l=>l.mineId===m.id&&l.unitId===ship.id&&l.side===ship.owner_id)?.offensiveEW??0:0;
 const targetNumber=mineAttackNumber({mine:m,rangePenalty,fireControl:w.fireControl,generalLock,specificEW,visible:true})+(e.fireModifier??0)+chaffPenalty(ship,s.turn);
 return {mine:m,weapon:w,hull:h,range,rangePenalty,generalLock,specificEW,targetNumber,damageLoss:e.weapons[mount.id]?.damageLoss??0};
}
export function validateMineShots(s,ship,orders,ordinaryShots=[],units=s.ships){
 if(!Array.isArray(orders)||orders.length>100)fail('Invalid stationary mine orders');
 if(!orders.length)return [];
 const used=new Set(ordinaryShots.map(key)),out=[];
 for(const o of orders){inspect(s,ship,o,units);if(used.has(key(o)))fail('Gun may only be declared once across ship fire, interception and mine fire');used.add(key(o));out.push({shipId:ship.id,mountId:o.mountId,gun:o.gun,mineId:o.mineId,...(o.rateOfFireTurns!==undefined?{rateOfFireTurns:o.rateOfFireTurns}:{})});}
 return out;
}
// Never expose unobserved mine IDs, type, signature, targeting instructions,
// or a hit number that would disclose its signature before specific lock-on.
export function mineShotOptions(s,ship,units=s.ships){
 if(!(s.minefield?.combatResearch||s.minefield?.dewShipCombatResearch)||s.phase!=='fire_commit'||!trial(ship)||s.unitPhaseLocks?.[ship.id]||s.locks?.[ship.owner_id])return [];
 const h=hullProfile(trial(ship).libraryId),out=[];
 for(const m of s.minefield.mines.filter(m=>visible(s,ship,m)))for(const mount of h?.weaponMounts??[]){
  const card=h.weapons.find(w=>w.id===mount.weaponId);
  if(!card?.modes?.includes('Standard'))continue;
  const w=weaponForMode(card,'Standard'),rates=variableRate(w)?[...new Set(w.firingOptions.map(x=>x.turns))]:[undefined];
  for(let gun=1;gun<=independentGunCount(w);gun++)for(const rateOfFireTurns of rates){
   const o={mountId:mount.id,gun,mineId:m.id,...(rateOfFireTurns!==undefined?{rateOfFireTurns}:{})};
   try{const d=inspect(s,ship,o,units);out.push({...o,shipId:ship.id,q:m.q,r:m.r,range:d.range,generalLock:d.generalLock,specificEW:d.specificEW});}catch(error){if(!(error instanceof RangeError))throw error;}
  }
 }
 return out;
}
export function resolveStationaryMineFire(s,die,units=s.ships){
 if(!(s.minefield?.combatResearch||s.minefield?.dewShipCombatResearch)||s.mineShotsResolvedTurn===s.turn)return;
 const planned=[];
 // Snapshot all legal fire after the ballistic tier. Shots on the same mine
 // remain simultaneous and every surviving committed gun expends its charge.
 for(const d of s.declarations??[])for(const row of d.fire.mineShots??[]){
  const ship=s.ships.find(u=>u.id===row.shipId&&u.owner_id===d.playerId);
  if(!ship)continue;
  const {shipId,...order}=row;
  try{planned.push({ship,order,data:inspect(s,ship,order,units)});}catch(error){if(!(error instanceof RangeError))throw error;}
 }
 for(const {ship,order,data} of planned){
  const {mine,weapon,hull,range,targetNumber,damageLoss}=data,t=trial(ship);
  const attackId=JSON.stringify(['stationary-mine',s.turn,ship.id,order.mountId,order.gun]),context={actorId:ship.owner_id,unitId:ship.id,targetId:'mine:'+mine.id,attackId};
  const shot={...order,shipId:ship.id,role:'offensive',mode:'Standard'};
  const misfire=offensiveMisfire(hull,shot,die,context);
  const [roll]=misfire.misfired?[null]:rollDice(die,20,1,{...context,label:'Fire At Detected Mine'});
  const hit=roll!==null&&roll<=targetNumber;
  let damage=0,damageDice=[];
  if(hit){
   ({damageDice}=shipDamageDice(weapon,shot,scopedDice(die,{...context,label:'Mine Target Damage'})));
   damage=rollVorchanDamage({libraryId:hull.id,mountId:order.mountId,chargeTurns:order.rateOfFireTurns??undefined,range,mode:'Standard',dice:damageDice,damageLoss,targetClass:'medium',committedShot:shot}).damage;
  }
  const next=hit?mineDamage(mine,damage):mine;
  Object.assign(mine,next);
  t.weaponReadiness[order.mountId][order.gun].lastFiredTurn=s.turn;
  commitAdvancedFire(t,{weapon,mountId:order.mountId,mode:'Standard',targetId:'mine:'+mine.id,hit,misfired:misfire.misfired});
  s.journal.push({turn:s.turn,phase:s.phase,type:'stationary_mine_fire',shipId:ship.id,mineId:mine.id,mountId:order.mountId,gun:order.gun,roll,hit,damage,damageDice,destroyed:mine.destroyed,...(misfire.roll!==null?{misfireRoll:misfire.roll}:{}),visibleTo:[ship.owner_id,mine.side]});
 }
 s.mineShotsResolvedTurn=s.turn;
}
