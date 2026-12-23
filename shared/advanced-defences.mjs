import {hasConfederationRules} from './confederation-rules.mjs';
import {isRepairLocked} from './repair-restoration.mjs';
import {eligiblePhasingShields,phasingBypassesField} from './shadow-phased-weapons.mjs';
import {fighterShieldSelection} from './fighter-advanced-defences.mjs';
import {graviticShieldConfig,graviticGeneratorCritical,strongestShieldProjection,enhanceShieldSnapshot} from './gravitic-shields.mjs';
import {sensorBypassesTechnology,sensorPenetratesJammer} from './advanced-sensors.mjs';
import {breachingPodProfileById} from './breaching-pod-catalog.mjs';
import {isCombatFlyer} from './flyer-shuttle.mjs';
// Stage 11C: common server-side defensive integration. Clear-space rules.
import {hullProfile} from './hull-registry.mjs';
import {advancedDefenceCondition} from './advanced-ship-state.mjs';
import {jammerState,jammerCritical,jammerTargeting} from './jammers.mjs';
import {selectShield,absorbShieldVolleys} from './shields.mjs';
import {adaptiveOptions,allocateAdaptiveArmour,recordAdaptiveExposure,adaptiveProtection} from './adaptive-armour.mjs';
import {hexDistance} from './phases.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {isInterceptor,interceptorWebModifier} from './interceptor-rules.mjs';
import {physicalMountArc,checkMountArc} from './weapon-targeting.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';
import {armedShuttleProfile,COMBAT_FLYER,LARISI,ASSAULT_FLYER,TKHAR,HADES} from './combat-flyers.mjs';
const trial=u=>u?.private_state?.trial;
export const unitHull=u=>hullProfile(trial(u)?.libraryId??u?.libraryId??u?.public_state?.libraryId);
export function sensorProfile(u){
 if(u?.kind==='fighter-flight')return fighterFlightData(u.flightType);
 const h=unitHull(u)??hullProfile(u?.libraryId),cfg=h?.confederationSensors,t=trial(u);
 if(!cfg?.verified||!cfg.advancedSensors||!t)return h;
 const active=(cfg.sensorIds??[]).some(id=>{
  const system=h.scs?.systems.find(s=>s.id===id&&s.kind==='sensor'),track=t.condition?.damage?.tracks?.[id];
  return system&&track&&track.marked<system.boxes&&!(t.powerAllocation?.deactivated??[]).includes(id)&&!t.condition?.damage?.ionicShutdown?.[id]&&!t.condition?.damage?.emMissileShutdown?.[id];
 });
 return active?h:{...h,confederationSensors:{...cfg,advancedSensors:false}};
}
export const sensorBypasses=(attacker,defender)=>sensorBypassesTechnology(sensorProfile(attacker),sensorProfile(defender));
const faction=u=>breachingPodProfileById(u?.craftType)?.factions[0]??([COMBAT_FLYER,ASSAULT_FLYER].includes(armedShuttleProfile(u))?'Minbari':armedShuttleProfile(u)===LARISI?'Centauri':armedShuttleProfile(u)===TKHAR?'Narn Regime':armedShuttleProfile(u)===HADES?'Earth Alliance':u?.kind==='fighter-flight'?fighterFlightData(u.flightType).faction:unitHull(u)?.faction);
export function defenceState(unit,turn,hull=unitHull(unit)){
 const t=trial(unit);
 if(hull&&t?.advancedSystems){
  const dead=hull.scs.systems.filter(s=>(t.condition?.damage?.tracks?.[s.id]?.marked??0)>=s.boxes||isRepairLocked(t.condition,s.id)).map(s=>s.id);
  const d=advancedDefenceCondition(hull,t,turn,dead,unit.shieldTerrain);
  return d?{...d,shields:enhanceShieldSnapshot(d.shields,unit.projectedShieldBonus?.turn===turn?unit.projectedShieldBonus:null)}:d;
 }
 return t?null:unit?.public_state?.advancedDefence??null;
}
// Power allocation may be older than current forced shutdowns (e.g. start of
// turn or damage during combat). Passive coverage does not require gun charge,
// a functional command system, or an unused defensive-fire reserve.
function webOfflineMounts(ship,turn,condition){
 const t=trial(ship),p=ship.public_state??{};
 return new Set([...(t?(t.powerAllocation?.turn===turn?t.powerAllocation.deactivated??[]:[]):p.deactivated??[]),...(condition?.shadowCloud?.disabled??[]),...(condition?.burstPower?.forced??[]),...(t?.shadowCloud?.exposure?.turn===turn?t.shadowCloud.disabled??[]:[]),...(!t?p.inactiveInterceptorWeb??[]:[])]);
}
// Web coverage is public; private offensive/defensive choices are not.
export function publicInactiveInterceptorWeb(ship,turn,hull=unitHull(ship),condition=null){
 if(hull?.faction!=='Earth Alliance'&&!hasConfederationRules(hull))return [];
 const t=trial(ship),offline=webOfflineMounts(ship,turn,condition??(t?.libraryId?effectiveCondition(t,turn):ship.public_state?.condition));
 return (hull.weaponMounts??[]).filter(m=>isInterceptor(hull.weapons.find(w=>w.id===m.weaponId))&&(offline.has(m.id)||!hasConfederationRules(hull)&&t?.guardianModes?.[m.id]?.mode==='switching'&&t.guardianModes[m.id].readyTurn>turn)).map(m=>m.id);
}
export function interceptorWebForAttack({attacker,target,turn,hull=unitHull(target),sameHexPrevious=attacker?.sameHexPrevious?.[target?.id]??null,weapon=null}){
 if(hull?.faction!=='Earth Alliance'&&!hasConfederationRules(hull)||!attacker||!target||sensorBypassesTechnology(sensorProfile(attacker),hull)||phasingBypassesField(weapon,'energy-web',isFirstOneTechnology(hull)))return 0;
 const mounts=(hull.weaponMounts??[]).flatMap(m=>{
  const weapon=hull.weapons.find(w=>w.id===m.weaponId);
  return isInterceptor(weapon)?[{m,weapon}]:[];
 });
 if(!mounts.length)return 0;
 const t=trial(target);
 const condition=t?effectiveCondition(t,turn):target.public_state?.condition;
 if(!condition)return 0;
 const offline=new Set(publicInactiveInterceptorWeb(target,turn,hull,condition));
 if(hasConfederationRules(hull)){
  const rating=hull.confederationRules.interceptorWebRating;
  if(!Number.isSafeInteger(rating)||rating<0)throw new RangeError('Verified Confederation interceptor web rating required');
  return !condition.powerOff&&!condition.shipDestroyed&&mounts.some(({m})=>!offline.has(m.id)&&!condition.destroyedSystems?.includes(m.id))?-rating:0;
 }
 const approach=sameHexPrevious??attacker.sameHexPrevious?.[target.id];
 const previous=approach?{shooter:approach.target,target:approach.shooter}:null;
 return interceptorWebModifier({faction:hull.faction,reactorShutdown:!!condition.powerOff||!!condition.shipDestroyed,mounts:mounts.map(({m,weapon})=>({
  weapon,powered:!offline.has(m.id),destroyed:condition.destroyedSystems?.includes(m.id)===true,
  // The public snapshot contains only whether coverage is offline. Active
  // offensive and defensive mode produce exactly the same passive field.
  mode:'defensive',
  covers:physicalMountArc({shooter:target,target:attacker,arc:m.arc,sameHexPrevious:previous}).allowed
 }))});
}
export function jammerAgainst(attacker,target,turn){
 const d=defenceState(target,turn);
 const a=faction(attacker),b=faction(target);
 const penetrates=sensorPenetratesJammer(sensorProfile(attacker),sensorProfile(target),{attackerRace:a,defenderRace:b});
 const states=Object.values(d?.jammers??{}).map(j=>({...j,penetrates}));
 if(trial(target)?.darkMatterJammerDisabledTurn===turn)return {};
 if(target?.kind==='fighter-flight'&&target.status==='deployed'&&fighterFlightData(target.flightType).specialRules?.jammer===true&&!target.flightCriticals?.specialLost)states.push({installed:true,powered:true,penetrates});
 if(target?.status==='deployed'&&breachingPodProfileById(target.craftType)?.jammer===true)states.push({installed:true,powered:true,penetrates});
 return states.find(j=>jammerState(j)==='full')??states.find(j=>jammerState(j)==='partial')??{};
}
export function jammerBlocksLink(attacker,target,turn){return jammerState(jammerAgainst(attacker,target,turn))!=='none';}
export function defenceRange({attacker,target,turn,baseRangePenalty,offensiveEW,ordinaryLockOn=true}){
 return jammerTargeting({baseRangePenalty,offensiveEW,ordinaryLockOn,jammer:jammerAgainst(attacker,target,turn)});
}
// Shield coverage is authoritative. Preview-only callers may use the strongest
// shield; committed defence orders require a defender choice at overlaps.
export function shieldSelectionForAttack({attacker,target,turn,hull=unitHull(target),range=hexDistance(attacker,target),selectedId,weapon=null}){
 if(weapon?.shieldBypass==='tri-phasic'){
  if(selectedId!=null)throw new RangeError('Tri-phasic fire bypasses shielding');
  return {shield:null,choices:[],requiresChoice:false,bypassed:true};
 }
 if(target.kind==='fighter-flight')return fighterShieldSelection(target,{range,attackerKind:attacker.kind??'ship',selectedId});
 const d=defenceState(target,turn,hull);
 if(!d?.shields?.length||!hull){if(selectedId!=null)throw new RangeError('Shield selection unavailable');return {shield:null,choices:[],requiresChoice:false};}
 const previous=attacker.sameHexPrevious?.[target.id];
 const coveringIds=hull.scs.systems.filter(s=>(['shield','shield-projector'].includes(s.kind)||s.kind==='regenerative-projector'&&s.shieldType==='confederation-em-gravitic')&&checkMountArc({shooter:target,target:attacker,arc:s.arc,sameHexPrevious:previous?{shooter:previous.target,target:previous.shooter}:null}).allowed).map(s=>s.id);
 const eligible=eligiblePhasingShields(weapon,hull,d.shields,isFirstOneTechnology(sensorProfile(target)));
 return selectShield(eligible,{range,attackerKind:attacker.kind??'ship',coveringIds:coveringIds.filter(id=>eligible.some(s=>s.id===id)),selectedId,sameHexFighterProtection:hasConfederationRules(hull)});
}
export function shieldForAttack(args){
 let selection=shieldSelectionForAttack(args);
 if(selection.requiresChoice){
  const best=[...selection.choices].sort((a,b)=>b.strength-a.strength||Number(a.absorptionDisabled)-Number(b.absorptionDisabled)||a.id.localeCompare(b.id))[0];
  selection=shieldSelectionForAttack({...args,selectedId:best.id});
 }
 return selection.shield;
}
export function defensiveDamage({damage,shield,adaptiveArmour,weaponCategory,triPhasic=false}){
 const r=shield?absorbShieldVolleys({shield},[damage]):{damage:[damage],absorbed:[0]};
 const adaptive=adaptiveArmour?adaptiveProtection(adaptiveArmour,weaponCategory,{triPhasic}):0;
 return {damage:r.damage[0],shieldAbsorbed:r.absorbed[0],adaptiveArmour:adaptive};
}
export function adaptiveDecisionRequired(t,turn){
 const a=t?.advancedSystems?.adaptiveArmour;if(!a||a.lastEWTurn>=turn)return false;
 return Object.values(adaptiveOptions(a,turn).available).some(n=>n>0);
}
export function commitAdaptiveDecision(t,turn,additions={}){
 if(!additions||typeof additions!=='object'||Array.isArray(additions))throw new RangeError('Invalid adaptive allocation');
 const a=t?.advancedSystems?.adaptiveArmour;
 if(!a){if(Object.keys(additions).length)throw new RangeError('Ship has no adaptive armour');return;}
 t.advancedSystems.adaptiveArmour=allocateAdaptiveArmour(a,{turn,phase:'ew',additions});
}
export function applyExposure(t,{attackId,weaponCategory,damageBeforeArmour,turn,continuationId}){
 const a=t?.advancedSystems?.adaptiveArmour;if(!a)return;
 const id=continuationId??attackId;
 // A sustained beam can first hit on its second/third turn. Release the
 // point then, not on its earlier miss, and never release it a second time.
 if(continuationId&&Object.keys(a.seen).some(k=>JSON.parse(k)[1]===id))return;
 t.advancedSystems.adaptiveArmour=recordAdaptiveExposure(a,{attackId:id,weaponCategory,hit:true,damageBeforeArmour,turn});
}
export function applyDefensiveCritical(state,systemId,kind,total){
 if(!state||!Number.isInteger(total)||total<1)throw new RangeError('Invalid specialist critical state');
 if(kind==='shield-generator')return graviticGeneratorCritical(state,systemId,total);
 if(kind==='shield'||kind==='shield-projector'){
  const s=state.shields[systemId];if(!s)throw new RangeError('Unknown shield');
  const effects=[];
  if(total>=16&&total<=19||total>=25){s.criticalLoss++;effects.push('Shield Strength Reduced By 1');}
  if(total>=20){s.absorptionDisabled=true;effects.push('Shield Damage Absorption Disabled');}
  return effects;
 }
 if(kind==='jammer'){
  const s=state.jammers[systemId];if(!s)throw new RangeError('Unknown jammer');
  const c=jammerCritical(total);
  if(c==='burnout'||c==='partial'&&s.critical==='none')s.critical=c;
  return c==='none'?[]:[c==='burnout'?'Complete Jammer Burnout':'Partial Jammer Burnout'];
 }
 throw new RangeError('Not a defensive system');
}

