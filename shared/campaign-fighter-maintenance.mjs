// Tactical Campaign notes specify economic terms. Kitchen Sink §§6.11,
// 10.1.5.3 and 13.5 distinguish temporary tactical repair from permanent
// service. Strategic work rate and cost must be explicitly scenario-defined.
import {check,integer,copy,canonical,id} from './campaign-state.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {validateIndependentCondition} from './campaign-fighters.mjs';
const same=(a,b)=>a?.kind==='system'&&a.systemId===b?.systemId&&a.hexId===b?.hexId;
const fleet=(s,u)=>s.taskForces.find(f=>f.id===u?.taskForceId);
const policy=s=>s.definition.logistics?.fighterMaintenance;
const active=q=>q.kind==='repair'&&q.status==='repairing';
const exact=(o,ks)=>check(Object.keys(o).every(k=>ks.includes(k)),'Invalid fighter maintenance field');
export function fighterMaintenanceFacility(s,a,u,facilityId){
 const f=fleet(s,u);
 if(!u||u.ownerId!==a||!f||f.retreat||f.location.kind!=='system'||s.taskForces.some(x=>x.ownerId!==a&&same(x.location,f.location)))return null;
 return s.definition.facilities.find(y=>y.id===facilityId&&y.slot===(a===s.ownerId?'alpha':'beta')&&y.repairCapacity>0&&same(f.location,y))??null;
}
function savedFlight(u,flightId){
 check(u.condition.version===1,'Prepare or recover the flight before maintenance');
 if(u.kind==='fighter'){
  check(flightId===undefined,'Independent flight has no carrier flight ID');
  return validateIndependentCondition(u);
 }
 check(u.kind==='ship'&&id(flightId),'Select a carried flight');
 const f=u.condition.fighterFlights.find(x=>x.id===flightId);
 check(f&&f.owner_id===u.ownerId&&f.status==='aboard'&&!f.capturedBy&&!f.tractorHeld&&!f.podAttachment,'Carried flight unavailable');
 return f;
}
// Carried conventional flights may retain specialist equipment. Overhaul only
// repairs the airframe, never ammunition, crew, or special equipment.
export function campaignFighterMaintenanceSupported(d){return !!(d&&d.selectable!==false&&d.fighterCount===6&&integer(d.structureBoxes,1)&&!d.specialRules?.individualCombat&&!['Shadow','Shadows','Vorlon','Vorlon Empire'].includes(d.faction));}
function repairWork(f){
 const d=fighterFlightData(f.flightType);
 check(campaignFighterMaintenanceSupported(d),'Specialist fighter maintenance not reviewed');
 check(f.fighters.length>0&&f.fighters.length<=d.fighterCount&&new Set(f.fighters.map(x=>x.slot)).size===f.fighters.length,'Invalid fighter complement');
 const targets=[];
 for(const x of f.fighters){
  check(integer(x.slot,1)&&x.slot<=d.fighterCount&&integer(x.damage)&&x.damage<d.structureBoxes&&integer(x.repairedBoxes??0)&&!x.destroyed&&!x.lost&&!x.recovery&&!x.shadowBombLink&&x.pilot!=='killed','Unrecoverable fighter or pilot replacement required');
  // Temporary repairs are permanent overhaul work, not additional damage.
  const marked=Math.max(x.damage+(x.repairedBoxes??0),x.repairing||x.droppedOut||x.derelictRecovered?1:0);
  if(marked)targets.push({id:'fighter-'+x.slot,marked});
 }
 return targets;
}
export function planFighterMaintenance(s,c,a){
 exact(c,['type','queueId','unitId','flightId','facilityId','cp']);
 const p=policy(s);check(p,'Fighter maintenance not configured');
 const u=s.units.find(x=>x.id===c.unitId&&x.ownerId===a);
 check(u?.kind!=='fighter'||s.definition.independentFighters===true,'Independent fighter maintenance not configured');
 const y=fighterMaintenanceFacility(s,a,u,c.facilityId);
 check(y&&u&&!s.queues.some(q=>active(q)&&q.unitId===u.id),'Fighter maintenance unavailable');
 const key='facility:'+y.id;check(s.queues.filter(q=>active(q)&&q.providerKey===key).length<y.repairCapacity,'Repair capacity reached');
 const f=savedFlight(u,c.flightId),targets=repairWork(f);
 const work=targets.reduce((n,t)=>n+t.marked,0);check(work>0,'No fighter overhaul required');
 const cost=work*p.epPerBox;check(integer(cost),'Invalid fighter repair cost');
 return {mode:'fighter',facilityId:y.id,providerKey:key,...(c.flightId?{flightId:c.flightId}:{}),fighterFingerprint:canonical(f.fighters),targets,criticalIds:[],duration:Math.ceil(work/p.boxesPerPulse),cost};
}
export function fighterMaintenanceStillValid(u,q){
 try{const f=savedFlight(u,q.flightId);return canonical(f.fighters)===q.fighterFingerprint&&canonical(repairWork(f))===canonical(q.targets);}catch{return false}
}
export function completeFighterMaintenance(u,q){
 check(fighterMaintenanceStillValid(u,q),'Fighter condition changed');
 const f=savedFlight(u,q.flightId);
 for(const x of f.fighters){
  x.damage=0;x.droppedOut=false;x.repairing=false;
  for(const k of ['repairedBoxes','repairLandedTurn','lastRepairTurn','repairTurns','repairHalfSteps','derelictRecovered','shockDropoutTurn','lastDropoutTurn'])delete x[k];
 }
 if(u.kind==='fighter'){u.condition.flight=f;validateIndependentCondition(u);}
}
export function combineCampaignFighters(s,c,a,rules){
 exact(c,['type','unitId','donorId','facilityId']);
 check(policy(s)&&s.definition.independentFighters===true,'Fighter maintenance not configured');
 const u=s.units.find(x=>x.id===c.unitId&&x.ownerId===a),v=s.units.find(x=>x.id===c.donorId&&x.ownerId===a);
 check(u&&v&&u!==v&&u.kind==='fighter'&&v.kind==='fighter'&&u.catalogId===v.catalogId&&fighterMaintenanceFacility(s,a,u,c.facilityId)&&fighterMaintenanceFacility(s,a,v,c.facilityId)&&!s.queues.some(q=>active(q)&&[u.id,v.id].includes(q.unitId)),'Fighter recombination unavailable');
 const f=validateIndependentCondition(u),g=validateIndependentCondition(v),capacity=fighterFlightData(u.catalogId).fighterCount;
 const n=Math.min(capacity-f.fighters.length,g.fighters.length);check(n>0,'Receiving flight is full');
 const used=new Set(f.fighters.map(x=>x.slot)),ordered=[...g.fighters].sort((x,y)=>x.slot-y.slot),moved=ordered.slice(0,n);
 for(const x of moved){let slot=1;while(used.has(slot))slot++;used.add(slot);f.fighters.push({...copy(x),slot});}
 f.fighters.sort((x,y)=>x.slot-y.slot);g.fighters=ordered.slice(n);
 const age=Math.max(u.enduranceAge??0,v.enduranceAge??0);
 u.condition={version:1,initial:false,flight:f};u.enduranceAge=age;validateIndependentCondition(u);
 if(g.fighters.length){v.condition={version:1,initial:false,flight:g};validateIndependentCondition(v);}
 else{s.units=s.units.filter(x=>x.id!==v.id);s.taskForces=s.taskForces.filter(x=>s.units.some(y=>y.taskForceId===x.id));}
 s.journal.push({type:'campaign-logistics',audience:[a],message:'Recombined '+n+' existing fighters into '+u.id});
 // No additional airframe, budget refund, ammunition or endurance reset.
}
