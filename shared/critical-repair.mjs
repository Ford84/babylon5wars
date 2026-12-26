import {isStarbase} from './starbase-rules.mjs';
import {hasMultipleSensors} from './sensor-arrays.mjs';
import {hasBackupCommand} from './command-systems.mjs';
import {hasIndependentBays} from './hangar-bays.mjs';
// 2E Rules Compendium, Self-Repair Systems; Kitchen Sink 10.18.2.
// Track each repairable constituent of a critical, not an aggregate roll.
// Only the authoritative critical resolver creates these records.
const get=(obj,path)=>path.reduce((v,k)=>v?.[k],obj);
function set(obj,path,value){let v=obj;for(const k of path.slice(0,-1)){v[k]??={};v=v[k];}v[path.at(-1)]=value;}
const clone=structuredClone;
const number=(path,amount)=>({type:'number',path,amount});
const flag=path=>({type:'flag',path,value:true});
const level=(path,value)=>({type:'level',path,value});
const root=['condition','effects'];
const e=(key)=>[...root,key];
const weapon=(id,key)=>[...root,'weapons',id,key];
const thrust=(id,key)=>[...root,'thrusters',id,key];
const shield=(id,key)=>['advancedSystems','shields',id,key];
const jammer=id=>['advancedSystems','jammers',id,'critical'];
function operations(sys,label,hull){
 const id=sys.id;
 const commandPath=key=>sys.kind==='command'&&hasBackupCommand(hull)?[...root,'commandSystems',id,key]:e(key);
 switch(label){
  case 'antimatter_range_plus_3':return [flag(weapon(id,'antimatterRangeReduced'))];
  case 'antimatter_x_minus_2':return [flag(weapon(id,'antimatterDamageReduced'))];
  case 'range_penalty_worsened':return [number(weapon(id,'rangeLoss'),1)];
  case 'damage_minus_2_per_die_minimum_1':return [number(weapon(id,'damageLoss'),2)];
  case 'Outlet Failure':return [number(thrust(id,'outletFailures'),1)];
  case 'Reduced Efficiency':return [number(thrust(id,'efficiencyLosses'),1)];
  case 'Free Thrust Reduced By 2':return [number(e('engineLoss'),2)];
  case 'Initiative Reduced By 1':return [number(commandPath('initiativeLoss'),1)];
  case 'Fire Control Reduced By 1':
  case 'Fire Control Reduced By 1 (Severe Power Loss)':return [number(commandPath('fireControlLoss'),1)];
  case 'Sensor Controls Damaged':return [number(commandPath('sensorLoss'),2),flag(commandPath('offensiveLimited'))];
  case 'Major Communications Disruption':return [number(commandPath('initiativeLoss'),2)];
  case 'Docking Links Damaged':return [number(hasIndependentBays(hull)?[...root,'hangarBays',id,'slow']:e('hangarSlow'),1)];
  case 'Partial Bay Collapse':return [number(hasIndependentBays(hull)?[...root,'hangarBays',id,'collapse']:e('hangarCollapse'),1)];
  case 'Shield Strength Reduced By 1':return [number(shield(id,'criticalLoss'),1)];
  case 'Shield Damage Absorption Disabled':return [flag(shield(id,'absorptionDisabled'))];
  case 'Complete Jammer Burnout':return [level(jammer(id),'burnout')];
  case 'Partial Jammer Burnout':return [level(jammer(id),'partial')];
  case 'Reactor Isolated':return [flag([...root,'baseReactors',id,'isolated'])];
  case 'Self-Repair Rate Halved':return [number([...root,'selfRepair',id,'halvings'],1)];
  default:
   if(/^Capacitor Recharge Reduced By (1|2|4)$/.test(label))return [number(['vorlonPower','capacitors',id,'penalty'],Number(label.split(' ').at(-1)))];
   if(/^Sensor Output Reduced By [1-4]$/.test(label))return [number(isStarbase(hull)?[...root,'baseSensorLoss',id]:hasMultipleSensors(hull)?[...root,'sensorArrayLoss',id]:e('sensorLoss'),Number(label.split(' ').at(-1))),number(e('qualifyingSensorCriticalLoss'),Number(label.split(' ').at(-1)))];
   if(/^Section Reactor Power Reduced By (2|4|8|10)$/.test(label))return [number([...root,'baseReactors',id,'powerLoss'],Number(label.split(' ').at(-1)))];
   if(/^Reactor Power Reduced By (2|4|8|10)$/.test(label))return [number(e('reactorLoss'),Number(label.split(' ').at(-1)))];
   if(/^Gun \d+ Destroyed$/.test(label))return [{type:'gun',path:weapon(id,'destroyedGuns'),value:Number(label.split(' ')[1])}];
   // Transient next-turn effects, officers, irreversible destruction and
   // containment events are not independently repairable after they expire.
   return [];
 }
}
const pathKey=path=>JSON.stringify(path);
export function recordRepairableCritical(before,after,hull,sys,turn,result){
 if(!before.campaignReadiness&&!hull?.scs?.systems.some(s=>s.kind==='self-repair'))return after;
 const c=after.condition;
 // The severe power result applies three separate persistent C&C criticals;
 // the engine previously omitted the fire-control effect from the log.
 const labels=[...result.effects];
 const criticalEventId='event-'+((c.repairCriticals?.length??0)+1);
 if(sys.kind==='command'&&labels.includes('Systems Disabled Next Turn')&&!labels.includes('Fire Control Reduced By 1'))labels.push('Fire Control Reduced By 1 (Severe Power Loss)');
 for(const label of labels){
  const diffuserIndex=sys.kind==='energy-diffuser'?c.damage.shadowDiffusers?.devices.findIndex(d=>d.systemId===sys.id):-1;
  const diffuserPath=['condition','damage','shadowDiffusers','devices',diffuserIndex];
  const ops=label==='Diffuser Ratings Reduced'&&diffuserIndex>=0?[...(result.diffuser.rateLoss?[number([...diffuserPath,'ratePenalty'],result.diffuser.rateLoss)]:[]),...(result.diffuser.capacityLoss?[number([...diffuserPath,'capacityPenalty'],result.diffuser.capacityLoss)]:[])]:operations(sys,label,hull);if(!ops.length)continue;
  c.repairCriticals??=[];c.repairCriticalBases??={};
  for(const op of ops.filter(x=>x.type==='flag'||x.type==='level')){
   const k=pathKey(op.path);
   if(!Object.hasOwn(c.repairCriticalBases,k))c.repairCriticalBases[k]=get(before,op.path)??(op.type==='flag'?false:'none');
  }
  const id='critical-'+(c.repairCriticals.length+1);
  c.repairCriticals.push({id,systemId:sys.id,turn,label,...(before.campaignReadiness?{campaignCriticalEventId:criticalEventId}:{}),...(hull.powerModel==='capacitor'&&sys.kind==='weapon'&&Number.isInteger(result.total)?{criticalTotal:result.total,criticalEventId}:{}),cost:sys.kind==='command'?4:1,paid:0,operations:ops});
 }
 return after;
}
// Compendium pp238,242; Kitchen Sink §§7.4.16,10.18.2.1. The
// canonical diffuser state stores current ratings, not legacy penalties.
// One table result is one repairable critical; destroyed segments are permanent.
// Store actual lost rating (including clamping), never restore stored energy or pain.
export function recordSpecialistDiffuserCritical(before,after,hull,sys,turn){
 if(!before.campaignReadiness&&!hull?.scs?.systems.some(s=>s.kind==='self-repair'))return after;
 const old=before.condition.damage.specialist.diffusers,next=after.condition.damage.specialist.diffusers;
 const prev=old.systems.find(d=>d.id===sys.id),now=next.systems.find(d=>d.id===sys.id);
 const operations=[];
 if(prev.dischargeRate>now.dischargeRate)operations.push({type:'diffuser-rating',systemId:sys.id,amount:prev.dischargeRate-now.dischargeRate});
 for(const seg of next.segments.filter(t=>t.systemId===sys.id&&!t.destroyed)){
  const prior=old.segments.find(t=>t.id===seg.id);
  if(prior&&!prior.destroyed&&prior.capacity>seg.capacity)operations.push({type:'diffuser-rating',systemId:sys.id,segmentId:seg.id,amount:prior.capacity-seg.capacity});
 }
 if(operations.length){
  const c=after.condition;c.repairCriticals??=[];
  c.repairCriticals.push({id:'critical-'+(c.repairCriticals.length+1),systemId:sys.id,turn,label:'Diffuser Ratings Reduced',cost:1,paid:0,operations});
 }
 return after;
}
// On completion reverse only this constituent's contribution. Rebuild
// non-additive states from surviving constituents and their original baseline.
export function restoreCompletedCriticals(before,after){
 const old=new Set((before.condition.repairCriticals??[]).filter(x=>x.completedTurn!==undefined).map(x=>x.id));
 const all=after.condition.repairCriticals??[];
 for(const hit of all.filter(x=>x.completedTurn!==undefined&&!old.has(x.id))){
  for(const op of hit.operations){
   if(op.type==='diffuser-rating'){
    const d=after.condition.damage.specialist.diffusers;
    if(op.segmentId!==undefined){const segment=d.segments.find(t=>t.id===op.segmentId&&t.systemId===op.systemId);if(segment&&!segment.destroyed)segment.capacity+=op.amount;}
    else {const system=d.systems.find(t=>t.id===op.systemId);if(system)system.dischargeRate+=op.amount;}
   }
   else if(op.type==='number')set(after,op.path,Math.max(0,(get(after,op.path)??0)-op.amount));
   else if(op.type==='gun')set(after,op.path,(get(after,op.path)??[]).filter(x=>x!==op.value));
   else{
    const key=pathKey(op.path),baseline=after.condition.repairCriticalBases?.[key];
    const outstanding=all.filter(x=>x.completedTurn===undefined).flatMap(x=>x.operations).filter(x=>pathKey(x.path)===key);
    if(op.type==='flag')set(after,op.path,Boolean(baseline||outstanding.some(x=>x.value===true)));
    if(op.type==='level'){const levels=[baseline,...outstanding.map(x=>x.value)];set(after,op.path,levels.includes('burnout')?'burnout':levels.includes('partial')?'partial':'none');}
   }
  }
 }
 return after;
}
