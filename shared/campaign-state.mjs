import {validateCampaignStructuralSeed} from './campaign-structural-seed.mjs';
// Stage 1: private campaign snapshot contract. No tactical rule execution.
const SCHEMA_VERSION=1;
function check(ok,message){if(!ok)throw new RangeError(message)}

function id(value){return typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(value)}

function integer(value,min=0){return Number.isSafeInteger(value)&&value>=min}

function record(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype}

function copy(value){return JSON.parse(JSON.stringify(value))}

function jsonSafe(value,depth=0){
 if(depth>40)throw new RangeError("Campaign JSON too deep");
 if(value===null||typeof value==="string"||typeof value==="boolean"||(typeof value==="number"&&Number.isFinite(value)))return;
 if(Array.isArray(value)){for(const v of value)jsonSafe(v,depth+1);return}
 check(record(value),"Expected JSON data");
 for(const [k,v] of Object.entries(value)){check(!["__proto__","prototype","constructor"].includes(k),"Unsafe JSON key");jsonSafe(v,depth+1)}
}

function indexed(list,label){check(Array.isArray(list),label+" must be an array");const map=new Map();for(const item of list){check(record(item)&&id(item.id)&&!map.has(item.id),"Invalid or duplicate "+label+" ID");map.set(item.id,item)}return map}

