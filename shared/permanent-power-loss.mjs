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
