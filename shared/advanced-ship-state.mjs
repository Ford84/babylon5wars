import {inactiveCruiseWeapons,surpriseRestricted,recoveryPower,surpriseReactorTurn} from './campaign-readiness.mjs';
import {cloudStateAt} from './shadow-special-scenarios.mjs';
import {hasBioDrives} from './shadow-stage1.mjs';
import {graviticShieldConfig,initialiseGraviticGenerators,graviticShieldPowerPlan,graviticEmitterOnline} from './gravitic-shields.mjs';
import {isCapacitorHull,vorlonAutonomous} from './vorlon-power.mjs';
import {isWorthusSource} from './worthus-layout.mjs';
import {isStarbase,basePowerNetwork,baseSectionPowerDemand} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {hasMultipleSensors,sensorBoostPlan} from './sensor-arrays.mjs';
import {burstPowerConstraints} from './burst-beam-rules.mjs';
import {shockReactorCapacity} from './shock-cannon-rules.mjs';
import {effectiveEngineHull} from './advanced-engine-module.mjs';
import {crewFor} from './crew-rules.mjs';
import {reactorOverloadAllowed,reactorContainmentChance} from './reactor-survival.mjs';
// Stage 11B: authoritative, serializable ship power and specialist state.
// The hull and damage inputs are server-owned; command inputs are choices only.
import {createAdaptiveArmour} from './adaptive-armour.mjs';
import {initialSustainedState,beginSustainedTurn,endSustainedWithoutShot,sustainedCardConfig} from './sustained-fire.mjs';
import {shieldSnapshot} from './shields.mjs';
import {regenerativeConfig,planRegenerativePower} from './regenerative-shields.mjs';
import {powerBudget,extraEWCost} from './preturn.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const cards=hull=>new Map((hull.weapons??[]).map(w=>[w.id,w]));
export function fixedSystemPower(hull){
 const byId=cards(hull),mounts=new Map((hull.weaponMounts??[]).map(m=>[m.id,m.weaponId]));
 const gravitic=graviticShieldConfig(hull);
 return Object.fromEntries(hull.scs.systems.flatMap(s=>{
  if(gravitic&&Object.hasOwn(gravitic.emitters,s.id))return [];
  const p=s.powerRequired??byId.get(mounts.get(s.id)??s.weaponCardId)?.powerRequired;
  return int(p)?[[s.id,p]]:[];
 }));
}
// Experimental house rule v1.8: installed per-mount dedicated NORMAL arming supply.
// General surplus is reconciled against net normal load at construction.
export function dedicatedWeaponSupply(hull){
 const map=hull.dedicatedWeaponPowerByMount??{},fixed=fixedSystemPower(hull),mounts=new Set((hull.weaponMounts??[]).map(m=>m.id));
 check(obj(map),'Invalid dedicated weapon supply');
 for(const [id,n] of Object.entries(map))check(mounts.has(id)&&int(n)&&n>0&&int(fixed[id])&&n<=fixed[id],'Dedicated supply must be assigned to a weapon and cannot exceed its normal load');
 const total=sum(Object.values(map));check((hull.dedicatedWeaponPower??0)===total,'Dedicated supply total must match mount assignments');
 return {total,byMount:map};
}
export function generalSystemPower(hull){
 const fixed=fixedSystemPower(hull),{byMount}=dedicatedWeaponSupply(hull);
 return Object.fromEntries(Object.entries(fixed).map(([id,n])=>[id,n-(byMount[id]??0)]));
}
// SCS nominal general reactor output: fixed normal load plus printed surplus.
export const shockReactorCapacityForHull=hull=>shockReactorCapacity({systemsPower:generalSystemPower(hull),extraPower:hull.extraPower+crewFor(hull).extraPower});
export function advancedSystemConfig(hull){
 const byId=cards(hull),systems=hull.scs.systems;
 return {sustained:Object.fromEntries((hull.weaponMounts??[]).flatMap(m=>{
  const w=byId.get(m.weaponId);
  return w?.modes?.includes('Sustained')?[[m.id,sustainedCardConfig(w)]]:[];
 })),gravitic:graviticShieldConfig(hull),shields:systems.filter(s=>['shield','shield-projector'].includes(s.kind)||s.kind==='regenerative-projector'&&s.shieldType==='confederation-em-gravitic').map(s=>({id:s.id,strength:s.shieldFactor})),
 jammers:systems.filter(s=>s.kind==='jammer').map(s=>s.id),
 tractors:systems.filter(s=>s.kind==='tractor').map(s=>s.id),
 adaptive:hull.adaptiveArmour??null,flyerCapacity:hull.assaultShuttleComplement?.capacity??hull.combatFlyers?.capacity??0};
}
export function initialiseAdvancedState(hull){
 const c=advancedSystemConfig(hull);
 const precharged=hull.initialSustainedMountIds??[];
 check(Array.isArray(precharged)&&new Set(precharged).size===precharged.length&&precharged.every(id=>Object.hasOwn(c.sustained,id)),'Initial sustained charge requires unique installed sustained mounts');
 if(!c.gravitic&&!c.adaptive&&!c.flyerCapacity&&!c.shields.length&&!c.jammers.length&&!c.tractors.length&&!Object.keys(c.sustained).length)return null;
 // No unsupported scenario-specific prior allocation is silently inferred.
 const initial=c.adaptive?.initiallyAllocated??{};
 check(!Object.values(initial).some(n=>n!==0),'Prior adaptive allocation requires scenario adjudication');
 return {revision:1,sustained:Object.fromEntries(Object.keys(c.sustained).map(id=>[id,{...initialSustainedState(),...(precharged.includes(id)?{armed:c.sustained[id].armingTurns}:{})}])),
 shields:Object.fromEntries(c.shields.map(s=>[s.id,{criticalLoss:0,absorptionDisabled:false}])),
 jammers:Object.fromEntries(c.jammers.map(id=>[id,{critical:'none'}])),
 adaptiveArmour:c.adaptive?createAdaptiveArmour({pool:c.adaptive.pool,maximumPerCategory:c.adaptive.maximumPerWeaponType,categoryLimits:c.adaptive.categoryLimits??{},preAvailable:c.adaptive.preAvailable??0,priorExposure:c.adaptive.priorExposure??{}}):null,
 tractorReservations:{},combatFlyers:[],...(c.gravitic?{graviticGenerators:initialiseGraviticGenerators(c.gravitic),graviticPower:null,projectorOrders:null}:{})};
}
// All extra demands compete for the SAME surplus. Base weapon power is already
// included in the printed SCS deficit. Zero-power diamonds release zero.
export function calculateReactorBudget({hull,deactivated=[],destroyedSystems=[],reactorLoss=0,purchasedThrust=0,ewPower=0,sustainedPower=0,tractorPower=0,shieldPower=0,shutdown=false,maintainingJump=false,allowShutdown=false,baseTrial=null,baseDemand=null,shutdownReactors=[]}){
 check(!isCapacitorHull(hull),'Use capacitor power allocation');
 const fixed=generalSystemPower(hull),cloud=baseTrial?.shadowCloud?.exposure?.inside?baseTrial.shadowCloud:null;
 check(Array.isArray(deactivated)&&new Set(deactivated).size===deactivated.length&&deactivated.every(id=>Object.hasOwn(fixed,id)),'Invalid power deactivation');
 check(Array.isArray(destroyedSystems)&&!deactivated.some(id=>destroyedSystems.includes(id)),'Destroyed systems cannot release power');
 check([reactorLoss,purchasedThrust,ewPower,sustainedPower,tractorPower,shieldPower].every(int),'Invalid power demand');
 check(typeof shutdown==='boolean'&&typeof maintainingJump==='boolean','Invalid power state');
 // Cloud-damped mounts remain a spent load, never a source of spare power.
 deactivated=deactivated.filter(id=>!cloud?.disabled.includes(id));
 if(isStarbase(hull)){
  check(!purchasedThrust&&!maintainingJump,'Bases cannot purchase thrust or maintain jump points');
  check(baseTrial?.condition?.damage,'Section reactor state required for a base');
  const requiredPower=ewPower+sustainedPower+tractorPower+shieldPower,extraDemand=baseDemand??{primary:ewPower};
  check(Object.values(extraDemand).reduce((n,v)=>n+v,0)===requiredPower,'Section-level power demand required');
  const network=basePowerNetwork({hull,systemPower:fixed,damage:baseTrial.condition.damage,reactors:baseTrial.condition.effects.baseReactors??{},shutdownReactors,deactivated,extraDemand:shutdown?{}:extraDemand,surpriseTurn:surpriseReactorTurn(baseTrial)});
  if(!shutdown&&!network.valid)throw new RangeError('Insufficient section reactor power; deactivate systems in the affected section');
  check(!shutdown||requiredPower===0,'Offline base cannot purchase power');
  const unusedPower=shutdown?0:Math.max(0,network.pooledBalance)+network.sections.filter(s=>s.isolated).reduce((n,s)=>n+Math.max(0,s.balance),0);
  return {freedPower:deactivated.reduce((n,id)=>n+fixed[id],0),shortage:network.shortage,reactorShutdown:shutdown,availablePower:unusedPower+requiredPower,requiredPower,unusedPower,thrustPower:0,ewPower,sustainedPower,tractorPower,shieldPower,baseNetwork:network};
 }
 const base=powerBudget({extraPower:hull.extraPower+crewFor(hull).extraPower,reactorLoss,systems:Object.entries(fixed).map(([id,power])=>({power,deactivated:deactivated.includes(id),destroyed:destroyedSystems.includes(id)}))});
 if(baseTrial?.campaignReadiness?.mode==='surprised'&&(baseTrial.campaignReadiness.checkedTurn||1)<=5&&(!hull.shadowEquipment||surpriseRestricted(baseTrial,baseTrial.campaignReadiness.checkedTurn||1))){
  const nominal=Math.max(0,hull.extraPower+crewFor(hull).extraPower+sum(Object.values(fixed)));
  const fractionPower=recoveryPower('surprised',baseTrial.campaignReadiness.checkedTurn||1,nominal);
  const available=base.available-(nominal-fractionPower);
  // During the initial skeleton-crew period power is unavailable, but the
  // engine still provides half free thrust. Do not model it as reactor shutdown.
  const first=(baseTrial.campaignReadiness.checkedTurn||1)<=2;
  base.available=first?0:available;base.shortage=Math.max(0,-base.available);base.reactorShutdown=base.available<0;
 }
 if(isStarbase(hull)&&purchasedThrust)throw new RangeError('Bases cannot purchase thrust');
 if(isOrbitalSatellite(hull)&&purchasedThrust)throw new RangeError('Orbital satellites cannot purchase thrust');
 if(hasBioDrives(hull)&&purchasedThrust)throw new RangeError('Printed N/A Bio-Drive engine efficiency does not permit purchased thrust');
 if(purchasedThrust&&hull.impulseDrive?.verified){
  const engine=hull.scs.systems.find(s=>s.kind==='engine');
  check(engine&&!deactivated.includes(engine.id)&&!destroyedSystems.includes(engine.id),'Offline impulse engine cannot purchase thrust');
 }
 const thrustPower=hasBioDrives(hull)?0:Math.ceil(purchasedThrust*hull.engineEfficiency.power/hull.engineEfficiency.thrust);
 const requiredPower=thrustPower+ewPower+sustainedPower+tractorPower+shieldPower;
 if(base.reactorShutdown&&!shutdown&&(!allowShutdown||baseTrial?.campaignReadiness?.mode==='surprised'&&!hull.shadowEquipment&&(baseTrial.campaignReadiness.checkedTurn||1)<=5))throw new RangeError('Reactor power shortage exceeds verified deactivations');
 const reactorShutdown=shutdown||base.reactorShutdown||destroyedSystems.includes(hull.scs.systems.find(s=>s.kind==='reactor')?.id??'reactor');
 const availablePower=reactorShutdown||maintainingJump?0:base.available;
 check(requiredPower<=availablePower,'Insufficient reactor power: power purchases exceed available reactor power');
 return {freedPower:base.recovered,shortage:base.shortage,reactorShutdown,availablePower,requiredPower,unusedPower:availablePower-requiredPower,thrustPower,ewPower,sustainedPower,tractorPower,shieldPower};
}
// Accept only mount IDs (double arming) and explicit reservations (tractor).
// The actual tractor cost will be determined by server geometry in Stage 11G.
export function prepareShipPower({hull,trial,turn,deactivated=[],destroyedSystems=[],reactorLoss=0,purchasedThrust=0,extraEW=0,shutdown=false,maintainingJump=false,doubleArm=[],tractorReserve={},activeGraviticShields,regenerativeOrders,shutdownReactors=[]}){
 check(int(turn)&&turn>0&&trial.powerAllocation?.turn!==turn,'Power already committed or invalid turn');
 if(((trial.condition?.damage?.shockPowerLoss??0)+(trial.condition?.damage?.burstBeam?.permanentLoss??0)+(trial.condition?.damage?.permanentPowerLoss??0))>0&&reactorLoss>=shockReactorCapacityForHull(hull))shutdown=true;
 check(Array.isArray(deactivated)&&new Set(deactivated).size===deactivated.length,'Invalid power allocation');
 check(Array.isArray(doubleArm)&&new Set(doubleArm).size===doubleArm.length&&obj(tractorReserve)&&Object.values(tractorReserve).every(int),'Invalid advanced power choices');
 check(int(extraEW),'Invalid extra EW');
 check(Array.isArray(shutdownReactors)&&new Set(shutdownReactors).size===shutdownReactors.length&&shutdownReactors.every(id=>isStarbase(hull)&&hull.scs.systems.some(s=>s.kind==='reactor'&&s.id===id)&&!destroyedSystems.includes(id)),'Invalid section reactor shutdown');
 const offlineSections=hull.scs.systems.filter(s=>shutdownReactors.includes(s.id)).map(s=>s.section);
 deactivated=[...new Set([...deactivated,...Object.keys(generalSystemPower(hull)).filter(id=>!destroyedSystems.includes(id)&&offlineSections.includes(hull.scs.systems.find(s=>s.id===id)?.section))])];
 const c=advancedSystemConfig(hull),initial=initialiseAdvancedState(hull);
 const state=trial.advancedSystems??initial;
 check(!initial||state?.revision===1,'Invalid advanced state revision');
 check(!initial||trial.advancedSystems||turn===1,'Advanced state missing from ongoing battle');
 check(doubleArm.every(id=>Object.hasOwn(c.sustained,id))&&Object.keys(tractorReserve).every(id=>c.tractors.includes(id)),'Unknown advanced power mount');
 const cloud=cloudStateAt(trial,turn),dead=new Set(destroyedSystems),inactive=new Set([...deactivated,...inactiveCruiseWeapons(trial).filter(id=>!dead.has(id)&&Object.hasOwn(fixedSystemPower(hull),id)),...(surpriseRestricted(trial,turn)?Object.keys(fixedSystemPower(hull)).filter(id=>!dead.has(id)):[]),...burstPowerConstraints(trial,turn,destroyedSystems).forced,...(cloud?.disabled??[]).filter(id=>!dead.has(id)&&Object.hasOwn(generalSystemPower(hull),id))]);
 if(cloud?.exposure.inside&&doubleArm.length)throw new RangeError('Energy Damping Field prevents sustained double arming');
 for(const [id,sc] of Object.entries(c.sustained)){
  const prev=state.sustained[id];
  check(prev&&prev.turn===turn-1,'Missing sustained arming history');
  if(prev.cooldownTurn===turn&&!dead.has(id))inactive.add(id);
 }
 check(!doubleArm.some(id=>dead.has(id)||inactive.has(id)),'Inactive or cooling weapon cannot double-arm');
 check(!Object.entries(tractorReserve).some(([id,p])=>p&&(dead.has(id)||inactive.has(id))),'Inactive tractor cannot reserve power');
 const baseBudget=calculateReactorBudget({hull,deactivated:[...inactive],destroyedSystems,reactorLoss,shutdown,maintainingJump,allowShutdown:true,shutdownReactors,baseTrial:trial});
 const doubleIds=baseBudget.reactorShutdown||maintainingJump?[]:Object.keys(c.sustained).filter(id=>!dead.has(id)&&!inactive.has(id)&&(doubleArm.includes(id)||state.sustained[id].active));
 check(!(baseBudget.reactorShutdown||maintainingJump)||(!doubleArm.length&&!Object.values(tractorReserve).some(Boolean)),'Insufficient reactor power: offline reactor or jump maintenance cannot reserve specialist power');
 const sustainedPower=sum(doubleIds.map(id=>c.sustained[id].power)),tractorPower=sum(Object.values(tractorReserve));
 const gravitic=graviticShieldPowerPlan(c.gravitic,state,{turn,selected:activeGraviticShields,dead:destroyedSystems,deactivated:[...inactive],shutdown:baseBudget.reactorShutdown});
 const regenerative=regenerativeConfig(hull);
 check(regenerative||regenerativeOrders===undefined,'No regenerative shields installed');
 const regenPlan=regenerative?planRegenerativePower(regenerative,trial.condition?.damage?.regenerativeShields,{turn,dead:destroyedSystems,deactivated:[...inactive],shutdown:baseBudget.reactorShutdown||maintainingJump,orders:regenerativeOrders??{}}):null;
 const shieldPower=(gravitic?.totalPower??0)+(regenPlan?.power??0);
 const boost=sensorBoostPlan(hull,trial,{destroyedSystems,deactivated:[...inactive],crewBonus:crewFor(hull).sensorStrength,points:extraEW});
 const b=calculateReactorBudget({hull:effectiveEngineHull(hull,trial),deactivated:[...inactive],destroyedSystems,reactorLoss,purchasedThrust,ewPower:boost.power,sustainedPower,tractorPower,shieldPower,shutdown,maintainingJump,allowShutdown:true,shutdownReactors,baseTrial:trial,...(isStarbase(hull)?{baseDemand:baseSectionPowerDemand(hull,{ewPower:boost.power,doubleMountPower:Object.fromEntries(doubleIds.map(id=>[id,c.sustained[id].power])),tractorReserve:{...tractorReserve,...Object.fromEntries(Object.entries(gravitic?.byGenerator??{}).map(([id,g])=>[id,g.extraPower]))}})}:{})});
 const actualInactive=b.reactorShutdown?Object.keys(fixedSystemPower(hull)).filter(id=>!dead.has(id)):[...inactive];
 const allocation={turn,purchasedThrust,extraEW,...(isStarbase(hull)?{shutdownReactors:[...shutdownReactors]}:{}),...(hasMultipleSensors(hull)&&extraEW?{sensorBoostId:boost.arrayId}:{}),deactivated:actualInactive,reactorShutdown:b.reactorShutdown,unusedPower:b.unusedPower,availablePower:b.availablePower,thrustPower:b.thrustPower,ewPower:b.ewPower,...(b.baseNetwork?{baseNetwork:b.baseNetwork}:{})};
 if(!state)return {allocation,advancedSystems:null,budget:b,...(regenPlan?{regenerativeShields:regenPlan.state}:{})};
 const next=structuredClone(state);
 for(const [id,sc] of Object.entries(c.sustained)){
  const prev=state.sustained[id],online=!b.reactorShutdown&&!maintainingJump&&!dead.has(id)&&!actualInactive.includes(id);
  let n=beginSustainedTurn(sc,prev,{turn,power:online?sc.power*(doubleIds.includes(id)?2:1):0,online});
  if(!online&&!n.completed)n=endSustainedWithoutShot(n,{offlineEntireTurn:true});
  next.sustained[id]=n;
 }
 next.tractorReservations=b.reactorShutdown?{}:{...tractorReserve};
 if(gravitic){next.graviticPower=gravitic;next.projectorOrders=null;allocation.activeGraviticShields=[...gravitic.active];}
 allocation.advancedPower={sustained:b.sustainedPower,tractor:b.tractorPower,...(gravitic?{shield:b.shieldPower}:{})};
 allocation.doubleArmed=b.reactorShutdown?[]:doubleIds;
 return {allocation,advancedSystems:next,budget:b,...(regenPlan?{regenerativeShields:regenPlan.state}:{})};
}
// End-of-turn hook: unspent sustained fire is not carried into the next turn
// as a phantom shot. Stage 11D records actual shots before this hook.
export function finishAdvancedPowerTurn(trial,turn){
 if(!trial.advancedSystems)return trial;
 const next=structuredClone(trial);
 for(const [id,s] of Object.entries(next.advancedSystems.sustained)){
  if(s.turn!==turn)throw new RangeError('Sustained turn state out of sync');
  if(!s.completed)next.advancedSystems.sustained[id]=endSustainedWithoutShot(s,{offlineEntireTurn:!s.online&&s.power===0});
 }
 return next;
}
// Authoritative projections for the next defensive integration stage.
// No private arming or reserved power is exported to opponents.
export function advancedDefenceCondition(hull,trial,turn,destroyedSystems=[],terrain='normal-space'){
 if(!trial.advancedSystems)return null;
 const c=advancedSystemConfig(hull),a=trial.advancedSystems,dead=new Set(destroyedSystems);
 const p=trial.powerAllocation,off=dead.has('reactor')||p?.turn===turn&&p.reactorShutdown;
 const autonomous=vorlonAutonomous(hull,trial);
 const forced=new Set(burstPowerConstraints(trial,turn,destroyedSystems).forced);
 const inactive=id=>!!off||forced.has(id)||p?.turn===turn&&p.deactivated.includes(id);
 const shieldInactive=id=>inactive(id)||!!c.gravitic&&(!graviticEmitterOnline(c.gravitic,a,p,id,turn,destroyedSystems,p?.deactivated??[])||a.projectorOrders?.turn===turn&&Object.hasOwn(a.projectorOrders.targets,id));
 return {shields:shieldSnapshot(c.shields.map(s=>({...s,strength:Math.max(0,s.strength-(autonomous?1:0)-(c.gravitic&&terrain==='nebula'?1:0)),...a.shields[s.id],destroyed:dead.has(s.id),deactivated:!!shieldInactive(s.id)}))),
 jammers:Object.fromEntries(c.jammers.map(id=>[id,{installed:true,powered:!inactive(id),destroyed:dead.has(id),critical:a.jammers[id].critical}])),
 adaptiveArmour:{...a.adaptiveArmour?.allocated}};
}
export function publicPowerJournal(allocation){
 if(!allocation.advancedPower)return allocation;
 // Double arming is secret until fired. Surplus/purchases can disclose it.
 return {turn:allocation.turn,deactivated:allocation.deactivated,reactorShutdown:allocation.reactorShutdown,...(allocation.activeGraviticShields?{activeGraviticShields:[...allocation.activeGraviticShields]}:{})};
}

