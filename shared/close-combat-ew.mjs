import {aegisPodOptions,aegisEligibleTargets,allocateAegisPods} from './aegis-sensor-pods.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {hexDistance} from './phases.mjs';
export function closeCombatTargets(ship,flights){
 return flights.filter(f=>f.owner_id!==ship.owner_id&&f.status==='deployed'&&hexDistance(ship,f)<=10);
}
export function allocateCloseCombatEW(ship,flights,reserved,allocation={}){
 if(!Number.isInteger(reserved)||reserved<0||!allocation||typeof allocation!=='object'||Array.isArray(allocation))throw new RangeError('Invalid CCEW allocation');
 const eligible=new Set(closeCombatTargets(ship,flights).map(f=>f.id));
 let spent=0;
 for(const [id,n] of Object.entries(allocation)){
  if(!eligible.has(id)||!Number.isInteger(n)||n<0)throw new RangeError('Invalid CCEW target or points');
  spent+=n;
 }
 if(spent>reserved)throw new RangeError('CCEW exceeds reserved sensor points');
 return {reserved,spent,unallocated:reserved-spent,targets:{...allocation}};
}

export function shipAegisPods(ship,turn){const t=ship.private_state?.trial;const h=t&&hullProfile(t.libraryId);return h?.scs?.systems?.some(s=>s.kind==='aegis-sensor-pod')?aegisPodOptions(h,t,effectiveCondition(t,turn),turn):[];}
export function allocateShipAegis(ship,flights,turn,assignments,ordinaryCCEW){return allocateAegisPods({ship,flights,pods:shipAegisPods(ship,turn),assignments,offensive:ship.private_state?.trial?.ewAllocation?.offensive??{},ordinaryCCEW});}
export function activeAegisTargets(ship,turn,assignments={}){const active=new Map(shipAegisPods(ship,turn).map(x=>[x.systemId,x.rating]));return Object.fromEntries(Object.entries(assignments).filter(([id])=>active.has(id)).map(([id,target])=>[target,active.get(id)]));}
export function shipAegisOptions(ship,flights,turn){const pods=shipAegisPods(ship,turn);return pods.length?{pods,targets:aegisEligibleTargets(ship,flights).filter(x=>!(ship.private_state?.trial?.ewAllocation?.offensive?.[x.id]>0)).map(x=>({id:x.id,label:x.label}))}:null;}
