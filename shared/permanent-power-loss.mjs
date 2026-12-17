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
