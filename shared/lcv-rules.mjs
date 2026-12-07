// 2E Rules Compendium printed pp. 111–112 (PDF 112–113).
import {isLightCombatVessel} from './reactor-survival.mjs';
export {isLightCombatVessel};
export const engineSystem=h=>h?.scs?.systems.find(s=>s.kind===(isLightCombatVessel(h)?'drive':'engine'));
export const sensorSystem=h=>h?.scs?.systems.find(s=>s.kind===(isLightCombatVessel(h)?'control':'sensor'));
export function validateLcvEW({available,offensive,defensive=0,closeCombat=0,other=0,offensiveCap=available}){
 const vals=Object.values(offensive??{});
 if(![available,offensiveCap,defensive,closeCombat,other,...vals].every(n=>Number.isSafeInteger(n)&&n>=0))throw new RangeError('Invalid LCV EW allocation');
 const attack=vals.reduce((a,b)=>a+b,0);
 if(attack+defensive+closeCombat+other>available||attack<Math.min(offensiveCap,Math.max(0,available-2))||defensive+closeCombat+other>2)throw new RangeError('LCV must allocate all but two EW points offensively');
 return true;
}
export function validateLcvDriveAllocation(h,allocation,cost){
 const id=engineSystem(h)?.id;
 if(!id||Object.entries(allocation).some(([k,n])=>k!==id||!Number.isSafeInteger(n)||n<0)||Object.values(allocation).reduce((a,b)=>a+b,0)!==cost)throw new RangeError('Allocate the manoeuvre cost to the combined drive');
 return true;
}
export const lcvCalledShotAllowed=system=>system?.kind==='weapon';

 // Apply facing priority only to eligible surviving mounts. If none bears,
 // retain the surviving options; a destroyed bearing mount is not a candidate.
export function lcvBearingPriority(hull,candidates,bearingIds){
 if(!isLightCombatVessel(hull))return candidates;
 const preferred=candidates.filter(id=>bearingIds.includes(id));
 return preferred.length?preferred:candidates;
}
