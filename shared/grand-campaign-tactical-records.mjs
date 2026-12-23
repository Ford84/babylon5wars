import {checkGrandCatalogueMapping} from './grand-campaign-service.mjs';
import {checkGrandStructuralMapping} from './grand-campaign-structures.mjs';
// Administrative links to existing tactical campaign records. No tactical
// commands or simulation are executed here.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(s);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const empire=(s,id)=>s.empires.some(e=>e.id===id);
const system=(s,id)=>s.systems.some(x=>x.id===id);
const member=(s,id)=>s.members.find(m=>m.id===id&&m.status==='accepted');
const bump=(n,s)=>{n.revision=s.revision+1;return n;};
export function initialiseGrandTacticalRecords(s){
 check(!s.tacticalRecords,'Tactical records already initialised');
 return {...structuredClone(s),tacticalRecords:{version:1,units:[],links:[],receipts:[]}};
}
export function validateGrandTacticalRecords(s){
 const t=s.tacticalRecords;
 check(t&&t.version===1&&['units','links','receipts'].every(k=>Array.isArray(t[k])),'Invalid tactical records');
 const units=new Set(),links=new Set(),campaigns=new Set(),receipts=new Set(),mapped=new Set();
 for(const u of t.units){
  check(key(u.id)&&!units.has(u.id)&&empire(s,u.empireId)&&system(s,u.systemId)&&
   (u.crewId===null||key(u.crewId))&&['available','linked','destroyed','unavailable','disposed'].includes(u.status),'Invalid strategic unit');units.add(u.id);
 }
 for(const l of t.links){
  check(key(l.id)&&!links.has(l.id)&&key(l.campaignId)&&(l.status==='declined'||!campaigns.has(l.campaignId))&&system(s,l.systemId)&&
   empire(s,l.proposer)&&['proposed','active','declined','settled'].includes(l.status)&&Array.isArray(l.unitMap)&&
   nat(l.sourceRevision)&&(l.status==='settled'?nat(l.finalRevision)&&l.result&&Array.isArray(l.result.battles):l.finalRevision===null&&l.result===null),'Invalid tactical link');
  links.add(l.id);if(l.status!=='declined')campaigns.add(l.campaignId);
  const local=new Set();
  for(const m of l.unitMap){
   check(units.has(m.unitId)&&key(m.tacticalUnitId)&&!local.has(m.tacticalUnitId)&&(!['proposed','active'].includes(l.status)||!mapped.has(m.unitId)),'Duplicate tactical unit mapping');
   local.add(m.tacticalUnitId);if(['proposed','active'].includes(l.status))mapped.add(m.unitId);
  }
  if(l.crewRoster!==undefined){
   check(Array.isArray(l.crewRoster)&&key(l.crewRosterRef),'Invalid crew roster');
   const crewIds=new Set(),unitIds=new Set();
   for(const r of l.crewRoster){
    const m=l.unitMap.find(x=>x.unitId===r.unitId),owner=member(s,r.ownerId);
    check(m&&m.tacticalUnitId===r.tacticalUnitId&&owner?.empireId===r.empireId&&
     s.administration?.crews.some(c=>c.id===r.crewId&&c.empireId===r.empireId)&&
     !crewIds.has(r.crewId)&&!unitIds.has(r.unitId),'Invalid crew roster entry');
    crewIds.add(r.crewId);unitIds.add(r.unitId);
   }
  }
 }
 for(const r of t.receipts){check(key(r.id)&&!receipts.has(r.id)&&empire(s,r.empireId)&&typeof r.fingerprint==='string','Invalid tactical receipt');receipts.add(r.id);}
 return t;
}
// Trusted scenario registration. Identity and crew references are opaque.
export function registerGrandTacticalUnit(s,u){
 const t=validateGrandTacticalRecords(s);
 check(u&&key(u.id)&&empire(s,u.empireId)&&system(s,u.systemId)&&(u.crewId===null||key(u.crewId)),'Invalid unit registration');
 const prior=t.units.find(x=>x.id===u.id);
 if(prior){check(prior.empireId===u.empireId&&prior.systemId===u.systemId&&prior.crewId===u.crewId,'Unit ID reused');return s;}
 const n=structuredClone(s);n.tacticalRecords.units.push({id:u.id,empireId:u.empireId,systemId:u.systemId,crewId:u.crewId,status:'available'});
 bump(n,s);validateGrandTacticalRecords(n);return n;
}
function replay(t,id,empireId,fp){
 const r=t.receipts.find(x=>x.id===id);
 if(r)check(r.empireId===empireId&&r.fingerprint===fp,'Tactical command ID reused');
 return !!r;
}
function record(t,id,empireId,fingerprint){t.receipts.push({id,empireId,fingerprint});}
function verifyParticipants(s,c){
 check(c&&Array.isArray(c.participants)&&c.participants.length===s.members.length&&
  c.participants.every(p=>member(s,p.id))&&new Set(c.participants.map(p=>p.id)).size===c.participants.length&&
  s.members.every(m=>m.status==='accepted'),'Tactical participants do not match');
}
function verifyLocalCampaign(c){
 check(['active','awaiting-battle','completed'].includes(c.status)&&c.systems.length===1&&c.routes.length===0,'A local tactical campaign is required');
}
// Called with an authoritative tactical snapshot loaded under actor membership.
// Each participant supplies only their own unit mappings.
export function proposeGrandTacticalLink(s,empireId,cmd,c){
 const t=validateGrandTacticalRecords(s);
 check(s.members.every(m=>m.status==='accepted')&&empire(s,empireId)&&cmd&&key(cmd.id)&&key(cmd.campaignId)&&
  key(cmd.systemId)&&Array.isArray(cmd.unitMap),'Invalid tactical proposal');
 const fp=JSON.stringify(['propose',cmd.campaignId,cmd.systemId,cmd.unitMap]);
 if(replay(t,cmd.id,empireId,fp))return s;
 verifyParticipants(s,c);verifyLocalCampaign(c);
 check(c.id===cmd.campaignId&&system(s,cmd.systemId)&&!t.links.some(l=>l.campaignId===c.id&&l.status!=='declined'||l.id===cmd.id),'Campaign already linked');
 const actor=s.members.find(m=>m.empireId===empireId).id;
 validateMappings(s,t,cmd.systemId,cmd.unitMap,c,actor);
 const n=structuredClone(s);
 n.tacticalRecords.links.push({id:cmd.id,campaignId:c.id,systemId:cmd.systemId,proposer:empireId,status:'proposed',
  sourceRevision:c.revision,finalRevision:null,result:null,unitMap:structuredClone(cmd.unitMap)});
 record(n.tacticalRecords,cmd.id,empireId,fp);bump(n,s);validateGrandTacticalRecords(n);return n;
}
function validateMappings(s,t,systemId,maps,c,actor){
 const owner=s.members.find(m=>m.id===actor)?.empireId;
 check(owner&&Array.isArray(maps)&&maps.length>0&&new Set(maps.map(m=>m.unitId)).size===maps.length&&
  new Set(maps.map(m=>m.tacticalUnitId)).size===maps.length,'Invalid unit mappings');
 for(const m of maps){
  const u=t.units.find(x=>x.id===m.unitId),cu=c.units.find(x=>x.id===m.tacticalUnitId);
  check(u&&u.empireId===owner&&u.systemId===systemId&&u.status==='available'&&cu&&cu.ownerId===actor&&
   !t.links.some(l=>['proposed','active'].includes(l.status)&&l.unitMap.some(x=>x.unitId===u.id)),'Unit mapping unavailable');
  checkGrandCatalogueMapping(s,u.id,cu);
  checkGrandStructuralMapping(s,u.id,cu);
 }
}
export function answerGrandTacticalLink(s,empireId,cmd,c){
 const t=validateGrandTacticalRecords(s);
 check(s.members.every(m=>m.status==='accepted')&&empire(s,empireId)&&cmd&&key(cmd.id)&&key(cmd.linkId)&&
  typeof cmd.accept==='boolean'&&Array.isArray(cmd.unitMap),'Invalid tactical response');
 const fp=JSON.stringify(['answer',cmd.linkId,cmd.accept,cmd.unitMap]);
 if(replay(t,cmd.id,empireId,fp))return s;
 const l=t.links.find(x=>x.id===cmd.linkId);
 check(l&&l.status==='proposed'&&(!cmd.accept||l.proposer!==empireId),'Tactical proposal unavailable');
 const n=structuredClone(s),target=n.tacticalRecords.links.find(x=>x.id===l.id);
 if(cmd.accept){
  verifyParticipants(s,c);verifyLocalCampaign(c);
  check(c.id===l.campaignId&&c.revision===l.sourceRevision,'Tactical campaign changed');
  const actor=s.members.find(m=>m.empireId===empireId).id;
  validateMappings(s,t,l.systemId,cmd.unitMap,c,actor);
  for(const m of l.unitMap){
   const u=t.units.find(x=>x.id===m.unitId);
   check(u?.status==='available'&&u.systemId===l.systemId&&c.units.some(x=>x.id===m.tacticalUnitId&&x.ownerId===s.members.find(p=>p.empireId===l.proposer)?.id),'Proposed mapping changed');
  }
  target.unitMap.push(...structuredClone(cmd.unitMap));
  check(new Set(target.unitMap.map(m=>m.tacticalUnitId)).size===target.unitMap.length&&
   c.units.every(u=>target.unitMap.some(m=>m.tacticalUnitId===u.id)),'All tactical units must be mapped');
  target.status='active';
  target.crewRoster=[];target.crewRosterRef='activation';
  for(const m of target.unitMap){
   const u=n.tacticalRecords.units.find(u=>u.id===m.unitId);
   if(u.crewId!==null){
    const crew=n.administration?.crews.find(x=>x.id===u.crewId&&x.unitId===u.id&&x.empireId===u.empireId);
    check(crew,'Register crew before linking the unit');
    target.crewRoster.push({unitId:u.id,tacticalUnitId:m.tacticalUnitId,crewId:crew.id,empireId:u.empireId,
     ownerId:c.units.find(x=>x.id===m.tacticalUnitId).ownerId});
   }
   u.status='linked';
  }
 }else{check(cmd.unitMap.length===0,'Decline cannot map units');target.status='declined';target.unitMap=[];}
 record(n.tacticalRecords,cmd.id,empireId,fp);bump(n,s);validateGrandTacticalRecords(n);return n;
}
// Only a completed, validated tactical snapshot can produce a settlement.
// Recorded dispositions are copied as administrative facts. No damage is inferred.
export function settleGrandTacticalLink(s,linkId,c,battles){
 const t=validateGrandTacticalRecords(s),l=t.links.find(x=>x.id===linkId);
 check(l&&['active','settled'].includes(l.status)&&c?.id===l.campaignId&&c.status==='completed'&&c.result,'Tactical result unavailable');
 verifyParticipants(s,c);verifyLocalCampaign(c);
 if(l.status==='settled'){check(l.finalRevision===c.revision,'Tactical result changed');return s;}
 check(c.revision>=l.sourceRevision&&Array.isArray(battles)&&battles.length===c.battleLinks.length&&
  c.battleLinks.every(b=>b.status==='resolved'&&battles.some(x=>x.gameId===b.gameId&&x.revision===b.battleRevision)),
  'Battle records are not final');
 check(c.units.every(u=>l.unitMap.some(m=>m.tacticalUnitId===u.id))&&
  c.battleLinks.every(b=>b.outcomes?.every(o=>l.unitMap.some(m=>m.tacticalUnitId===o.campaignUnitId))),'Unmapped tactical units require reconciliation');
 const n=structuredClone(s),target=n.tacticalRecords.links.find(x=>x.id===linkId);
 const outcomes=[];
 for(const m of l.unitMap){
  const u=n.tacticalRecords.units.find(x=>x.id===m.unitId);
  check(u?.status==='linked','Strategic unit no longer linked');
  const live=c.units.find(x=>x.id===m.tacticalUnitId);
  const history=c.battleLinks.filter(b=>b.outcomes?.some(o=>o.campaignUnitId===m.tacticalUnitId)).sort((a,b)=>b.pulse-a.pulse);
  const outcome=history[0]?.outcomes.find(o=>o.campaignUnitId===m.tacticalUnitId);
  check(outcome||live&&live.condition?.destroyed!==true&&live.condition?.derelict!==true,
   'Unrecorded tactical loss requires reconciliation');
  const disposition=outcome?.disposition??'survived';
  check(['survived','withdrawn','captured','destroyed','abandoned','embarked'].includes(disposition),'Unmapped unit outcome');
  if(['survived','withdrawn','captured'].includes(disposition)){
   check(live&&member(s,live.ownerId),'Missing surviving unit');
   u.empireId=member(s,live.ownerId).empireId;u.status='available';
  }else u.status=disposition==='destroyed'?'destroyed':'unavailable';
  outcomes.push({unitId:u.id,empireId:u.empireId,disposition});
 }
 target.status='settled';target.finalRevision=c.revision;
 target.result={reason:c.result.reason,winner:c.result.winner===null?null:member(s,c.result.winner)?.empireId??null,
  battles:structuredClone(battles),outcomes};
 bump(n,s);validateGrandTacticalRecords(n);return n;
}
export function grandTacticalRecordView(s,empireId){
 if(!s.tacticalRecords)return null;
 const t=validateGrandTacticalRecords(s),own=new Set(t.units.filter(u=>u.empireId===empireId).map(u=>u.id));
 return structuredClone({units:t.units.filter(u=>own.has(u.id)),links:t.links.map(l=>({
  id:l.id,campaignId:l.campaignId,systemId:l.systemId,proposer:l.proposer,status:l.status,
  unitMap:l.unitMap.filter(m=>own.has(m.unitId)),...(l.status==='settled'?{result:{reason:l.result.reason,winner:l.result.winner,
   outcomes:l.result.outcomes.filter(o=>own.has(o.unitId))}}:{})
 }))});
}


// Explicit reviewed backfill for links created before roster capture existed.
export function backfillGrandTacticalCrewRoster(s,linkId,roster,authorityRef){
 const t=validateGrandTacticalRecords(s),l=t.links.find(x=>x.id===linkId);
 check(l&&['active','settled'].includes(l.status)&&l.crewRoster===undefined&&
  Array.isArray(roster)&&key(authorityRef),'Crew roster cannot be backfilled');
 const n=structuredClone(s),target=n.tacticalRecords.links.find(x=>x.id===linkId);
 target.crewRoster=structuredClone(roster);target.crewRosterRef=authorityRef;
 bump(n,s);validateGrandTacticalRecords(n);return n;
}