// Passive player never fires weapons. Preserve a legal reactor budget,
// rather than needlessly shutting down a deficit hull each turn.
// Compare one-turn useful output with expected irreversible loss over a
// provisional four-turn planning horizon. Primary loss ends the battle.
export function aiSectionReactorShutdown(hull,trial,dead=[],underThreat=true,batteryValue=null){
 // Independent sectional shutdown follows the reviewed base layout, not hull identity.
 if(!isStarbase(hull)||isWorthusSource(hull))return [];
 const systems=hull.scs.systems,fixed=generalSystemPower(hull),lost=new Set(dead);
 const value=s=>s.kind==='weapon'?3:s.kind==='sensor'?5:s.kind==='command'?8:s.kind==='hangar'?3:1;
 return systems.filter(r=>r.kind==='reactor'&&!lost.has(r.id)&&trial.condition.effects.baseReactors?.[r.id]?.containmentBreach).filter(r=>{
  if(r.section==='primary'||!underThreat)return true;
  const local=systems.filter(s=>s.section===r.section&&s.kind!=='reactor'&&!lost.has(s.id));
  const permanent=local.reduce((n,s)=>n+value(s),0);
  const effect=trial.condition.effects.baseReactors[r.id],nominal=systems.filter(s=>s.section===r.section).reduce((n,s)=>n+(fixed[s.id]??0),0);
  const load=local.reduce((n,s)=>n+(fixed[s.id]??0),0);
  const fraction=load?Math.min(1,Math.max(0,nominal-(effect.powerLoss??0))/load):0;
  const useful=local.filter(s=>(fixed[s.id]??0)>0).reduce((n,s)=>n+(s.kind==='weapon'&&batteryValue?Math.max(0,batteryValue(s.id)):value(s)),0)*fraction;
  const risk=reactorContainmentChance(hull,trial.condition.damage.tracks[r.id].marked)/100;
  return useful<=4*risk*permanent;
 }).map(r=>r.id);
}
export function passivePowerChoices(hull,trial,turn,destroyedSystems=[],reactorLoss=0,underThreat=true,batteryValue=null){
 if(isCapacitorHull(hull))return {deactivated:[],shutdown:true,purchasedThrust:0,extraEW:0};
 const dead=new Set(destroyedSystems),fixed=generalSystemPower(hull),deactivated=new Set(Object.entries(trial.advancedSystems?.sustained??{}).filter(([id,s])=>!dead.has(id)&&(s.active||s.cooldownTurn===turn)).map(([id])=>id));
 for(const id of burstPowerConstraints(trial,turn,destroyedSystems).forced)deactivated.add(id);
 if(trial.jump?.maintaining)for(const m of hull.weaponMounts)if(!dead.has(m.id))deactivated.add(m.id);
 const config=graviticShieldConfig(hull),shieldPlan=()=>graviticShieldPowerPlan(config,trial.advancedSystems,{turn,dead:destroyedSystems,deactivated:[...deactivated],shutdown:dead.has('reactor')});
 if(isStarbase(hull)){
  const shutdownReactors=aiSectionReactorShutdown(hull,trial,destroyedSystems,underThreat,batteryValue);
  const offlineSections=hull.scs.systems.filter(s=>shutdownReactors.includes(s.id)).map(s=>s.section);
  for(const id of Object.keys(fixed))if(!dead.has(id)&&offlineSections.includes(hull.scs.systems.find(s=>s.id===id)?.section))deactivated.add(id);
  const surpriseTurn=surpriseReactorTurn(trial);if(surpriseRestricted(trial,turn))for(const id of Object.keys(fixed))if(!dead.has(id))deactivated.add(id);
  // When tactical values are supplied, shed the least useful load per
  // recovered power point. The network still determines legal relief.
  const systemValue=id=>{
   const system=hull.scs.systems.find(s=>s.id===id);
   if(system?.kind==='weapon')return Math.max(0,batteryValue?.(id)??3);
   return ({command:12,sensor:10,hangar:6,shield:6,reactor:12,engine:4})[system?.kind]??1;
  };
  const candidates=Object.entries(fixed).filter(([id,n])=>n>0&&!dead.has(id)&&!deactivated.has(id)).sort((a,b)=>(batteryValue&&!isWorthusSource(hull)?systemValue(a[0])/a[1]-systemValue(b[0])/b[1]:0)||b[1]-a[1]||a[0].localeCompare(b[0]));
  let net;for(let i=0;i<=candidates.length;i++){net=basePowerNetwork({hull,systemPower:fixed,damage:trial.condition.damage,reactors:trial.condition.effects.baseReactors??{},shutdownReactors,deactivated:[...deactivated],surpriseTurn,...(config?{extraDemand:baseSectionPowerDemand(hull,{tractorReserve:Object.fromEntries(Object.entries(shieldPlan().byGenerator).map(([id,g])=>[id,g.extraPower]))})}:{})});if(net.valid)break;const deficit=net.sections.filter(s=>s.balance<0&&s.isolated).map(s=>s.section);const candidate=net.policy==='worthus-symmetric-shared-reactors-v1'?candidates.find(([id])=>!deactivated.has(id)&&basePowerNetwork({hull,systemPower:fixed,damage:trial.condition.damage,reactors:trial.condition.effects.baseReactors??{},shutdownReactors,deactivated:[...deactivated,id],surpriseTurn}).shortage<net.shortage):candidates.find(([id])=>!deactivated.has(id)&&(!deficit.length||deficit.includes(hull.scs.systems.find(s=>s.id===id)?.section)));if(!candidate)break;deactivated.add(candidate[0]);}
  return {deactivated:[...deactivated],shutdown:!net?.valid,...(shutdownReactors.length?{shutdownReactors}:{})};
 }
 const balance=()=>hull.extraPower+crewFor(hull).extraPower-reactorLoss+sum([...deactivated].filter(id=>!cloudStateAt(trial,turn)?.disabled.includes(id)).map(id=>fixed[id]??0))-(shieldPlan()?.totalPower??0);
 let remaining=balance();
 // When damage creates a Primordial power deficit, preserve the
 // main slicers and sensors for ordinary tactical combat, shedding jump-point
 // disruption and phasing first. Still fall back to every legal system when
 // damage makes the preferred allocation insufficient. This is an automatic
 // allocation preference, not a change to the player's power rules.
 const primordials=hull.shadow?.primordial===true&&Array.isArray(hull.primordialUpgrade?.weaponUpgrades);
 const shedPriority=id=>{
  if(hull.impulseDrive?.verified&&hull.scs.systems.some(s=>s.id===id&&s.kind==='engine'))return 5;
  if(!primordials)return 0;
  const system=hull.scs.systems.find(s=>s.id===id);
  if(hull.weaponMounts.some(m=>m.id===id&&m.weaponId==='vortex-disruptor'))return 0;
  if(system?.kind==='phasing-drive')return 1;
  if(hull.primordialUpgrade.weaponUpgrades.some(u=>u.mountId===id))return 4;
  if(system?.kind==='sensor')return 3;
  return 2;
 };
 const candidates=Object.entries(fixed).filter(([id,n])=>n>0&&!dead.has(id)&&!deactivated.has(id)&&id!=='jump_aft_centre').sort(([a,x],[b,y])=>shedPriority(a)-shedPriority(b)||Number(b==='jammer')-Number(a==='jammer')||y-x||a.localeCompare(b));
 for(const [id,n] of candidates){if(remaining>=0)break;deactivated.add(id);remaining=balance();}
 return {deactivated:[...deactivated],shutdown:dead.has('reactor')||remaining<0||reactorOverloadAllowed(hull)&&!!trial.condition?.effects?.containmentBreach};
}
