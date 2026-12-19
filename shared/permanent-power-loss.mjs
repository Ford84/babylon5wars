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

// Apply the reviewed ionic effects to the actual tracks reached by one
// resolved standard volley. The source profile is supplied by the firing
// weapon, never inferred from a generic Ion or EM damage category.
export function applyIonicPowerAndNacelleHit(state,{profile,trace,systems,capacity,turn}){
 const divisors={'fighter-ionic-lascannon':5,'ionic-interceptor':5,'capital-ionic-lascannon':3};
 if(!Object.hasOwn(divisors,profile))throw new RangeError('Unreviewed ionic profile');
 if(!state?.tracks||!Array.isArray(trace)||!Array.isArray(systems)||!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid ionic damage event');
 const byId=new Map(systems.map(s=>[s.id,s]));
 let structureDamage=0;
 for(const entry of trace){
  const system=byId.get(entry.systemId);
  if(!system||!Number.isSafeInteger(entry.marked)||entry.marked<0)throw new RangeError('Invalid ionic damage trace');
  if(system.kind==='structure')structureDamage+=entry.marked;
 }
 const loss=structureDamage?Math.max(1,Math.floor(structureDamage/divisors[profile])):0;
 let next=applyPermanentPowerLoss({condition:{damage:state}},{amount:loss,capacity}).condition.damage;
 for(const entry of trace){
  if(entry.marked>0&&byId.get(entry.systemId).kind==='warp-engine'&&next.warpDrive?.engines?.[entry.systemId]){
   next.warpDrive=disableWarpEngine(next.warpDrive,{id:entry.systemId,turn});
  }
 }
 return next;
}
