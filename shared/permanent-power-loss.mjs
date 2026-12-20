import {disableWarpEngine} from './warp-drive.mjs';
// Confederation Phase 9 §4: permanent loss reduces the common tactical pool.
// The caller supplies the verified nominal capacity and adjudicated loss.
export function applyPermanentPowerLoss(trial,{amount,capacity}){
 if(!trial?.condition?.damage||!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(capacity)||capacity<0)
  throw new RangeError('Invalid permanent power loss');
 const next=structuredClone(trial),damage=next.condition.damage;
 const previous=damage.permanentPowerLoss??0;
 if(!Number.isSafeInteger(previous)||previous<0||previous>capacity)throw new RangeError('Invalid power loss checkpoint');
 damage.permanentPowerLoss=Math.min(capacity,previous+amount);
 return next;
}

// EM Missile structure hits are non-physical. The caller must resolve the
// source weapon, shields and hit location, and supply the server-owned d10.
export function applyEmMissileStructureLoss(trial,{systemId,hull,roll,capacity}){
 const system=hull?.scs?.systems?.find(s=>s.id===systemId);
 if(!system?.verified||system.kind!=='structure'||!trial?.condition?.damage?.tracks?.[systemId]||!Number.isSafeInteger(roll)||roll<1||roll>10)throw new RangeError('Invalid EM missile structure hit');
 return applyPermanentPowerLoss(trial,{amount:roll,capacity});
}

// Designer decision: an unshielded EM missile hit shuts the selected system
// down for the battle, without marking any physical damage boxes.
export function applyEmMissileSystemHit(trial,{systemId,hull,turn,systemPower}){
 const system=hull?.scs?.systems?.find(s=>s.id===systemId),track=trial?.condition?.damage?.tracks?.[systemId];
 if(!system?.verified||system.kind==='structure'||!track||track.marked>=system.boxes||!Number.isSafeInteger(turn)||turn<1||!systemPower||typeof systemPower!=='object')throw new RangeError('Invalid EM missile system hit');
 const power=systemPower[systemId]??0;
 if(!Number.isSafeInteger(power)||power<0)throw new RangeError('Invalid system power');
 const next=structuredClone(trial),damage=next.condition.damage;
 damage.emMissileShutdown??={};
 if(!damage.emMissileShutdown[systemId])damage.emMissileShutdown[systemId]={turn,power};
 if(system.kind==='warp-engine'&&damage.warpDrive?.engines?.[systemId])damage.warpDrive=disableWarpEngine(damage.warpDrive,{id:systemId,turn});
 return next;
}

// The battle caller supplies its authoritative covering shield and selected
// regenerative facing. A working shield stops this non-physical missile.
// Dice and hit location are required only after protection fails.
export function resolveEmMissileImpact(trial,{hull,turn,shield=null,regenerativeFacing=null,systemId=null,systemPower={},structureRoll=null,capacity=null,protectionOnly=false}){
 if(!trial?.condition?.damage||!hull?.scs?.systems||!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid EM missile impact');
 if(shield&&Number.isFinite(shield.strength)&&shield.strength>0&&!shield.absorptionDisabled)return {trial:structuredClone(trial),effect:{kind:'shielded'}};
 const regen=trial.condition.damage.regenerativeShields;
 if(regen){
  if(!['forward','aft','port','starboard'].includes(regenerativeFacing))throw new RangeError('Regenerative facing required');
  if(regen.covered?.[regenerativeFacing]&&regen.strength?.[regenerativeFacing]>0)return {trial:structuredClone(trial),effect:{kind:'shielded',facing:regenerativeFacing}};
 }
 if(protectionOnly)return {trial:structuredClone(trial),effect:{kind:'unshielded'}};
 const system=hull.scs.systems.find(s=>s.id===systemId);
 if(!system?.verified)throw new RangeError('Verified EM missile hit location required');
 if(system.kind==='structure')return {trial:applyEmMissileStructureLoss(trial,{systemId,hull,roll:structureRoll,capacity}),effect:{kind:'power-loss',systemId,roll:structureRoll}};
 return {trial:applyEmMissileSystemHit(trial,{systemId,hull,turn,systemPower}),effect:{kind:'shutdown',systemId}};
}

// Apply the reviewed ionic effects to the actual tracks reached by one
// resolved standard volley. The source profile is supplied by the firing
// weapon, never inferred from a generic Ion or EM damage category.
export function applyIonicPowerAndNacelleHit(state,{profile,trace,systems,capacity,turn,systemPower={}}){
 const divisors={'fighter-ionic-lascannon':5,'ionic-interceptor':5,'capital-ionic-lascannon':3};
 if(!Object.hasOwn(divisors,profile)&&profile!=='ionic-rocket-pod')throw new RangeError('Unreviewed ionic profile');
 if(!state?.tracks||!Array.isArray(trace)||!Array.isArray(systems)||!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid ionic damage event');
 const byId=new Map(systems.map(s=>[s.id,s]));
 let structureDamage=0;
 for(const entry of trace){
  const system=byId.get(entry.systemId);
  if(!system||!Number.isSafeInteger(entry.marked)||entry.marked<0)throw new RangeError('Invalid ionic damage trace');
  if(system.kind==='structure')structureDamage+=entry.marked;
 }
 const primaryHit=trace.some(entry=>entry.marked>0&&byId.get(entry.systemId).kind==='structure'&&byId.get(entry.systemId).section==='primary');
 const loss=!structureDamage?0:profile==='ionic-rocket-pod'?(primaryHit?3:2):Math.max(1,Math.floor(structureDamage/divisors[profile]));
 let next=applyPermanentPowerLoss({condition:{damage:state}},{amount:loss,capacity}).condition.damage;
 // Rocket pods have their own immediate critical procedure. They do not
 // inherit the Lascannon's powered-system shutdown and critical modifier.
 if(profile==='ionic-rocket-pod')return next;
 for(const entry of trace){
  const system=byId.get(entry.systemId),id=entry.systemId;
  if(!entry.marked||system.kind==='structure')continue;
  // The ionic card resets a jump drive's recharge when that drive is hit.
  // Projection applies the event to the ship-level jump state exactly once.
  if(system.kind==='jump-engine')next.ionicJumpResetTurn=turn;
  if(system.kind==='warp-engine'&&next.warpDrive?.engines?.[id])next.warpDrive=disableWarpEngine(next.warpDrive,{id,turn});
  if(Object.hasOwn(systemPower,id)){
   const power=systemPower[id];
   if(!Number.isSafeInteger(power)||power<0)throw new RangeError('Unverified ionic system power');
   next.ionicShutdown??={};
   next.ionicShutdown[id]={turn,power};
  }else if(system.kind!=='warp-engine'){
   next.ionicCriticals??={};
   if(next.ionicCriticals.turn!==turn)next.ionicCriticals={turn,systems:{}};
   next.ionicCriticals.systems[id]=(next.ionicCriticals.systems[id]??0)+(profile==='capital-ionic-lascannon'?6:5);
  }
 }
 return next;
}
