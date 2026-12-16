// Strategic transfers use a saved carrier complement, never a new purchase.
// A full flight may be loaded/unloaded at a friendly unopposed facility.
// This is a campaign logistics convention: no conversion of tactical turns to
// pulses, no repair or ammunition replenishment during transfer.
import {check,id,copy,validateCampaign} from './campaign-state.mjs';
import {validateCarryover} from './campaign-condition.mjs';
import {validateIndependentCondition,independentFighterSupported,newCampaignFighter} from './campaign-fighters.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {campaignCarrierRoom} from './campaign-craft-aftermath.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';
const same=(a,b)=>a?.kind==='system'&&b?.kind==='system'&&a.systemId===b.systemId&&a.hexId===b.hexId;
const fleet=(s,u)=>s.taskForces.find(f=>f.id===u?.taskForceId);
const available=(s,a,u)=>u?.ownerId===a&&!fleet(s,u)?.retreat&&fleet(s,u)?.location.kind==='system'&&!s.queues.some(q=>q.unitId===u.id&&q.status==='repairing');
function carrierFacility(s,a,u){
 check(available(s,a,u)&&u.kind==='ship','Carrier unavailable');
 const f=fleet(s,u),l=f.location;
 check(s.definition.facilities.some(x=>x.slot===(a===s.ownerId?'alpha':'beta')&&x.systemId===l.systemId&&x.hexId===l.hexId&&(x.supply||x.repairCapacity||x.productionCapacity)),'Transfer requires friendly facility');
 check(!s.taskForces.some(x=>x.ownerId!==a&&same(x.location,l)),'Contested transfer location');
 return f;
}
export function prepareCarrierComplement(s,c,a,rules){
 check(s.definition.independentFighters===true&&Object.keys(c).every(k=>['type','carrierId'].includes(k)),'Invalid carrier preparation');
 const u=s.units.find(x=>x.id===c.carrierId);carrierFacility(s,a,u);
 check(u.condition.initial===true&&typeof rules.prepareCarrier==='function','Carrier already prepared or adapter unavailable');
 // No mutation until the trusted initialiser and portable condition validate.
 const draft=copy(s),du=draft.units.find(x=>x.id===u.id),p=validateCarryover(rules.prepareCarrier(draft,du),du);
 u.condition=p;s.rngState=draft.rngState;s.rolls=draft.rolls;
 s.journal.push({type:'campaign-logistics',audience:[a],message:'Carrier complement prepared: '+u.id});
 validateCampaign(s);
}
function carrierContext(s,a,u){
 const f=carrierFacility(s,a,u);
 check(u.condition.version===1,'Prepare the carrier complement first');
 const p=validateCarryover(u.condition,u);
 const ship={id:u.id,owner_id:a,q:0,r:0,facing:0,speed:0,private_state:{trial:{...copy(u.purchase),...copy(p.inventory),libraryId:u.catalogId,condition:copy(p.condition),advancedSystems:copy(p.advanced)}}};
 const b={turn:p.sourceTurn+2,ships:[ship],fighterFlights:p.fighterFlights.map(f=>({...copy(f),carrierId:u.id})),shuttles:p.shuttles.map(f=>({...copy(f),carrierId:u.id}))};
 return {p,f,ship,b};
}
export function transferCampaignFighters(s,c,a,rules,room=campaignCarrierRoom){
 check(s.definition.independentFighters===true,'Independent fighter transfers unavailable');
 const carrier=s.units.find(u=>u.id===c.carrierId),ctx=carrierContext(s,a,carrier);
 const {p,f,ship,b}=ctx;
 if(c.type==='embark-fighters'){
  check(Object.keys(c).every(k=>['type','carrierId','unitId'].includes(k)),'Invalid embarkation command');
  const u=s.units.find(u=>u.id===c.unitId);
  check(available(s,a,u)&&u.kind==='fighter'&&same(fleet(s,u).location,f.location),'Flight must share the carrier hex');
  const flight=validateIndependentCondition(u),groups=new Map();
  for(const fighter of flight.fighters){
   const space=room(b,ship,flight);check(space,'Insufficient compatible operational hangar capacity');
   const key=space.bayId??'',group=groups.get(key);
   if(group)group.fighters.push(copy(fighter));
   else{const n={...copy(flight),id:'transport-'+u.id+'-'+groups.size,carrierId:carrier.id,owner_id:a,kind:'fighter-flight',status:'aboard',q:0,r:0,facing:0,speed:0,fighters:[copy(fighter)],campaignTransport:true,...(space.bayId?{hangarBayId:space.bayId}:{})};groups.set(key,n);b.fighterFlights.push(n);}
  }
  p.fighterFlights.push(...groups.values());
  s.units=s.units.filter(x=>x.id!==u.id);s.taskForces=s.taskForces.filter(x=>s.units.some(v=>v.taskForceId===x.id));
 }else if(c.type==='disembark-fighters'){
  check(Object.keys(c).every(k=>['type','carrierId','flightId','transferId'].includes(k))&&id(c.transferId)&&c.transferId.length<=80,'Invalid disembarkation command');
  const flight=p.fighterFlights.find(x=>x.id===c.flightId);
  check(flight&&flight.owner_id===a&&flight.status==='aboard'&&independentFighterSupported(fighterFlightData(flight.flightType)),'Unsupported or missing flight');
  check(flight.fighters.length&&flight.fighters.every(x=>!x.repairing&&!x.droppedOut&&!x.destroyed&&!x.lost&&!x.recovery),'Repair or recover fighters before disembarking');
  const unitId='transfer-'+(a===s.ownerId?'alpha':'beta')+'-'+c.transferId,taskForceId=unitId+'-fleet';
  check(!s.units.some(x=>x.id===unitId)&&!s.taskForces.some(x=>x.id===taskForceId)&&s.units.filter(x=>x.ownerId===a&&x.kind==='fighter').length<17,'Flight limit or transfer ID already used');
  const u=newCampaignFighter(s,a,{kind:'fighter',catalogId:flight.flightType},unitId,taskForceId);
  u.condition={version:1,initial:false,flight:{flightType:flight.flightType,fighters:copy(flight.fighters)}};
  validateIndependentCondition(u);p.fighterFlights=p.fighterFlights.filter(x=>x.id!==flight.id);
  s.units.push(u);s.taskForces.push({id:taskForceId,ownerId:a,fighterOnly:true,location:copy(f.location),mission:'combat'});
 }else throw new RangeError('Unknown fighter transfer');
 refreshContacts(s,rules);
 s.journal.push({type:'campaign-logistics',audience:[a],message:c.type==='embark-fighters'?'Fighters embarked on '+carrier.id:'Fighters disembarked from '+carrier.id});
 validateCampaign(s);
}