// Fighter/shuttle fire is a later tier. A shield selected during the
// reveal may have been destroyed by ship fire. Use the sole surviving
// covering shield (or none), never retain a destroyed shield.
export function laterTierShieldChoice({attacker,target,turn,selectedId,hull=unitHull(target)}){
 const selection=shieldSelectionForAttack({attacker,target,turn,hull});
 if(selectedId!=null&&selection.choices.some(x=>x.id===selectedId))return selectedId;
 if(selection.requiresChoice)throw new RangeError('Defender shield selection required for later combat tier');
 return selection.shield?.id??null;
}

// Rebuild the projection bonus from current authoritative geometry at each
// combat tier. The snapshot contains only a scalar bonus, not the source trial.
export function shieldProjectionSnapshot(units,turn,{terrain='normal-space'}={}){
 units=units.map(u=>{if(!u.projectedShieldBonus&&!u.shieldTerrain&&terrain!=='nebula')return u;const {projectedShieldBonus,shieldTerrain,...clean}=u;return terrain==='nebula'?{...clean,shieldTerrain:terrain}:clean;});
 if(!units.some(u=>trial(u)?.advancedSystems?.projectorOrders?.turn===turn&&Object.keys(trial(u).advancedSystems.projectorOrders.targets).length))return units;
 const sources=units.filter(u=>trial(u)?.advancedSystems?.projectorOrders?.turn===turn).map(u=>{
  const t=trial(u),h=unitHull(u),c=effectiveCondition(t,turn);
  return {...u,private_state:{trial:{...t,condition:{...t.condition,destroyedSystems:c.destroyedSystems}}},projectionLive:!u.withdrawn&&!c.shipDestroyed&&!c.powerOff};
 });
 return units.map(u=>{
  if(unitHull(u)?.class==='enormous'||u.withdrawn)return u;
  const p=strongestShieldProjection(u,sources,turn,{configFor:v=>graviticShieldConfig(unitHull(v)),trialFor:trial,live:v=>v.projectionLive,range:hexDistance,units,arc:(a,b,arc)=>physicalMountArc({shooter:a,target:b,arc,sameHexPrevious:a.sameHexPrevious?.[b.id]}).allowed,terrain});
  return p.strength?{...u,projectedShieldBonus:{turn,...p}}:u;
 });
}
