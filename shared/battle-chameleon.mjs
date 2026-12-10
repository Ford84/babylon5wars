import {sensorProfile} from './advanced-defences.mjs';
import {sensorBypassesTechnology} from './advanced-sensors.mjs';
import {burstPowerConstraints} from './burst-beam-rules.mjs';
import {initialiseCSSDefences,cssConventionalDefencesSupported,publicCSSAdaptiveArmour} from './chameleon-defences.mjs';
// Authoritative battle adapter for ship-mounted Chameleon Sensor Suites.
// No client input can replace an already programmed false identity.
import {chameleonDisguiseAllowed,chameleonEquipmentIssues,initialiseChameleon,chameleonDisguised,chameleonOnline,chameleonObservers,revealChameleon,reconcileChameleon,chameleonPublicIdentity,classifyChameleonHit,commitApparentDamage,apparentSignature} from './chameleon-sensors.mjs';
import {impossibleApparentAcceleration,apparentWeaponsCompatible,apparentMovementStep} from './chameleon-observation.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {fighterAllowedInHangar,fighterFlightData} from './fighter-catalog.mjs';
import {jumpPointRange,jumpPointMayMaintain} from './vorlon-power.mjs';
import {crewJumpDelay,crewQuality} from './crew-rules.mjs';
import {hexDistance} from './phases.mjs';
import {shipBallisticProfile} from './ballistic-profiles.mjs';
import {isBreachingPod,podPurchaseLimit,podProfile} from './breaching-pod-rules.mjs';
import {armedPodProfileForFaction} from './breaching-pod-catalog.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
import {carrierArmedShuttleProfile,combatFlyerCapacity} from './flyer-shuttle.mjs';
const trial=u=>u.private_state?.trial;
const fail=m=>{throw new RangeError(m);};
export function prepareChameleonTrial(hull,design,lookup,newDamage){
 const supplied=design!==undefined&&design!==null;
 if(hull.chameleonSensors===undefined){if(supplied)fail('This hull has no Chameleon Sensors');return undefined;}
 if(chameleonEquipmentIssues(hull).length)fail('Invalid Chameleon Sensor installation');
 if(supplied&&(typeof design!=='string'||!design||design.startsWith('custom-test:')))fail('Choose a registered apparent ship class');
 const apparent=supplied?lookup(design):null;
 if(supplied&&!chameleonDisguiseAllowed(hull,apparent))fail('Ineligible Chameleon disguise');
 const css=initialiseChameleon(hull,apparent,apparent?newDamage(apparent.id):null);
 // Existing unsupported-hull programming and release guards are unchanged.
 return apparent&&cssConventionalDefencesSupported(apparent)?initialiseCSSDefences(css,apparent):css;
}
export const hasBattleChameleon=s=>(s.ships??[]).some(u=>!!trial(u)?.chameleon);
export function chameleonCondition(u,turn,condition){
 const t=trial(u),c=condition(t,turn),power=t.powerAllocation;
 return {destroyedSystems:c.destroyedSystems??[],deactivated:power?.turn===turn?power.deactivated??[]:[],reactorShutdown:c.powerOff===true,shipDestroyed:c.shipDestroyed===true};
}
function storeReveal(s,u,old,next){
 trial(u).chameleon=next;
 if(old!==next&&!old.revealed&&next.revealed){
  s.journal??=[];
  s.journal.push({turn:s.turn,phase:s.phase,type:'chameleon_revealed',shipId:u.id});
 }
}
function observers(s,condition,position=null){
 const ships=(s.ships??[]).map(u=>{const c=condition(trial(u),s.turn);return {id:u.id,ownerId:u.owner_id,kind:'ship',q:u.q,r:u.r,active:!u.withdrawn&&!u.escaped&&!c.shipDestroyed,sensorProfile:c.sensorStrength===0?null:sensorProfile(u)};});
 const craft=[...(s.shuttles??[]),...(s.fighterFlights??[])].map(u=>({id:u.id,ownerId:u.owner_id,kind:u.kind==='fighter-flight'?'fighter':'shuttle',q:u.q,r:u.r,active:u.status==='deployed'&&u.escapedTurn!==s.turn&&(u.kind!=='fighter-flight'||u.fighters?.length>0&&fighterFlightStatus(u).activeCount>0),sensorProfile:u.kind==='fighter-flight'&&u.flightType&&!u.flightCriticals?.specialLost?sensorProfile(u):null}));
 return [...ships,...craft].map(u=>position?.id===u.id?{...u,q:position.q,r:position.r}:u);
}
// Call on the authoritative state, including individual visited hexes of a batched move.
// Detection is automatic when eligible opposing units get within the source radius.
export function refreshBattleChameleons(s,condition,position=null){
 if(!hasBattleChameleon(s))return s;
 const units=observers(s,condition,position);
 for(const u of s.ships){
  const old=trial(u)?.chameleon;if(!chameleonDisguised(old))continue;
  let next=reconcileChameleon(old,chameleonCondition(u,s.turn,condition),s.turn);
  const point=units.find(x=>x.id===u.id);
  if(chameleonDisguised(next)&&point?.active){
   // Existing CSS release is strictly two-player. The real hull, not the
   // apparent signature, determines whether its masking resists sensors.
   const targetProfile=sensorProfile(u),advanced=units.some(o=>o.active&&o.ownerId!==point.ownerId&&sensorBypassesTechnology(o.sensorProfile,targetProfile));
   if(advanced)next=revealChameleon(next,'advanced-sensors',s.turn);
   else if(chameleonObservers(point,units).length)next=revealChameleon(next,'proximity',s.turn);
  }
  if(next!==old)storeReveal(s,u,old,next);
 }
 return s;
}
export function revealForObservedManoeuvre(s,u,action,lookup,observedSpeed=null){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old))return;
 const h=lookup(old.disguiseHullId);if(!h)fail('Missing apparent hull');
 const pivot=['pivot-start','pivot-halt','agile-pivot'].includes(action?.type);
 const roll=['roll-start','roll-halt','agile-roll'].includes(action?.type);
 if(impossibleApparentAcceleration(h,action)||pivot&&h.pivotCost===null||roll&&h.rollCost===null||action?.type?.startsWith('agile-')&&!h.agile||action?.retainPivot===true&&!h.graviticDrive||action?.type==='turn'&&(action.steps??1)>1&&!h.agile){
  storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));return;
 }
 if(Number.isSafeInteger(observedSpeed)){
  const result=apparentMovementStep(h,old.apparentMovement,{turn:s.turn,speed:observedSpeed,action});
  const next={...old,apparentMovement:result.state};
  storeReveal(s,u,old,result.impossible?revealChameleon(next,'incompatible-action',s.turn):next);
 }
}
export function revealForObservedWeapon(s,u,weaponId,lookup){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old))return;
 const h=lookup(old.disguiseHullId);if(!h)fail('Missing apparent hull');
 if(!h.weaponMounts?.some(m=>m.weaponId===weaponId))storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));
}
// Called only once the relevant offensive or actually used defensive guns
// are observed. Reservations and arming are still masked.
export function revealForObservedGuns(s,u,shots,lookup){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old)||!shots.length)return;
 const real=lookup(trial(u).libraryId),apparent=lookup(old.disguiseHullId);
 if(!real||!apparent)fail('Missing Chameleon weapon profile');
 const observed=shots.map(shot=>({weaponId:real.weaponMounts.find(m=>m.id===shot.mountId)?.weaponId,mode:shot.mode}));
 if(!apparentWeaponsCompatible(apparent,observed))storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));
}
// Kitchen Sink p195 §10.6.1: a publicly observable action impossible
// for the apparent hull reveals the disguise. Use validated carrier events,
// not submitted orders or private aboard maintenance. Printed capacity and
// launch/recovery rate are necessary bounds; no invented fighter allowance.
export function revealForObservedHangar(s,u,events,lookup){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old))return;
 const h=lookup(old.disguiseHullId);if(!h)fail('Missing apparent hull');
 const observed=events.filter(e=>e.shipId===u.id&&['fighter_flight_launched','fighters_recovered','shuttle_launched','shuttle_recovered'].includes(e.type));
 if(!observed.length)return;
 const fighterEvents=observed.filter(e=>e.type==='fighter_flight_launched'||e.type==='fighters_recovered');
 const count=xs=>xs.reduce((n,e)=>n+(e.count??1),0);
 const podEvents=observed.filter(e=>e.shuttleId&&isBreachingPod(s.shuttles.find(x=>x.id===e.shuttleId)));
 const craftEvents=observed.filter(e=>e.shuttleId&& !isBreachingPod(s.shuttles.find(x=>x.id===e.shuttleId))&&armedShuttleProfile(s.shuttles.find(x=>x.id===e.shuttleId)));
 const fighterCount=count(fighterEvents),shuttleCount=observed.length-fighterEvents.length-podEvents.length-craftEvents.length;
 const podCapacity=podPurchaseLimit(h),podCompatible=podEvents.every(e=>{const id=s.shuttles.find(x=>x.id===e.shuttleId)?.craftType;return id===podProfile(h)?.id||id===armedPodProfileForFaction(h.faction)?.id;});
 const craftCompatible=craftEvents.every(e=>armedShuttleProfile(s.shuttles.find(x=>x.id===e.shuttleId))===carrierArmedShuttleProfile(h));
 const flightType=e=>s.fighterFlights.find(f=>f.id===e.flightId)?.flightType??s.fighterFlights.find(f=>f.id===e.from)?.flightType;
 const hangar=h.hangar,track=h.scs.systems.find(x=>x.id==='hangar');
 const lost=track&&(old.apparentDamage?.tracks?.[track.id]?.marked??0)>=track.boxes;
 const impossible=lost||!hangar||count(observed)>(h.hangarRate??2)||fighterCount>(hangar.fighters??0)||shuttleCount>(hangar.shuttles??0)||podEvents.length>podCapacity||!podCompatible||craftEvents.length>0&&(craftEvents.length>combatFlyerCapacity(h)||!craftCompatible)||fighterEvents.some(e=>{const type=flightType(e);return !type||!fighterAllowedInHangar(h,fighterFlightData(type));});
 if(impossible)storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));
}
// Kitchen Sink §§10.3.5–10.3.8 (pp185–186), §10.6.1 (p195).
// Only validated public vortex actions are evidence. Use the apparent
// damage track and its own observed recharge history, not the real engine.
export function observeCSSJump(s,u,point,action,lookup){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old))return;
 const h=lookup(old.disguiseHullId);if(!h)fail('Missing apparent hull');
 const engine=h.scs.systems.find(x=>x.kind==='jump-engine');
 const history=old.apparentJump??{readyTurn:1};
 if(action==='close'){
  if(engine&&h.jumpDelay)storeReveal(s,u,old,{...old,apparentJump:{readyTurn:s.turn+crewJumpDelay(h.jumpDelay,crewQuality(h))}});
  return;
 }
 const destroyed=engine&&(old.apparentDamage?.tracks?.[engine.id]?.marked??0)>=engine.boxes;
 const incompatible=!engine||!h.jumpDelay||destroyed||hexDistance(u,point)>jumpPointRange(h)||
  (action==='open'&&history.readyTurn>s.turn)||
  (action==='maintain'&&!jumpPointMayMaintain(h,{},s.turn,point.activeTurn));
 if(incompatible)storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));
}
// Public launch counts are bounded by the apparent hull's installed
// launchers and printed capacity. Do not reveal hidden stored ammunition.
export function revealForObservedBallistics(s,u,salvos,lookup){
 const old=trial(u)?.chameleon;if(!chameleonDisguised(old)||!salvos.length)return;
 const h=lookup(old.disguiseHullId);if(!h)fail('Missing apparent hull');
 const counts=new Map();
 for(const a of salvos)counts.set(a.weaponId,(counts.get(a.weaponId)??0)+a.count);
 for(const [id,count] of counts){
  const profile=shipBallisticProfile(id),capacity=(h.weaponMounts??[]).filter(m=>m.weaponId===id).length*(profile?.magazine?1:profile?.capacity??0);
  if(count>capacity){storeReveal(s,u,old,revealChameleon(old,'incompatible-action',s.turn));return;}
 }
}
// Ordinary activation announcements disclose power, not readiness or charge history.
export function publicWeaponActivation(u,hull,turn,condition){
 const c=chameleonCondition(u,turn,condition);
 return Object.fromEntries((hull?.weaponMounts??[]).map(m=>[m.id,!c.shipDestroyed&&!c.reactorShutdown&&!c.destroyedSystems.includes(m.id)&&!c.deactivated.includes(m.id)]));
}
// This is a ship-only projection, not a complete battle view or journal redactor.
export function projectedChameleonShip(s,u,playerId,lookup,condition){
 const t=trial(u),css=t?.chameleon;
 if(!css||u.owner_id===playerId)return null;
 const c=chameleonCondition(u,s.turn,condition);
 const disguise=chameleonDisguised(css),online=chameleonOnline(css,c);
 if(!disguise&&!online)return null;
 const real=lookup(t.libraryId),apparent=disguise?lookup(css.disguiseHullId):null;
 const signature=disguise?apparentSignature(css,apparent):null;
 if(signature){
  const forced=burstPowerConstraints({condition:{damage:css.apparentDamage}},s.turn).forced;
  for(const id of forced)if(Object.hasOwn(signature,id))signature[id]=false;
 }
 const p=chameleonPublicIdentity(css,{real,apparent,realDamage:t.condition.damage,condition:c,apparentWeaponStatus:signature});
 return {id:u.id,owner_id:u.owner_id,label:disguise?p.label:u.label,q:u.q,r:u.r,facing:u.facing,speed:u.speed,withdrawn:!!u.withdrawn,public_state:{libraryId:p.libraryId,hullClass:p.hullClass,trial:true,damage:{...p.damage,libraryId:p.libraryId},weaponStatus:p.weaponStatus,...(disguise&&css.apparentDefences?.advancedSystems?.graviticPower?.turn===s.turn?{activeGraviticShields:[...css.apparentDefences.advancedSystems.graviticPower.active]}:{}),...(publicCSSAdaptiveArmour(css)!==null?{adaptiveArmour:publicCSSAdaptiveArmour(css)}:{})}};
}
// Shared dual-hit dispatch contract for combat-tier adapters. Both thresholds must
// be obtained from the ordinary targeting engine. Caller supplies authoritative
// damage adjudication; never apply apparent damage to the real ship.
export function resolveChameleonAttack(css,{roll,apparentThreshold,actualThreshold,realDamage,applyApparent,applyActual}){
 if(!chameleonDisguised(css))fail('No active disguise to resolve');
 const hits=classifyChameleonHit({roll,apparentThreshold,actualThreshold});
 let next=css,actual=realDamage;
 if(hits.apparentHit)next=commitApparentDamage(css,applyApparent(structuredClone(css.apparentDamage)));
 if(hits.actualHit&&!hits.hiddenOnly)actual=applyActual(structuredClone(realDamage));
 return {css:next,realDamage:actual,publicHit:hits.apparentHit,hiddenDamageRequired:hits.hiddenOnly};
}