function validateCampaign(s){
 jsonSafe(s);check(record(s)&&s.schemaVersion===SCHEMA_VERSION&&id(s.id)&&integer(s.revision)&&integer(s.pulse),"Invalid campaign header");
 check(typeof s.name==="string"&&s.name.trim().length>0&&s.name.length<=120,"Invalid campaign name");
 check(["setup","active","awaiting-battle","completed"].includes(s.status),"Invalid campaign status");
 check(integer(s.seed,1)&&s.seed<=0xffffffff&&integer(s.rngState,1)&&s.rngState<=0xffffffff,"Invalid campaign RNG");
 check(record(s.definition)&&["open","secret"].includes(s.definition.visibility)&&integer(s.definition.year,1),"Invalid campaign definition");
 const players=indexed(s.participants,"participant");check(players.size>0&&players.has(s.ownerId),"Invalid campaign owner");
 for(const p of players.values()){check(["owner","player"].includes(p.role)&&(p.id===s.ownerId)===(p.role==="owner"),"Invalid participant role")}
 if(s.setup!==undefined){check(record(s.setup)&&typeof s.setup.creationFingerprint==="string"&&/^[a-f0-9]{64}$/.test(s.setup.creationFingerprint),"Invalid setup fingerprint");const consent=indexed(s.setup.consent,"consent");check(consent.size===players.size&&[...consent.values()].every(c=>players.has(c.id)&&typeof c.accepted==="boolean"&&typeof c.ready==="boolean"&&(!c.ready||c.accepted))&&consent.get(s.ownerId)?.accepted,"Invalid setup consent");}
 const systems=indexed(s.systems,"system"), routes=indexed(s.routes,"route"), fleets=indexed(s.taskForces,"task force"), units=indexed(s.units,"unit");
 for(const system of systems.values()){check(typeof system.name==="string"&&system.name.trim().length>0,"Invalid system name");const hexes=indexed(system.hexes,"hex");const coords=new Set();for(const h of hexes.values()){check(Number.isSafeInteger(h.q)&&Number.isSafeInteger(h.r),"Invalid hex coordinates");const key=h.q+","+h.r;check(!coords.has(key),"Duplicate hex coordinates");coords.add(key)}}
 for(const route of routes.values()){check(systems.has(route.from)&&systems.has(route.to)&&route.from!==route.to&&integer(route.pulses,1),"Invalid jump route")}
 for(const fleet of fleets.values()){check(players.has(fleet.ownerId)&&record(fleet.location),"Invalid task force ownership/location");const l=fleet.location;
 if(l.kind==="system"){const system=systems.get(l.systemId);check(system&&system.hexes.some(h=>h.id===l.hexId),"Unknown task force hex")}else if(l.kind==="transit"){const route=routes.get(l.routeId);check(route&&[route.from,route.to].includes(l.destinationId)&&integer(l.remaining,1)&&l.remaining<=route.pulses,"Invalid transit")}else check(false,"Invalid location kind");
 if(fleet.fighterOnly||fleet.stationaryOnly){check(l.kind==='system'&&!(fleet.fighterOnly&&fleet.stationaryOnly),'Invalid local-only fleet');}
 if(fleet.retreat!==undefined){const r=fleet.retreat;check(record(r)&&id(r.encounterId)&&r.duePulse===s.pulse+1&&l.kind==='system'&&r.from?.kind==='system'&&r.from.systemId===l.systemId&&r.from.hexId===l.hexId,"Invalid retreat obligation");}}
 for(const u of units.values()){if(u.structuralSeed!==undefined)validateCampaignStructuralSeed(u);const fleet=fleets.get(u.taskForceId);check(players.has(u.ownerId)&&fleet&&fleet.ownerId===u.ownerId&&id(u.catalogId)&&["ship","fighter"].includes(u.kind)&&record(u.condition),"Invalid unit ownership/identity/condition");if(s.definition.independentFighters===true){check(u.kind==="fighter"?fleet.fighterOnly===true&&u.purchase?.kind==="fighter"&&u.purchase.catalogId===u.catalogId&&(u.condition.initial===true||u.condition.version===1&&record(u.condition.flight)&&u.condition.flight.flightType===u.catalogId):!fleet.fighterOnly,"Invalid independent flight unit");}}
 for(const label of ["orders","contacts","queues"]){const items=indexed(s[label],label);for(const item of items.values())check(players.has(item.ownerId),"Invalid "+label+" ownership")}
 if(s.definition.economy){
  const e=s.economy;check(record(e)&&integer(e.settledPulse)&&e.settledPulse<=s.pulse&&s.pulse-e.settledPulse<=1&&(s.status!=="active"||e.settledPulse===s.pulse),"Invalid economy pulse ledger");
  const side=a=>a===s.ownerId?"alpha":"beta";
  for(const q of s.queues.filter(q=>q.kind==="construction")){
   const profile=s.definition.economy.construction.find(x=>x.class===q.shipClass),f=s.definition.facilities.find(x=>x.id===q.facilityId);
   check((q.unitKind===undefined||q.unitKind==="fighter"&&q.shipClass==="fighter"&&q.purchase?.kind==="fighter"&&s.definition.independentFighters===true)&&profile&&f?.slot===side(q.ownerId)&&f.productionCapacity>0&&id(q.catalogId)&&record(q.purchase)&&q.purchase.catalogId===q.catalogId&&integer(q.combatPoints,1)&&q.duration===profile.pulses&&q.cost===Math.ceil(q.combatPoints*profile.costPercent/100)&&integer(q.epCost)&&integer(q.cpCost)&&q.epCost+q.cpCost===q.cost&&integer(q.progress)&&q.progress<=q.duration&&integer(q.startedPulse)&&q.startedPulse<=s.pulse&&integer(q.paidEP)&&integer(q.paidCP)&&["building","ready","deployed","cancelled"].includes(q.status),"Invalid construction queue");
   const upfront=s.definition.payment==="upfront";
   check(q.paidEP===(upfront?q.epCost:Math.floor(q.epCost*q.progress/q.duration))&&q.paidCP===(upfront?q.cpCost:Math.floor(q.cpCost*q.progress/q.duration)),"Invalid construction payments");
   if(["ready","deployed"].includes(q.status))check(q.progress===q.duration&&integer(q.completedPulse,1)&&q.completedPulse<=s.pulse,"Invalid completed construction");
   else check(q.progress<q.duration,"Invalid unfinished construction");
   if(q.status==="deployed")check(q.unitId===q.id+(q.unitKind==="fighter"?"-fighter":"-ship")&&integer(q.deployedPulse)&&q.deployedPulse>=q.completedPulse&&q.deployedPulse<=s.pulse,"Invalid reinforcement receipt");
  }
  for(const f of fleets.values())if(f.convoy){
   const r=s.definition.economy.convoys.find(x=>x.id===f.convoy.routeId&&x.slot===side(f.ownerId));
   check(r&&integer(f.convoy.index)&&f.convoy.index<r.stops.length&&f.convoy.completed===(f.convoy.index===r.stops.length-1),"Invalid convoy progress");
  }
 }else check(!s.economy&&!s.queues.some(q=>q.kind==="construction")&&[...fleets.values()].every(f=>!f.convoy),"Economy not configured");
 if(s.definition.logistics){
  const l=s.logistics;
  check(record(l)&&integer(l.agedPulse)&&l.agedPulse===s.pulse&&integer(l.settledPulse)&&l.settledPulse<=l.agedPulse&&l.agedPulse-l.settledPulse<=1&&(s.status!=="active"||l.settledPulse===s.pulse)&&Array.isArray(l.stationary)&&new Set(l.stationary).size===l.stationary.length&&l.stationary.every(id),"Invalid logistics pulse ledger");
  for(const u of units.values())if(u.enduranceAge!==undefined)check(integer(u.enduranceAge)&&integer(u.endurancePenalty)&&typeof u.enduranceImmobile==="boolean","Invalid endurance counters");
  for(const u of units.values())if(u.enduranceLossPolicy!==undefined)check(["abandon","self-destruct"].includes(u.enduranceLossPolicy),"Invalid endurance policy");
  const losses=indexed(l.losses,"endurance loss");
  for(const x of losses.values()){
   check(x.cause===undefined||x.cause==='battle'&&x.disposition==='derelict'&&id(x.encounterId),"Invalid loss origin");
   check(players.has(x.ownerId)&&id(x.unitId)&&integer(x.pulse,1)&&x.pulse<=s.pulse&&["destroyed","derelict"].includes(x.disposition)&&record(x.location),"Invalid endurance loss");
   if(x.disposition==="derelict"){
    check(x.unit?.id===x.unitId&&x.unit.ownerId===x.ownerId&&["unclaimed","towing","recommissioning","ready","released"].includes(x.recoveryStatus)&&(x.recoveryStatus==="released"||!units.has(x.unitId)),"Invalid derelict");
    if(x.recoveryStatus==="towing")check(players.has(x.custodianId)&&fleets.get(x.towFleetId)?.ownerId===x.custodianId&&fleets.get(x.towFleetId)?.towLossId===x.id,"Invalid tow");
    if(["recommissioning","ready","released"].includes(x.recoveryStatus))check(players.has(x.custodianId)&&s.definition.facilities.some(y=>y.id===x.facilityId&&y.slot===(x.custodianId===s.ownerId?"alpha":"beta"))&&integer(x.duration,2)&&x.duration<=12&&integer(x.progress)&&x.progress<=x.duration&&(x.recoveryStatus==="recommissioning"?x.progress<x.duration:x.progress===x.duration),"Invalid recommissioning");
   }
  }
  for(const f of fleets.values())if(f.towLossId)check(losses.get(f.towLossId)?.recoveryStatus==="towing"&&losses.get(f.towLossId)?.towFleetId===f.id,"Invalid fleet tow");
  for(const q of s.queues.filter(q=>q.kind==="repair")){
   check(id(q.unitId)&&["self","facility","fighter"].includes(q.mode)&&["repairing","completed","cancelled"].includes(q.status)&&integer(q.duration,1)&&integer(q.progress)&&q.progress<=q.duration&&integer(q.cost)&&integer(q.paidEP)&&integer(q.paidCP)&&q.paidEP+q.paidCP===q.cost&&integer(q.startedPulse)&&q.startedPulse<=s.pulse&&Array.isArray(q.targets)&&new Set(q.targets.map(t=>t.id)).size===q.targets.length&&q.targets.every(t=>id(t.id)&&integer(t.marked,1))&&Array.isArray(q.criticalIds)&&new Set(q.criticalIds).size===q.criticalIds.length&&q.criticalIds.every(id),"Invalid repair queue");
   if(q.mode==="fighter")check((q.flightId!==undefined||s.definition.independentFighters===true)&&record(s.definition.logistics.fighterMaintenance)&&id(q.facilityId)&&q.providerKey==="facility:"+q.facilityId&&(q.flightId===undefined||id(q.flightId))&&typeof q.fighterFingerprint==="string"&&q.fighterFingerprint.length<=50000,"Invalid fighter repair queue");
   if(q.status==="repairing")check(units.get(q.unitId)?.ownerId===q.ownerId&&q.progress<q.duration,"Invalid active repair");
   if(q.status==="completed")check(q.progress===q.duration&&integer(q.completedPulse,1)&&q.completedPulse<=s.pulse,"Invalid completed repair");
  }
 }else check(!s.logistics&&!s.queues.some(q=>q.kind==="repair"),"Logistics not configured");
 const contactPairs=new Set();
 for(const c of s.contacts){
  const target=fleets.get(c.taskForceId);
  check(id(c.taskForceId)&&(!target||target.ownerId!==c.ownerId)&&typeof c.confirmed==="boolean"&&(!c.confirmed||target)&&integer(c.firstSeen)&&integer(c.lastSeen)&&c.firstSeen<=c.lastSeen&&c.lastSeen<=s.pulse&&(!c.confirmed||c.lastSeen===s.pulse),"Invalid intelligence contact");
  check(record(c.location)&&c.location.kind==="system"&&systems.get(c.location.systemId)?.hexes.some(h=>h.id===c.location.hexId)&&Array.isArray(c.types)&&c.types.length>0&&new Set(c.types).size===c.types.length&&c.types.every(t=>["ship","fighter"].includes(t)),"Invalid contact observation");
  const pair=c.ownerId+":"+c.taskForceId;check(!contactPairs.has(pair),"Duplicate intelligence contact");contactPairs.add(pair);
 }
 if(s.movement!==undefined){
  const m=s.movement;check(record(m)&&Array.isArray(m.locked)&&new Set(m.locked).size===m.locked.length&&m.locked.every(p=>players.has(p)),"Invalid movement locks");
  const encounters=indexed(m.encounters,"encounter");
  for(const e of encounters.values()){check(e.pulse===s.pulse&&["pending","declined","battle-requested","battle-active","resolved"].includes(e.status)&&record(e.location)&&e.location.kind==="system"&&systems.get(e.location.systemId)?.hexes.some(h=>h.id===e.location.hexId),"Invalid encounter");
   check(Array.isArray(e.taskForceIds)&&new Set(e.taskForceIds).size===e.taskForceIds.length&&e.taskForceIds.every(f=>id(f)&&(e.status==="resolved"||fleets.has(f))),"Invalid encounter fleets");
   const owners=new Set(e.status==="resolved"?e.decisions.map(d=>d.ownerId):e.taskForceIds.map(f=>fleets.get(f).ownerId));check(owners.size>=2&&Array.isArray(e.decisions)&&e.decisions.length===owners.size&&new Set(e.decisions.map(d=>d.ownerId)).size===owners.size&&e.decisions.every(d=>players.has(d.ownerId)&&owners.has(d.ownerId)&&[null,"fight","decline"].includes(d.choice)),"Invalid encounter decisions");
   check(["battle-requested","battle-active","resolved"].includes(e.status)?e.decisions.some(d=>d.choice==="fight"):e.status==="declined"?e.decisions.every(d=>d.choice==="decline"):e.decisions.some(d=>d.choice===null)&&!e.decisions.some(d=>d.choice==="fight"),"Encounter status mismatch");
  }
  for(const o of s.orders)check(fleets.get(o.taskForceId)?.ownerId===o.ownerId&&o.id===o.taskForceId&&o.pulse===s.pulse+1&&["combat","silent-running","convoy","intercept","shadow","ambush"].includes(o.mission)&&Array.isArray(o.path),"Invalid strategic order");
  for(const p of m.locked)check(s.taskForces.filter(f=>f.ownerId===p).every(f=>s.orders.some(o=>o.taskForceId===f.id)),"Missing locked order");
  for(const f of fleets.values())if(f.location.kind==="transit")check(systems.get(f.location.destinationId)?.hexes.some(h=>h.id===f.location.destinationHexId),"Invalid transit destination");
 }
 if(s.definition.progression){
  const p=s.definition.progression;check(record(p)&&integer(p.holdPulses,1)&&integer(s.definition.maxPulses,1)&&p.holdPulses<=s.definition.maxPulses&&typeof p.elimination==="boolean"&&s.progression,"Invalid victory policy");
 }
 if(s.progression){
  const p=s.progression,os=s.definition.objectives;
  check(record(p)&&integer(p.evaluatedPulse)&&p.evaluatedPulse<=s.pulse&&s.pulse-p.evaluatedPulse<=1&&Array.isArray(os)&&os.length===2&&Array.isArray(p.objectives)&&p.objectives.length===os.length&&new Set(p.objectives.map(o=>o.slot)).size===os.length&&p.objectives.every(o=>os.some(x=>x.slot===o.slot)&&typeof o.held==="boolean"&&integer(o.streak)&&o.streak<=p.evaluatedPulse&&o.held===(o.streak>0)),"Invalid objective progress");
  if(s.status==="active"&&s.definition.progression)check(p.evaluatedPulse===s.pulse,"Unsettled objective progress");
 }
 if(s.result){
  const r=s.result,draw=["simultaneous-objectives","mutual-elimination","pulse-limit"].includes(r.reason);
  check(record(r)&&s.status==="completed"&&r.pulse===s.pulse&&integer(r.pulse,1)&&r.pulse<=s.definition.maxPulses&&s.progression?.evaluatedPulse===s.pulse&&["objective","simultaneous-objectives","elimination","mutual-elimination","pulse-limit"].includes(r.reason)&&(draw?r.winner===null:players.has(r.winner))&&(!s.economy||s.economy.settledPulse===s.pulse)&&(!s.logistics||s.logistics.settledPulse===s.pulse)&&s.orders.length===0&&(!s.movement||s.movement.locked.length===0&&s.movement.encounters.every(e=>["declined","resolved"].includes(e.status))),"Invalid campaign result");
  const achieved=s.progression.objectives.filter(o=>o.streak>=(s.definition.progression?.holdPulses??1));
  if(r.reason==="objective")check(achieved.length===1&&r.winner===(achieved[0].slot==="alpha"?s.ownerId:s.participants.find(p=>p.id!==s.ownerId)?.id),"Invalid objective winner");
  if(r.reason==="simultaneous-objectives")check(achieved.length===2,"Invalid simultaneous victory");
  if(r.reason==="pulse-limit")check(r.pulse===s.definition.maxPulses&&achieved.length===0,"Invalid pulse-limit result");
  if(["elimination","mutual-elimination"].includes(r.reason))check(s.definition.progression?.elimination&&achieved.length===0,"Invalid elimination result");
 }
 const balances=indexed(s.resources,"resource");check(balances.size===players.size,"Missing participant resources");for(const b of balances.values())check(players.has(b.id)&&integer(b.ep)&&integer(b.cp),"Invalid resources");
 const battles=indexed(s.battleLinks,"battle link"),gameIds=new Set();
 for(const x of s.logistics?.losses??[])if(x.cause==='battle'){
  const b=battles.get(x.encounterId);
  check(b?.status==='resolved'&&b.pulse===x.pulse&&b.outcomes?.some(o=>o.campaignUnitId===x.unitId&&o.ownerId===x.ownerId&&o.disposition==='abandoned'),"Invalid abandoned battle hull");
 }
 for(const b of battles.values()){
  check(Array.isArray(b.taskForceIds)&&b.taskForceIds.length>=2&&new Set(b.taskForceIds).size===b.taskForceIds.length&&b.taskForceIds.every(f=>id(f)&&(b.status==="resolved"||fleets.has(f))),"Invalid battle participants");
  check(b.id===b.encounterId&&id(b.gameId)&&!gameIds.has(b.gameId)&&integer(b.pulse)&&b.pulse<=s.pulse&&["active","resolved"].includes(b.status),"Invalid campaign battle link");gameIds.add(b.gameId);
  const e=s.movement?.encounters.find(x=>x.id===b.encounterId);if(b.status==="active"||e)check(e&&e.status===(b.status==="active"?"battle-active":"resolved")&&e.battleId===b.gameId&&b.pulse===e.pulse&&b.taskForceIds.length===e.taskForceIds.length&&b.taskForceIds.every(f=>e.taskForceIds.includes(f)),"Invalid linked encounter");
  check(Array.isArray(b.unitMap)&&b.unitMap.length>=2&&new Set(b.unitMap.map(m=>m.campaignUnitId)).size===b.unitMap.length&&new Set(b.unitMap.map(m=>m.battleUnitId)).size===b.unitMap.length&&b.unitMap.every(m=>(m.kind===undefined||m.kind==="fighter")&&id(m.battleUnitId)&&b.taskForceIds.includes(m.taskForceId)&&id(m.campaignUnitId)&&players.has(m.ownerId)&&(b.status==="resolved"||units.get(m.campaignUnitId)?.ownerId===m.ownerId&&units.get(m.campaignUnitId)?.taskForceId===m.taskForceId)),"Invalid battle unit mapping");
 }
 for(const b of battles.values())if(b.status==="resolved"){
  for(const o of b.craft??[])if(o.flight&&o.disposition==='recovered-awaiting-transport'){
   check(o.kind==='fighter'&&b.winner===o.ownerId&&typeof o.craftId==='string'&&integer(o.slot,1)&&integer(o.sourceTurn,1)&&record(o.flight)&&o.flight.flightType===o.flightType&&o.flight.owner_id===o.ownerId&&Array.isArray(o.flight.fighters)&&o.flight.fighters.length===0&&record(o.fighter)&&o.fighter.slot===o.slot&&o.location?.kind==='system'&&systems.get(o.location.systemId)?.hexes.some(h=>h.id===o.location.hexId),'Invalid field recovery record');
   if(o.transportReceipt)check(record(o.transportReceipt)&&id(o.transportReceipt.carrierId)&&integer(o.transportReceipt.pulse,b.pulse)&&o.transportReceipt.pulse<=s.pulse,'Invalid field recovery receipt');
  }
  check(integer(b.battleRevision,1)&&(b.winner===null||b.unitMap.some(m=>m.ownerId===b.winner))&&Array.isArray(b.outcomes)&&b.outcomes.length===b.unitMap.length&&new Set(b.outcomes.map(o=>o.campaignUnitId)).size===b.outcomes.length&&b.outcomes.every(o=>b.unitMap.some(m=>m.campaignUnitId===o.campaignUnitId&&m.ownerId===o.originalOwnerId&&m.taskForceId===o.taskForceId)&&players.has(o.ownerId)&&["destroyed","captured","withdrawn","survived","abandoned","embarked"].includes(o.disposition))&&Array.isArray(b.craft)&&b.craft.every(o=>players.has(o.ownerId)),"Invalid resolved battle");
 }
 for(const e of s.movement?.encounters??[])if(["battle-active","resolved"].includes(e.status))check(battles.get(e.id)?.status===(e.status==="resolved"?"resolved":"active"),"Missing campaign battle link");
 for(const f of fleets.values())if(f.retreat)check(battles.get(f.retreat.encounterId)?.status==="resolved","Missing retreat battle");
 check(Array.isArray(s.rolls)&&Array.isArray(s.receipts)&&Array.isArray(s.journal),"Invalid campaign history");
 const keys=new Set();for(const receipt of s.receipts){check(record(receipt)&&players.has(receipt.actorId)&&id(receipt.commandId)&&typeof receipt.fingerprint==="string"&&integer(receipt.revision,1)&&receipt.revision<=s.revision,"Invalid command receipt");const key=receipt.actorId+":"+receipt.commandId;check(!keys.has(key),"Duplicate command receipt");keys.add(key)}
 for(const event of s.journal)check(record(event)&&Array.isArray(event.audience)&&event.audience.every(p=>players.has(p))&&typeof event.type==="string","Invalid journal audience");
 return s;
}

