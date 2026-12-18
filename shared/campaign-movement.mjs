import {settleCampaignPulse} from './campaign-progression.mjs';
import {ageLogisticsPulse} from './campaign-logistics.mjs';
import {validateConvoyOrder,advanceConvoy} from './campaign-economy.mjs';
import {check,id,record,integer,copy,campaignRoll,validateCampaign} from './campaign-state.mjs';
import {refreshContacts,pursuitObservation} from './campaign-intelligence.mjs';

// Strategic axial directions, numbered 1–6 for arrival scatter.
const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const MISSIONS=['combat','silent-running','convoy','intercept','shadow','ambush'];
const pursuit=o=>['intercept','shadow'].includes(o?.mission);
const exact=(o,keys)=>check(record(o)&&Object.keys(o).every(k=>keys.includes(k)),'Invalid movement command');
const sorted=a=>[...a].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const same=(a,b)=>a?.kind==='system'&&b?.kind==='system'&&a.systemId===b.systemId&&a.hexId===b.hexId;
const at=(s,systemId,hexId)=>s.systems.find(x=>x.id===systemId)?.hexes.find(h=>h.id===hexId);
const loc=(systemId,hexId)=>({kind:'system',systemId,hexId});
const units=(s,f)=>s.units.filter(u=>u.taskForceId===f.id);
const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q-b.q+a.r-b.r))/2;
function neighbour(s,systemId,hexId,dir){const h=at(s,systemId,hexId);if(!h)return null;const [q,r]=DIRS[dir];return s.systems.find(x=>x.id===systemId).hexes.find(x=>x.q===h.q+q&&x.r===h.r+r)??null;}
function shortest(s,systemId,from,to){if(from===to)return from;const queue=[{id:from,first:null}],seen=new Set([from]);for(let i=0;i<queue.length;i++){const p=queue[i];for(let d=0;d<6;d++){const n=neighbour(s,systemId,p.id,d);if(!n||seen.has(n.id))continue;const first=p.first??n.id;if(n.id===to)return first;seen.add(n.id);queue.push({id:n.id,first});}}return from;}
function capability(s,f,rules){const all=units(s,f).map(u=>rules.movementCapability(u));check(all.length>0&&all.every(x=>record(x)&&typeof x.mobile==='boolean'&&typeof x.jump==='boolean'&&typeof x.elint==='boolean'&&integer(x.shadowRange)&&typeof x.commerce==='boolean'),'Unreviewed movement capability');return {mobile:all.every(x=>x.mobile),jump:all.some(x=>x.jump),elint:all.some(x=>x.elint),shadowRange:Math.max(...all.map(x=>x.shadowRange)),commerce:all.some(x=>x.commerce)};}
function ensurePulse(s){if(!s.movement)s.movement={locked:[],encounters:[]};return s.movement;}
function visibleTarget(s,actor,targetId){
 if(s.definition.visibility==='open'){const f=s.taskForces.find(f=>f.id===targetId&&f.ownerId!==actor);return f?{id:f.id,location:copy(f.location)}:null;}
 // Use only this player's recorded contacts, including last-known reports. Never validate a guessed hidden fleet ID
 // by looking it up in the authoritative enemy roster.
 const c=s.contacts.find(c=>c.ownerId===actor&&c.id===targetId&&id(c.taskForceId)&&c.location?.kind==='system');
 return c?{id:c.taskForceId,location:copy(c.location)}:null;
}
function validateOrder(s,f,o,rules){
 exact(o,['taskForceId','mission','path','jump','targetId']);check(o.taskForceId===f.id&&MISSIONS.includes(o.mission),'Invalid fleet order');
 check(s.definition.missions===true||o.mission==='combat','Optional missions disabled');const cap=capability(s,f,rules);if(units(s,f).some(u=>u.kind==='fighter'))check(['combat','silent-running','intercept','ambush'].includes(o.mission),'Independent flights have no convoy or remote shadow capability');
 const path=o.path??[];if(f.towLossId)check(o.mission==='combat'&&Array.isArray(path)&&path.length<=1&&!o.jump&&!o.targetId,'Towing is limited to normal local movement');if(f.retreat)check(f.retreat.duePulse===s.pulse+1&&o.mission==='combat'&&Array.isArray(path)&&path.length===1&&!o.jump&&!o.targetId,'Defeated fleet must retreat one adjacent hex this pulse');check(Array.isArray(path)&&path.every(id)&&path.length<=(o.mission==='convoy'?2:1),'Invalid movement path');
 if(f.location.kind==='transit'){check(o.mission===(f.mission??'combat')&&!path.length&&!o.jump&&!o.targetId,'Fleet is in hyperspace transit');return {mission:o.mission,path:[]};}
 if(o.mission==='convoy'){check(cap.commerce,'Convoy requires a reviewed commerce vessel');validateConvoyOrder(s,f,o);}
 if(o.mission==='ambush')check(!path.length&&!o.jump&&!o.targetId,'Ambush is stationary');
 if(!cap.mobile)check(!path.length&&!o.jump&&!pursuit(o),'Stationary fleet cannot move');
 if(pursuit(o)){check(!path.length&&!o.jump&&id(o.targetId),'Pursuit requires a known target');const t=visibleTarget(s,f.ownerId,o.targetId);check(t?.location?.kind==='system'&&t.location.systemId===f.location.systemId&&at(s,t.location.systemId,t.location.hexId),'Choose a known local target');if(o.mission==='shadow')check(cap.shadowRange>0,'No reviewed shadowing detection range');return {mission:o.mission,path:[],targetId:t.id,targetRef:o.targetId,targetLocation:t.location};}
 check(o.targetId===undefined,'Target only applies to pursuit');
 if(o.mission==='silent-running')check(!o.jump,'Silent running disables jump engines');
 let prev=at(s,f.location.systemId,f.location.hexId);for(const hexId of path){const h=at(s,f.location.systemId,hexId);check(h&&distance(prev,h)===1,'Path must use adjacent on-map hexes');prev=h;}
 if(o.jump!==undefined){check(!units(s,f).some(u=>u.condition?.shadowFlights?.length),'Recover integrated fighters before hyperspace transit');exact(o.jump,['routeId','destinationHexId']);check(!path.length&&cap.jump&&cap.mobile,'Jump requires a mobile fleet with an operative jump engine');const route=s.routes.find(r=>r.id===o.jump.routeId&&[r.from,r.to].includes(f.location.systemId));check(route,'No connected jump route');const dest=route.from===f.location.systemId?route.to:route.from;check(at(s,dest,o.jump.destinationHexId),'Unknown jump destination');return {mission:o.mission,path:[],jump:{routeId:route.id,destinationId:dest,destinationHexId:o.jump.destinationHexId}};}
 return {mission:o.mission,path:[...path]};
}
function arrival(s,f,l,rules,prior){
 const slot=f.ownerId===s.ownerId?'alpha':'beta';const friendly=(s.definition.facilities??[]).some(x=>x.slot===slot&&x.systemId===l.destinationId)||prior.some(x=>x.ownerId===f.ownerId&&x.location.kind==='system'&&x.location.systemId===l.destinationId);
 let hex=l.destinationHexId;
 if(!capability(s,f,rules).elint&&!friendly){const d=campaignRoll(s,10);if(d<=6)hex=neighbour(s,l.destinationId,hex,d-1)?.id??hex;}
 f.location=loc(l.destinationId,hex);
}
function pursue(s,f,o,target,cap){if(f.location.kind!=='system'||target?.kind!=='system'||f.location.systemId!==target.systemId)return;const a=at(s,f.location.systemId,f.location.hexId),b=at(s,target.systemId,target.hexId);if(!a||!b)return;
 if(o.mission==='shadow'&&distance(a,b)<=cap.shadowRange)return;
 f.location=loc(f.location.systemId,shortest(s,f.location.systemId,f.location.hexId,target.hexId));
}
function markContacts(s,blocked){
 // Same-hex contacts stop further movement this pulse. Crossing edges alone
 // is not occupation of the same hex. All contact participants choose combat.
 const groups=new Map();for(const f of sorted(s.taskForces)){if(f.location.kind!=='system')continue;const key=f.location.systemId+':'+f.location.hexId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);}
 for(const group of groups.values()){if(new Set(group.map(f=>f.ownerId)).size<2)continue;for(const f of group)blocked.add(f.id);}
}
function resolvePulse(s,rules){
 const movement=ensurePulse(s),prior=copy(s.taskForces),byId=new Map(prior.map(f=>[f.id,f])),orders=new Map(s.orders.map(o=>[o.taskForceId,o])),blocked=new Set(),pursuers=[];
 s.pulse+=1;
 for(const f of sorted(s.taskForces)){
  const o=orders.get(f.id);check(o,'Missing locked fleet order');const oldMission=f.mission;f.mission=o.mission;if(o.mission!=='convoy'&&f.convoy)delete f.convoy;
  if(f.location.kind==='transit'){const l=f.location;if(l.remaining===1)arrival(s,f,l,rules,prior);else l.remaining-=1;advanceConvoy(s,f);continue;}
  if(o.jump){const route=s.routes.find(r=>r.id===o.jump.routeId);const l={kind:'transit',...copy(o.jump),remaining:route.pulses-1};if(route.pulses===1)arrival(s,f,l,rules,prior);else f.location=l;advanceConvoy(s,f);continue;}
  if(pursuit(o)){pursuers.push(f);continue;}
  if(o.mission==='silent-running'){// Count consecutive silent pulses, first may move.
   f.silentPulses=oldMission==='silent-running'?(f.silentPulses??0)+1:1;
   if(f.silentPulses%2===0)continue;
  }else delete f.silentPulses;
  if(o.path.length)f.location=loc(f.location.systemId,o.path[0]);
  if(f.retreat)delete f.retreat;
  advanceConvoy(s,f);
 }
 markContacts(s,blocked);
 refreshContacts(s,rules);
 // Convoy second step is simultaneous; a first-step contact stops it.
 for(const f of sorted(s.taskForces)){const o=orders.get(f.id);if(!blocked.has(f.id)&&o.mission==='convoy'&&o.path.length===2&&f.location.kind==='system'){f.location=loc(f.location.systemId,o.path[1]);advanceConvoy(s,f);}}
 markContacts(s,blocked);
 refreshContacts(s,rules);
 // Pursuers follow resolved targets in dependency order. Cycles (including
 // mutual pursuit) use start-of-pulse snapshots. Secret contacts use last
 // coordinates only when observed by the player's sensors.
 const pending=new Map(pursuers.map(f=>[f.id,f]));
 while(pending.size){
  const ready=sorted([...pending.values()]).filter(f=>!pending.has(orders.get(f.id).targetId));
  const batch=ready.length?ready:sorted([...pending.values()]);
  const choices=batch.map(f=>{const o=orders.get(f.id);const raw=ready.length?s.taskForces.find(x=>x.id===o.targetId):byId.get(o.targetId);const target=raw?{...raw,mission:orders.get(raw.id)?.mission??raw.mission}:null;const observation=pursuitObservation(s,f,target,o,rules);return {f,o,target:observation.location?copy(observation.location):null,shadowRange:observation.shadowRange};});
  for(const {f,o,target,shadowRange} of choices){if(!blocked.has(f.id))pursue(s,f,o,target,{shadowRange});pending.delete(f.id);}
  markContacts(s,blocked);
  refreshContacts(s,rules);
 }
 ageLogisticsPulse(s,rules,prior,orders);
 const groups=new Map();for(const f of sorted(s.taskForces)){if(f.location.kind!=='system')continue;const key=f.location.systemId+':'+f.location.hexId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);}
 movement.encounters=[...groups.values()].filter(g=>new Set(g.map(f=>f.ownerId)).size>1).map((g,i)=>({id:'encounter-'+s.pulse+'-'+i,pulse:s.pulse,location:copy(g[0].location),taskForceIds:g.map(f=>f.id),decisions:[...new Set(g.map(f=>f.ownerId))].sort().map(ownerId=>({ownerId,choice:null})),status:'pending'}));
 refreshContacts(s,rules);
 s.orders=[];movement.locked=[];
 s.journal.push({type:'pulse-resolved',audience:s.participants.map(p=>p.id),message:'Campaign pulse '+s.pulse+' movement resolved'});
 if(movement.encounters.length)s.status='awaiting-battle';else settleCampaignPulse(s,rules);
}
export function reduceMovement(s,c,actor,rules){
 check(s.setup?.consent?.some(x=>x.id===actor&&x.accepted),'Campaign not found');check(record(c),'Invalid campaign command');
 if(c.type==='encounter-decision'){
  exact(c,['type','encounterId','choice']);check(s.status==='awaiting-battle'&&['fight','decline'].includes(c.choice),'No encounter decision available');const m=ensurePulse(s),e=m.encounters.find(x=>x.id===c.encounterId&&x.status==='pending'&&x.decisions.some(d=>d.ownerId===actor));check(e,'Encounter not found');const d=e.decisions.find(x=>x.ownerId===actor);check(d.choice===null,'Decision already submitted');d.choice=c.choice;if(c.choice==='fight')e.status='battle-requested';else if(e.decisions.every(x=>x.choice==='decline'))e.status='declined';
  if(m.encounters.every(x=>['declined','resolved'].includes(x.status))){s.status='active';settleCampaignPulse(s,rules);}return;
 }
 check(s.status==='active','Campaign movement is paused');const m=ensurePulse(s);check(s.pulse<(s.definition.maxPulses??1000),'Campaign pulse limit reached; finalise campaign');check(!m.locked.includes(actor),'Orders already locked');
 if(c.type==='orders'){
  exact(c,['type','pulse','orders']);check(c.pulse===s.pulse+1&&Array.isArray(c.orders)&&c.orders.every(record),'Wrong campaign pulse');const own=sorted(s.taskForces.filter(f=>f.ownerId===actor));check(c.orders.length===own.length&&new Set(c.orders.map(o=>o.taskForceId)).size===own.length,'Submit exactly one order per owned fleet');
  const entries=own.map(f=>{const o=c.orders.find(o=>o.taskForceId===f.id);check(o,'Missing owned fleet order');return {id:f.id,ownerId:actor,taskForceId:f.id,pulse:c.pulse,...validateOrder(s,f,o,rules)};});
  s.orders=s.orders.filter(o=>o.ownerId!==actor).concat(entries);return;
 }
 if(c.type==='lock-orders'){
  exact(c,['type','pulse']);check(c.pulse===s.pulse+1,'Wrong campaign pulse');check(s.taskForces.filter(f=>f.ownerId===actor).every(f=>s.orders.some(o=>o.taskForceId===f.id&&o.ownerId===actor&&o.pulse===c.pulse)),'Submit all fleet orders first');m.locked.push(actor);m.locked.sort();if(s.participants.every(p=>m.locked.includes(p.id)))resolvePulse(s,rules);validateCampaign(s);return;
 }
 throw new RangeError('Unknown campaign movement command');
}
