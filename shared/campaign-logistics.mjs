import {expireShadowCampaignLinks} from './campaign-shadow-bombs.mjs';
import {planFighterMaintenance,fighterMaintenanceFacility,fighterMaintenanceStillValid,completeFighterMaintenance,combineCampaignFighters} from './campaign-fighter-maintenance.mjs';
import {prepareCarrierComplement,recoverCampaignFieldFighter,recoverCampaignCaptiveFighter} from './campaign-carrier-transfer.mjs';
import {check,id,integer,record,copy,campaignRoll} from './campaign-state.mjs';
import {spendCampaignResources} from './campaign-economy.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';
const exact=(o,ks)=>check(record(o)&&Object.keys(o).every(k=>ks.includes(k)),'Invalid logistics field');
const same=(a,b)=>a?.kind==='system'&&b?.kind==='system'&&a.systemId===b.systemId&&a.hexId===b.hexId;
const slot=(s,a)=>a===s.ownerId?'alpha':'beta';
const event=(s,a,message)=>s.journal.push({type:'campaign-logistics',audience:[a],message});
const sorted=xs=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
const active=q=>q.kind==='repair'&&q.status==='repairing';
const primary=x=>x==='primary';
export const ENDURANCE={fighter:2,light_combat:8,medium_combat:25,heavy_combat:40,capital:60};
export function enduranceClass(c){return ({light:'light_combat',medium:'medium_combat',heavy:'heavy_combat','light-combat-vessel':'light_combat','medium-combat-vessel':'medium_combat','heavy-combat-vessel':'heavy_combat',lcv:'light_combat',mcv:'medium_combat',hcv:'heavy_combat',enormous:'capital',enormous_ship:'capital',light_combat_vessel:'light_combat',medium_combat_vessel:'medium_combat',heavy_combat_vessel:'heavy_combat'})[c]??c;}
export function enduranceEffects(kind,age){
 check(integer(age),'Invalid endurance age');const k=enduranceClass(kind),limit=ENDURANCE[k];
 if(limit===undefined)return {penalty:0,immobile:false,destroyed:false};
 const excess=Math.max(0,age-limit);
 return {penalty:k==='fighter'||k==='light_combat'?0:Math.floor(excess/(k==='medium_combat'?1:2)),immobile:k==='light_combat'&&age>=limit,destroyed:k==='fighter'&&age>=limit||k==='light_combat'&&age>=limit+2};
}
export function validateLogisticsDefinition(x){
 exact(x,['serviceHulls','constructionTimes','fighterMaintenance','shadowBombLinkPulses']);
 if(x.shadowBombLinkPulses!==undefined)check(integer(x.shadowBombLinkPulses,1)&&x.shadowBombLinkPulses<=1000,'Invalid scenario Shadow link endurance');
 if(x.fighterMaintenance!==undefined){const p=x.fighterMaintenance;exact(p,['boxesPerPulse','epPerBox']);check(integer(p.boxesPerPulse,1)&&p.boxesPerPulse<=100&&integer(p.epPerBox)&&p.epPerBox<=1000,'Invalid scenario fighter maintenance rates');}
 check(Array.isArray(x.serviceHulls)&&x.serviceHulls.length<=60&&new Set(x.serviceHulls.map(h=>h.catalogId)).size===x.serviceHulls.length,'Invalid service hulls');
 for(const h of x.serviceHulls){exact(h,['catalogId','repairCapacity','supply']);check(id(h.catalogId)&&integer(h.repairCapacity)&&h.repairCapacity<=100&&typeof h.supply==='boolean','Invalid service hull');}
 check(record(x.constructionTimes)&&Object.keys(x.constructionTimes).length<=40,'Invalid repair construction times');
 for(const [k,v] of Object.entries(x.constructionTimes))check(id(k)&&integer(v,1)&&v<=1000,'Invalid construction time');
 return copy(x);
}
export const exampleLogisticsDefinition=()=>({serviceHulls:[],constructionTimes:{heavy_combat:5,capital:10}});
export function initialiseLogistics(s){if(s.definition.logistics)s.logistics={agedPulse:0,settledPulse:0,stationary:[],losses:[]};}
function profile(rules,u){const p=rules.logisticsProfile(u);check(record(p)&&typeof p.shipClass==='string'&&integer(p.freeThrust)&&Array.isArray(p.systems),'Unreviewed logistics profile');return p;}
function fleet(s,u){return s.taskForces.find(f=>f.id===u.taskForceId);}
function hostile(s,a,l){return s.taskForces.some(f=>f.ownerId!==a&&same(f.location,l));}
function service(s,u,facilityId,serviceUnitId,rules){
 const f=fleet(s,u);if(!f||f.location.kind!=='system'||hostile(s,u.ownerId,f.location))return null;
 if(facilityId){const y=s.definition.facilities.find(y=>y.id===facilityId&&y.slot===slot(s,u.ownerId));return y&&same(f.location,{kind:'system',...y})?{key:'facility:'+y.id,capacity:y.repairCapacity,shipyard:y.productionCapacity>0}:null;}
 const provider=s.units.find(x=>x.id===serviceUnitId&&x.ownerId===u.ownerId&&x.id!==u.id);
 const spec=provider?.kind==='ship'&&s.definition.logistics.serviceHulls.find(x=>x.catalogId===provider.catalogId);
 return spec&&same(f.location,fleet(s,provider)?.location)&&rules.logisticsProfile(provider).serviceOperational!==false?{key:'unit:'+provider.id,capacity:spec.repairCapacity,shipyard:false}:null;
}
function supplies(s,u,rules){
 const f=fleet(s,u),l=f?.location;if(!l||l.kind!=='system'||hostile(s,u.ownerId,l))return false;
 if(s.definition.facilities.some(y=>y.slot===slot(s,u.ownerId)&&(y.supply||y.repairCapacity>0||y.productionCapacity>0)&&same(l,{kind:'system',...y})))return true;
 return s.units.some(v=>v.kind==='ship'&&v.ownerId===u.ownerId&&v.id!==u.id&&same(l,fleet(s,v)?.location)&&s.logistics.stationary.includes(v.taskForceId)&&s.definition.logistics.serviceHulls.some(x=>x.catalogId===v.catalogId&&x.supply)&&rules.logisticsProfile(v).serviceOperational!==false);
}
function sectionCost(p,u,section,targets){
 const k=enduranceClass(p.shipClass),pct=k==='light_combat'||k==='medium_combat'?(primary(section)?80:0):k==='heavy_combat'?(primary(section)?40:25):k==='capital'?(primary(section)?30:20):0;
 check(pct>0&&integer(u.combatPoints,1),'No Table 17 price for this hull section');
 const total=p.systems.filter(x=>x.section===section).reduce((n,x)=>n+x.boxes,0);
 check(total>0,'Invalid section size');
 return Math.ceil(u.combatPoints*pct*targets.reduce((n,x)=>n+x.marked,0)/(100*total));
}
function plan(s,u,c,rules){
 check(u.condition.version===1,'No saved damage to repair');const p=profile(rules,u),d=u.condition.condition;
 check(p.repairSupported!==false,'Specialist repair requires reviewed adapter');
 const tracks=d.damage.tracks,criticalRecords=d.repairCriticals??[];
 const targets=[];let criticalIds=[],duration=0,cost=0;
 if(c.mode==='self'){
  const sys=p.systems.find(x=>x.id===c.systemId);check(sys&&sys.kind!=='structure','Cannot self-repair structure');check(sys.repairAllowed!==false,'Specialist system cannot be repaired');
  const marked=tracks[sys.id]?.marked;check(integer(marked)&&marked<sys.boxes,'Cannot self-repair destroyed system');
  if(marked)targets.push({id:sys.id,marked});
  const hits=criticalRecords.filter(x=>x.systemId===sys.id&&x.completedTurn===undefined);
  criticalIds=hits.map(x=>x.id);
  duration=Math.ceil(marked/5)+new Set(hits.map(x=>x.campaignCriticalEventId??x.criticalEventId??x.id)).size;check(duration>0,'System has no repairable damage');
 }else{
  check(c.mode==='facility'&&id(c.section),'Invalid repair mode');
  const sys=p.systems.filter(x=>x.section===c.section),structure=sys.filter(x=>x.kind==='structure');
  check(structure.length===1,'Section repair requires one reviewed structure block');
  const block=structure[0];check(block.repairAllowed!==false,'Specialist structure cannot be repaired');const marked=tracks[block.id]?.marked;check(integer(marked),'Missing structure track');
  check(primary(c.section)||p.systems.filter(x=>x.section==='primary'&&x.kind==='structure').every(x=>tracks[x.id]?.marked===0),'Repair primary structure before external structure');
  const destroyed=marked>=block.boxes||d.damage.destroyedSections?.includes(c.section);
  const provider=service(s,u,c.facilityId,c.serviceUnitId,rules);check(provider&&provider.capacity>0,'Repair provider unavailable');
  if(marked)targets.push({id:block.id,marked});
  for(const x of sys.filter(x=>x.kind!=='structure'&&tracks[x.id]?.marked>=x.boxes)){check(x.repairAllowed!==false,'Section contains an irreparable specialist system');targets.push({id:x.id,marked:tracks[x.id].marked});}
  check(targets.length>0,'Section has no repairable damage');
  // A rebuilt system does not retain the critical faults of the destroyed hardware.
  const rebuilt=new Set(targets.filter(t=>sys.some(x=>x.id===t.id&&x.kind!=='structure'&&t.marked>=x.boxes)).map(t=>t.id));
  criticalIds=criticalRecords.filter(x=>rebuilt.has(x.systemId)&&x.completedTurn===undefined).map(x=>x.id);
  if(destroyed){
   check(provider.shipyard,'Destroyed section requires shipyard');const k=enduranceClass(p.shipClass),pct=k==='heavy_combat'?25:k==='capital'?15:0;
   const time=s.definition.economy?.construction.find(x=>x.class===p.shipClass)?.pulses??s.definition.logistics.constructionTimes[p.shipClass];
   check(pct&&integer(time,1),'Missing section replacement construction time');duration=Math.ceil(time*pct/100);
  }else duration=primary(c.section)?4:3;
  cost=sectionCost(p,u,c.section,targets);
  return {mode:c.mode,section:c.section,targets,criticalIds,duration,cost,providerKey:provider.key,...(c.facilityId?{facilityId:c.facilityId}:{serviceUnitId:c.serviceUnitId}),replaceSection:!!destroyed};
 }
 return {mode:c.mode,targets,criticalIds,duration,cost};
}
export function reduceLogistics(s,c,actor,rules){
 check(s.status==='active'&&s.logistics&&s.logistics.settledPulse===s.pulse&&s.setup?.consent?.some(x=>x.id===actor&&x.accepted),'Logistics unavailable');
 check(!s.movement?.locked.includes(actor)&&!s.orders.some(o=>o.ownerId===actor),'Complete logistics before submitting movement orders');
 if(c.type==='recover-captive-fighter'){recoverCampaignCaptiveFighter(s,c,actor,rules);return;}
 if(c.type==='recover-field-fighter'){recoverCampaignFieldFighter(s,c,actor,rules);return;}
 if(c.type==='prepare-carrier'){prepareCarrierComplement(s,c,actor,rules);return;}
 if(['embark-fighters','disembark-fighters'].includes(c.type)){check(typeof rules.transferFighters==='function','Fighter transfer adapter unavailable');rules.transferFighters(s,c,actor,rules);return;}
 if(c.type==='combine-fighters'){combineCampaignFighters(s,c,actor,rules);refreshContacts(s,rules);return;}
 if(c.type==='repair-fighters'){
  check(id(c.queueId)&&c.queueId.length<=80,'Invalid repair ID');const qid='repair-'+slot(s,actor)+'-'+c.queueId;
  check(!s.queues.some(q=>q.id===qid),'Repair ID already used');const p=planFighterMaintenance(s,c,actor),cp=c.cp??0;check(integer(cp)&&cp<=p.cost,'Invalid repair commerce contribution');spendCampaignResources(s,actor,p.cost-cp,cp);
  s.queues.push({id:qid,kind:'repair',ownerId:actor,unitId:c.unitId,...p,paidEP:p.cost-cp,paidCP:cp,progress:0,status:'repairing',startedPulse:s.pulse});event(s,actor,'Fighter overhaul scheduled: '+c.unitId);return;
 }
 if(c.type==='repair'){
  exact(c,['type','queueId','unitId','mode','systemId','section','facilityId','serviceUnitId','cp']);
  check(id(c.queueId)&&c.queueId.length<=80,'Invalid repair ID');const qid='repair-'+slot(s,actor)+'-'+c.queueId;
  const u=s.units.find(x=>x.id===c.unitId&&x.ownerId===actor);check(u?.kind==='ship'&&!fleet(s,u)?.retreat&&!s.queues.some(q=>q.id===qid||active(q)&&q.unitId===u.id),'Unit unavailable for repair');
  check(c.mode==='self'?c.facilityId===undefined&&c.serviceUnitId===undefined&&c.section===undefined:!!c.facilityId!==!!c.serviceUnitId,'Choose one repair provider');
  const p=plan(s,u,c,rules);
  if(p.providerKey){const provider=service(s,u,p.facilityId,p.serviceUnitId,rules);check(s.queues.filter(q=>active(q)&&q.providerKey===provider.key).length<provider.capacity,'Repair capacity reached');}
  const cp=c.cp??0;check(integer(cp)&&cp<=p.cost,'Invalid repair commerce contribution');spendCampaignResources(s,actor,p.cost-cp,cp);
  s.queues.push({id:qid,kind:'repair',ownerId:actor,unitId:u.id,...p,paidEP:p.cost-cp,paidCP:cp,progress:0,status:'repairing',startedPulse:s.pulse});
  event(s,actor,'Repair scheduled: '+u.id);return;
 }
 if(c.type==='cancel-repair'){exact(c,['type','queueId']);const q=s.queues.find(x=>x.id===c.queueId&&x.ownerId===actor&&active(x));check(q,'Repair not found');q.status='cancelled';event(s,actor,'Repair cancelled; paid costs retained');return;}
 if(c.type==='claim-derelict'){
  exact(c,['type','lossId','taskForceId']);
  const f=s.taskForces.find(x=>x.id===c.taskForceId&&x.ownerId===actor),x=s.logistics.losses.find(x=>x.id===c.lossId);
  check(f&&!f.retreat&&!f.towLossId&&x?.disposition==='derelict'&&x.recoveryStatus==='unclaimed'&&same(f.location,x.location)&&!hostile(s,actor,f.location),'Derelict unavailable');
  check(s.units.some(u=>u.taskForceId===f.id&&u.kind==='ship'&&rules.movementCapability(u).mobile),'Recovery requires mobile ship');
  x.custodianId=actor;x.recoveryStatus='towing';x.towFleetId=f.id;f.towLossId=x.id;
  event(s,actor,'Derelict secured for recovery: '+x.unitId);return;
 }
 if(c.type==='dock-derelict'){
  exact(c,['type','lossId','facilityId']);
  const x=s.logistics.losses.find(x=>x.id===c.lossId&&x.custodianId===actor&&x.recoveryStatus==='towing'),f=x&&s.taskForces.find(f=>f.id===x.towFleetId&&f.ownerId===actor);
  const y=s.definition.facilities.find(y=>y.id===c.facilityId&&y.slot===slot(s,actor)&&(y.repairCapacity>0||y.productionCapacity>0));
  check(x&&f&&y&&same(f.location,{kind:'system',...y})&&!hostile(s,actor,f.location),'Recovery base unavailable');
  check(s.logistics.losses.filter(x=>x.recoveryStatus==='recommissioning'&&x.facilityId===y.id).length<Math.max(1,y.repairCapacity),'Recovery base capacity reached');
  x.recoveryStatus='recommissioning';x.facilityId=y.id;x.progress=0;x.duration=campaignRoll(s,6)+campaignRoll(s,6);delete x.towFleetId;delete f.towLossId;
  event(s,actor,'Derelict recommissioning: '+x.duration+' pulses');return;
 }
 if(c.type==='release-derelict'){
  exact(c,['type','lossId']);const x=s.logistics.losses.find(x=>x.id===c.lossId&&x.custodianId===actor&&x.recoveryStatus==='ready');
  const y=x&&s.definition.facilities.find(y=>y.id===x.facilityId&&y.slot===slot(s,actor));
  check(x&&y&&!hostile(s,actor,{kind:'system',...y})&&!s.units.some(u=>u.id===x.unitId)&&s.units.filter(u=>u.ownerId===actor&&u.kind==='ship').length<17,'Recommissioned ship unavailable');
  const u=copy(x.unit),h=rules.lookup(u.catalogId);check(h?.selectable&&h.automaticCombatReady&&(h.dataRevision??null)===u.dataRevision,'Hull revision unavailable');
  u.ownerId=actor;u.taskForceId='recovered-'+x.pulse+'-'+u.id;check(id(u.taskForceId)&&!s.taskForces.some(f=>f.id===u.taskForceId),'Recovery fleet ID unavailable');
  u.enduranceAge=0;u.endurancePenalty=0;u.enduranceImmobile=false;delete u.enduranceLossPolicy;
  if(u.condition.version===1&&u.condition.inventory){delete u.condition.inventory.marineCapture;delete u.condition.inventory.capturedWeaponsLocked;if(actor!==x.ownerId)u.condition.inventory.originalOwnerId=x.ownerId;for(const k of ['fighterFlights','shuttles'])for(const craft of u.condition[k]??[])craft.owner_id=actor;}
  const candidate=copy(s);candidate.units.push(u);const f={id:u.taskForceId,ownerId:actor,mission:'combat',location:{kind:'system',systemId:y.systemId,hexId:y.hexId}};candidate.taskForces.push(f);
  rules.validate(candidate.units.filter(u=>u.ownerId===actor&&u.kind==='ship').map(u=>u.purchase),candidate,actor);
  s.units.push(u);s.taskForces.push(f);x.recoveryStatus='released';x.releasedPulse=s.pulse;
  refreshContacts(s,rules);event(s,actor,'Derelict recommissioned: '+u.id);return;
 }
 if(c.type==='derelict-policy'){
  exact(c,['type','unitId','choice']);const u=s.units.find(x=>x.id===c.unitId&&x.ownerId===actor);
  check(u?.kind==='ship'&&['abandon','self-destruct'].includes(c.choice)&&s.definition.endurance,'Invalid endurance loss policy');u.enduranceLossPolicy=c.choice;return;
 }
 throw new RangeError('Unknown logistics command');
}
// After movement, before encounter creation. A full supply pulse means both
// start and finish in the same hex, with no movement order or actual travel.
export function ageLogisticsPulse(s,rules,prior,orders){
 if(!s.logistics||s.logistics.agedPulse===s.pulse)return;
 check(s.logistics.agedPulse===s.pulse-1,'Endurance pulse sequence mismatch');
 s.logistics.stationary=s.taskForces.filter(f=>{
  const o=orders.get(f.id),old=prior.find(x=>x.id===f.id);
  return same(old?.location,f.location)&&!o?.jump&&!o?.path?.length;
 }).map(f=>f.id);
 const removed=new Set();
 for(const u of sorted(s.units)){
  const loss=expireShadowCampaignLinks(u,s.pulse,s.definition.logistics.shadowBombLinkPulses);
  if(loss.lost)event(s,u.ownerId,'Integrated fighters lost after link endurance: '+loss.lost+' ('+u.id+')');
  if(loss.destroyed){const f=fleet(s,u);removed.add(u.id);s.logistics.losses.push({id:'loss-'+s.pulse+'-'+s.logistics.losses.length,unitId:u.id,ownerId:u.ownerId,pulse:s.pulse,location:copy(f.location),disposition:'destroyed',catalogId:u.catalogId});}
 }
 const ages=[];
 if(s.definition.endurance)for(const u of sorted(s.units).filter(x=>!removed.has(x.id))){
  const p=u.kind==='fighter'?{shipClass:'fighter',freeThrust:0}:profile(rules,u),f=fleet(s,u),k=u.kind==='fighter'?'fighter':enduranceClass(p.shipClass);
  if(!ENDURANCE[k])continue;
  const age=s.logistics.stationary.includes(f.id)&&supplies(s,u,rules)?0:(u.enduranceAge??0)+1;
  const e=enduranceEffects(k,age);ages.push({u,p,f,age,e});
 }
 for(const {u,p,f,age,e} of ages){u.enduranceAge=age;u.endurancePenalty=e.penalty;u.enduranceImmobile=e.immobile;
  if(e.destroyed||e.penalty>0&&p.freeThrust>0&&p.freeThrust<=e.penalty){
   const destroyed=e.destroyed||u.enduranceLossPolicy==='self-destruct';
   s.logistics.losses.push({id:'loss-'+s.pulse+'-'+s.logistics.losses.length,unitId:u.id,ownerId:u.ownerId,pulse:s.pulse,location:copy(f.location),disposition:destroyed?'destroyed':'derelict',...(destroyed?{catalogId:u.catalogId}:{unit:copy(u),recoveryStatus:'unclaimed'})});
   removed.add(u.id);event(s,u.ownerId,'Endurance loss: '+u.id+' ('+(destroyed?'destroyed':'derelict')+')');
  }
 }
 const towPositions=new Map(s.taskForces.map(f=>[f.id,copy(f.location)]));
 s.units=s.units.filter(u=>!removed.has(u.id));
 s.taskForces=s.taskForces.filter(f=>s.units.some(u=>u.taskForceId===f.id));
 for(const q of s.queues.filter(active))if(removed.has(q.unitId)||removed.has(q.serviceUnitId))q.status='cancelled';
 for(const x of s.logistics.losses.filter(x=>x.recoveryStatus==='towing')){
  const f=s.taskForces.find(f=>f.id===x.towFleetId&&f.ownerId===x.custodianId);
  const position=towPositions.get(x.towFleetId);if(position?.kind==='system')x.location=position;
  if(!f||hostile(s,x.custodianId,x.location)){if(f)delete f.towLossId;x.recoveryStatus='unclaimed';delete x.towFleetId;delete x.custodianId;}
 }
 s.logistics.agedPulse=s.pulse;
}
export function settleLogisticsPulse(s,rules){
 if(!s.logistics||s.status!=='active'||s.logistics.settledPulse===s.pulse)return;
 check(s.logistics.agedPulse===s.pulse&&s.logistics.settledPulse===s.pulse-1,'Logistics pulse sequence mismatch');
 const combatFleets=new Set((s.movement?.encounters??[]).filter(e=>e.status==='resolved').flatMap(e=>e.taskForceIds));
 for(const q of sorted(s.queues.filter(active))){
  const u=s.units.find(x=>x.id===q.unitId&&x.ownerId===q.ownerId),f=u&&fleet(s,u);
  if(!u||!f||u.condition.version!==1){q.status='cancelled';continue;}
  if(q.mode==='fighter'){
   if(!fighterMaintenanceStillValid(u,q)){q.status='cancelled';event(s,q.ownerId,'Fighter overhaul cancelled after condition changed');continue;}
   if(combatFleets.has(f.id)||f.retreat||!s.logistics.stationary.includes(f.id)||!fighterMaintenanceFacility(s,q.ownerId,u,q.facilityId))continue;
   q.progress++;if(q.progress===q.duration){completeFighterMaintenance(u,q);q.status='completed';q.completedPulse=s.pulse;event(s,q.ownerId,'Fighter overhaul complete: '+u.id);}continue;
  }
  const d=u.condition.condition,records=d.repairCriticals??[];
  if(q.targets.some(t=>d.damage.tracks[t.id]?.marked!==t.marked)||q.criticalIds.some(id=>!records.some(x=>x.id===id&&x.completedTurn===undefined))){q.status='cancelled';event(s,q.ownerId,'Repair cancelled after condition changed');continue;}
  if(combatFleets.has(f.id)||f.retreat)continue;
  if(q.mode==='facility'){
   const provider=service(s,u,q.facilityId,q.serviceUnitId,rules),v=q.serviceUnitId&&s.units.find(x=>x.id===q.serviceUnitId);
   if(!provider||!s.logistics.stationary.includes(f.id)||v&&(!s.logistics.stationary.includes(v.taskForceId)||combatFleets.has(v.taskForceId)))continue;
  }
  q.progress++;
  if(q.progress===q.duration){
   for(const t of q.targets)d.damage.tracks[t.id].marked=0;
   if(q.replaceSection)d.damage.destroyedSections=(d.damage.destroyedSections??[]).filter(x=>x!==q.section);
   if(q.criticalIds.length)rules.repairCriticals(u,q.criticalIds);
   rules.reconcileRepair?.(u,q);
   q.status='completed';q.completedPulse=s.pulse;event(s,q.ownerId,'Repair complete: '+u.id);
  }
 }
 for(const x of s.logistics.losses.filter(x=>x.recoveryStatus==='recommissioning')){
  const y=s.definition.facilities.find(y=>y.id===x.facilityId&&y.slot===slot(s,x.custodianId));
  if(!y||hostile(s,x.custodianId,{kind:'system',...y}))continue;
  x.progress++;if(x.progress===x.duration){x.recoveryStatus='ready';event(s,x.custodianId,'Recommissioning complete: '+x.unitId);}
 }
 s.logistics.settledPulse=s.pulse;refreshContacts(s,rules);
}