function createCampaign({id:campaignId,name,ownerId,playerIds=[],year,visibility="secret",seed}){
 check(Array.isArray(playerIds),"Invalid participants");
 const participants=[ownerId,...playerIds].map((p,i)=>({id:p,role:i===0?"owner":"player"}));
 return validateCampaign({schemaVersion:SCHEMA_VERSION,id:campaignId,name,ownerId,revision:0,pulse:0,status:"setup",seed,rngState:seed,definition:{year,visibility},participants,systems:[],routes:[],taskForces:[],units:[],orders:[],contacts:[],queues:[],resources:participants.map(p=>({id:p.id,ep:0,cp:0})),battleLinks:[],rolls:[],receipts:[],journal:[]});
}

function member(s,actor){return s.participants.some(p=>p.id===actor)}

function campaignView(s,actor){
 validateCampaign(s);check(member(s,actor),"Campaign not found");
 const consent=s.setup?.consent;
 const base={id:s.id,name:s.name,revision:s.revision,pulse:s.pulse,status:s.status};
 if(consent){const ownConsent=consent.find(c=>c.id===actor);check(ownConsent,"Missing campaign consent");if(!ownConsent.accepted)return copy({...base,invitation:{ownerId:s.ownerId,accepted:false}});}
 const own=items=>items.filter(x=>x.ownerId===actor);
 const orders=own(s.orders).map(({targetId,targetRef,targetLocation,...o})=>({...o,...(targetRef?{targetId:targetRef}:{})}));
 const movement=s.movement?{locked:[...s.movement.locked],encounters:s.movement.encounters.filter(e=>e.decisions.some(d=>d.ownerId===actor)).map(e=>({id:e.id,pulse:e.pulse,location:e.location,status:e.status,taskForceIds:e.taskForceIds.filter(id=>s.taskForces.some(f=>f.id===id&&f.ownerId===actor)||e.status==="resolved"&&s.battleLinks.find(b=>b.encounterId===e.id)?.unitMap.some(m=>m.taskForceId===id&&m.ownerId===actor)),choice:e.decisions.find(d=>d.ownerId===actor).choice,...(["battle-active","resolved"].includes(e.status)?{battleId:e.battleId}:{})}))}:null;
 const visibleFleets=s.definition.visibility==="open"&&s.status!=="setup"?s.taskForces.filter(f=>f.ownerId!==actor).map(f=>({id:f.id,ownerId:f.ownerId,location:f.location,...(f.mission==="ambush"?{}:{composition:s.units.filter(u=>u.taskForceId===f.id&&u.condition?.destroyed!==true&&u.condition?.derelict!==true).map(u=>({catalogId:u.catalogId,kind:u.kind}))})})):[];
 // Intelligence is an explicit allowlist: never send internal enemy fleet IDs.
 const definition={year:s.definition.year,visibility:s.definition.visibility,...(s.definition.economy?{economy:s.definition.economy}:{}),...(s.definition.logistics?{logistics:s.definition.logistics,endurance:s.definition.endurance}:{}),...(s.definition.progression?{progression:s.definition.progression}:{})};
 if(consent){for(const k of ['name','endurance','missions','maxPulses','payment','sides','facilities','objectives','independentFighters','specialistReady'])if(Object.hasOwn(s.definition,k))definition[k]=s.definition[k];}
 return copy({...base,definition,...(s.progression?{progression:{evaluatedPulse:s.progression.evaluatedPulse,objectives:s.progression.objectives.filter(o=>o.slot===(actor===s.ownerId?'alpha':'beta'))}}:{}),...(s.result?{result:{...s.result,outcome:s.result.winner===null?'draw':s.result.winner===actor?'victory':'defeat',summary:{survivingUnits:s.units.filter(u=>u.ownerId===actor&&u.condition?.destroyed!==true&&u.condition?.derelict!==true).length,taskForces:s.taskForces.filter(f=>f.ownerId===actor).length,battles:s.battleLinks.filter(b=>b.status==='resolved'&&b.unitMap.some(m=>m.ownerId===actor)).length,battlesWon:s.battleLinks.filter(b=>b.status==='resolved'&&b.winner===actor).length,battleLosses:s.battleLinks.flatMap(b=>b.outcomes??[]).filter(o=>o.originalOwnerId===actor&&['destroyed','abandoned','captured'].includes(o.disposition)).length,enduranceLosses:(s.logistics?.losses??[]).filter(x=>x.ownerId===actor&&x.cause!=='battle').length,reinforcements:s.queues.filter(q=>q.ownerId===actor&&q.kind==='construction'&&q.status==='deployed').length,repairs:s.queues.filter(q=>q.ownerId===actor&&q.kind==='repair'&&q.status==='completed').length,resources:s.resources.find(b=>b.id===actor)}}}:{}),...(s.logistics?{logistics:{agedPulse:s.logistics.agedPulse,settledPulse:s.logistics.settledPulse,losses:s.logistics.losses.filter(x=>x.custodianId===actor||x.ownerId===actor&&!x.custodianId),discoveredDerelicts:s.logistics.losses.filter(x=>x.recoveryStatus==='unclaimed'&&x.ownerId!==actor&&s.taskForces.some(f=>f.ownerId===actor&&f.location.kind==='system'&&x.location.kind==='system'&&f.location.systemId===x.location.systemId&&f.location.hexId===x.location.hexId)).map(x=>({id:x.id,location:x.location}))}}:{}),...(s.economy?{economy:{settledPulse:s.economy.settledPulse}}:{}),participants:s.participants.map(p=>({id:p.id,role:p.role})),...(consent?{setup:{consent:consent.map(c=>({id:c.id,accepted:c.accepted,ready:c.ready}))}}:{}),systems:s.systems.map(x=>({id:x.id,name:x.name,hexes:x.hexes.map(h=>({id:h.id,q:h.q,r:h.r}))})),routes:s.routes.map(x=>({id:x.id,from:x.from,to:x.to,pulses:x.pulses})),taskForces:own(s.taskForces),units:own(s.units),orders,battleLinks:s.battleLinks.filter(b=>b.unitMap.some(m=>m.ownerId===actor)).map(b=>({encounterId:b.encounterId,gameId:b.gameId,pulse:b.pulse,status:b.status,...(b.status==="resolved"?{battleRevision:b.battleRevision,winner:b.winner,outcomes:b.outcomes.filter(o=>o.originalOwnerId===actor||o.ownerId===actor).map(({condition,taskForceId,resultTaskForceId,...o})=>({...o,...(o.originalOwnerId===actor?{taskForceId}:{}),...(o.ownerId===actor&&resultTaskForceId?{resultTaskForceId}:{}),...(o.ownerId===actor&&condition?{condition}:{})})),craft:b.craft.filter(o=>o.ownerId===actor)}:{}),unitMap:b.unitMap.filter(m=>m.ownerId===actor).map(m=>({campaignUnitId:m.campaignUnitId,battleUnitId:m.battleUnitId}))})),contacts:own(s.contacts).map(c=>({id:c.id,location:{kind:'system',systemId:c.location.systemId,hexId:c.location.hexId},types:c.types,confirmed:c.confirmed,firstSeen:c.firstSeen,lastSeen:c.lastSeen})),...(movement?{movement}:{}),...(s.definition.visibility==='open'?{visibleFleets}:{} ),queues:own(s.queues),resources:s.resources.filter(x=>x.id===actor),journal:s.journal.filter(e=>e.audience.includes(actor)).map(e=>({type:e.type,...(typeof e.message==="string"?{message:e.message}:{})}))});
}

