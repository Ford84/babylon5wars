// Kitchen Sink §§5.13, 7.4.9 and Hyperion Aegis Cruiser SCS 2E/SF p1.
// Separate physical CCEW devices. Never add their output to the normal EW pool.
import {hexDistance} from './phases.mjs';
const int=n=>Number.isSafeInteger(n)&&n>0;
export function aegisPodOptions(hull,trial,condition,turn){
 if(!hull||!trial||!condition||condition.shipDestroyed||condition.powerOff||condition.commandDisabled)return [];
 const inactive=trial.powerAllocation?.turn===turn?trial.powerAllocation.deactivated??[]:[];
 return (hull.scs?.systems??[]).filter(s=>s.kind==='aegis-sensor-pod'&&(s.armour===0||s.verified===true&&Number.isSafeInteger(s.armour)&&s.armour>=0)&&int(s.iconValue)&&int(s.powerRequired)&&!condition.destroyedSystems?.includes(s.id)&&!inactive.includes(s.id)&&!trial.condition?.effects?.aegisPods?.[s.id]?.disabled).map(s=>({systemId:s.id,rating:s.iconValue,power:s.powerRequired}));
}
export function aegisEligibleTargets(ship,flights){return flights.filter(f=>f.kind==='fighter-flight'&&f.status==='deployed'&&f.owner_id!==ship.owner_id&&hexDistance(ship,f)<=10);}
export function allocateAegisPods({ship,flights,pods,assignments={},offensive={},ordinaryCCEW={}}){
 if(!assignments||typeof assignments!=='object'||Array.isArray(assignments))throw new RangeError('Invalid Aegis assignments');
 const eligible=new Set(aegisEligibleTargets(ship,flights).map(f=>f.id)),byId=new Map(pods.map(p=>[p.systemId,p])),targets={};
 for(const [podId,targetId] of Object.entries(assignments)){
  if(!byId.has(podId)||!eligible.has(targetId))throw new RangeError('Unavailable Aegis pod or fighter target');
  if(Object.hasOwn(targets,targetId)||offensive[targetId]>0||ordinaryCCEW[targetId]>0)throw new RangeError('Aegis CCEW cannot combine with another pod or ship EW');
  targets[targetId]=byId.get(podId).rating;
 }
 return {assignments:{...assignments},targets};
}
export function aegisCritical(total){if(!Number.isSafeInteger(total))throw new RangeError('Invalid Aegis critical total');return total>=16;}
export function aegisCalledShotBonus(system){return system?.kind==='aegis-sensor-pod'?2:0;}