function campaignRoll(s,sides){
 check(integer(sides,2)&&sides<=0xffffffff,"Invalid dice sides");check(integer(s.rngState,1)&&s.rngState<=0xffffffff,"Invalid RNG state");
 // xorshift32 has 2^32-1 nonzero outputs; rejection sampling avoids modulo bias.
 const range=0xffffffff,limit=range-range%sides;let x;
 do{x=s.rngState>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rngState=x>>>0}while(s.rngState>limit);
 const result=1+(s.rngState-1)%sides;s.rolls.push({pulse:s.pulse,sides,result});return result;
}

function canonical(value){jsonSafe(value);if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";if(record(value))return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}";return JSON.stringify(value)}

function encodedState(s){validateCampaign(s);const encoded=JSON.stringify(s); // conservative cap below the D1 per-row limit
 check(new TextEncoder().encode(encoded).length<=450000,"Campaign snapshot limit reached");return encoded}

function campaignEnabled(env={}){return env.TACTICAL_CAMPAIGN_ENABLED===true||env.TACTICAL_CAMPAIGN_ENABLED==="true"||env.TACTICAL_CAMPAIGN_ENABLED==="1"}
export {SCHEMA_VERSION,check,id,integer,record,copy,validateCampaign,createCampaign,member,campaignView,campaignRoll,canonical,encodedState,campaignEnabled};
