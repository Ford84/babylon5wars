import {check,integer,record,copy} from './campaign-state.mjs';
import {settleLogisticsPulse} from './campaign-logistics.mjs';
import {settleEconomyPulse} from './campaign-economy.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';

const resolved=e=>['declined','resolved'].includes(e.status);
const same=(l,o)=>l?.kind==='system'&&l.systemId===o.systemId&&l.hexId===o.hexId;
const actorFor=(s,slot)=>slot==='alpha'?s.ownerId:s.participants.find(p=>p.id!==s.ownerId)?.id;
const live=u=>u.condition?.destroyed!==true&&u.condition?.derelict!==true;
export function validateProgressionDefinition(p,maxPulses){
 check(record(p)&&Object.keys(p).every(k=>['holdPulses','elimination'].includes(k))&&integer(p.holdPulses,1)&&p.holdPulses<=maxPulses&&typeof p.elimination==='boolean','Invalid victory policy');
 return copy(p);
}
export function initialiseProgression(s){
 if(s.definition.progression)s.progression={evaluatedPulse:0,objectives:s.definition.objectives.map(o=>({slot:o.slot,held:false,streak:0}))};
}
function holds(s,o){
 const owner=actorFor(s,o.slot);
 // A defeated fleet is physically present until its required next move,
 // but does not control the hex. A declined encounter remains contested.
 const occupants=s.taskForces.filter(f=>same(f.location,o)&&!f.retreat&&s.units.some(u=>u.taskForceId===f.id&&live(u)));
 return occupants.some(f=>f.ownerId===owner)&&occupants.every(f=>f.ownerId===owner);
}
function canContinue(s,actor){
 if(s.units.some(u=>u.ownerId===actor&&live(u)))return true;
 // Do not declare elimination while an already ordered reinforcement or
 // commissioned recovery could return a ship to the field.
 if(s.queues.some(q=>q.ownerId===actor&&q.kind==='construction'&&['building','ready'].includes(q.status)))return true;
 return (s.logistics?.losses??[]).some(x=>x.custodianId===actor&&['recommissioning','ready'].includes(x.recoveryStatus));
}
function finish(s,reason,winner){
 check(!s.result&&s.status==='active','Campaign already finalised');
 s.result={reason,winner,pulse:s.pulse};
 s.status='completed';
 s.orders=[];if(s.movement)s.movement.locked=[];
 s.journal.push({type:'campaign-completed',audience:s.participants.map(p=>p.id),message:'Campaign completed at pulse '+s.pulse+' ('+reason+'): '+(winner===null?'draw':winner===s.ownerId?'alpha victory':'beta victory')});
}
export function evaluateCampaign(s){
 if(s.status!=='active'||!s.setup||!integer(s.definition.maxPulses,1))return;
 check((s.movement?.encounters??[]).every(resolved)&&(!s.economy||s.economy.settledPulse===s.pulse)&&(!s.logistics||s.logistics.settledPulse===s.pulse),'Cannot evaluate an unsettled pulse');
 const policy=s.definition.progression;
 // Legacy scenarios retain their early-victory behaviour but receive a
 // terminal result at the existing hard pulse limit rather than deadlock.
 if(!policy&&s.pulse<s.definition.maxPulses)return;
 if(!s.progression)s.progression={evaluatedPulse:Math.max(0,s.pulse-1),objectives:s.definition.objectives.map(o=>({slot:o.slot,held:false,streak:0}))};
 const p=s.progression;
 if(p.evaluatedPulse===s.pulse&&s.pulse!==0){
  // A previous settlement may already have evaluated the final pulse;
  // do not increment any streak again when repairing a stuck save.
  if(s.pulse<s.definition.maxPulses)return;
 }
 if(s.pulse===0)return; // deployment is not a completed pulse
 check(p.evaluatedPulse===s.pulse||p.evaluatedPulse===s.pulse-1,'Victory pulse sequence mismatch');
 if(p.evaluatedPulse!==s.pulse)for(const o of s.definition.objectives){
  const x=p.objectives.find(x=>x.slot===o.slot);
  x.held=holds(s,o);x.streak=x.held?x.streak+1:0;
 }
 p.evaluatedPulse=s.pulse;
 const achieved=p.objectives.filter(x=>x.streak>=(policy?.holdPulses??1));
 if(achieved.length===2){finish(s,'simultaneous-objectives',null);return;}
 if(achieved.length===1){finish(s,'objective',actorFor(s,achieved[0].slot));return;}
 if(policy?.elimination){
  const remaining=s.participants.filter(p=>canContinue(s,p.id));
  if(remaining.length===0){finish(s,'mutual-elimination',null);return;}
  if(remaining.length===1){finish(s,'elimination',remaining[0].id);return;}
 }
 if(s.pulse>=s.definition.maxPulses)finish(s,'pulse-limit',null);
}
// Single boundary for all pulse completion paths, including the final
// declined encounter and authoritative tactical aftermath. Never run while
// any encounter is pending. Existing economy/logistics ledgers are idempotent.
export function settleCampaignPulse(s,rules){
 check(s.status==='active'&&(s.movement?.encounters??[]).every(resolved),'Campaign pulse not ready to settle');
 settleLogisticsPulse(s,rules);settleEconomyPulse(s,rules);
 refreshContacts(s,rules);
 if(!s.setup||!integer(s.definition.maxPulses,1))return;
 if(!s.journal.some(e=>e.type==='pulse-settled'&&e.pulse===s.pulse))s.journal.push({type:'pulse-settled',pulse:s.pulse,audience:s.participants.map(p=>p.id),message:'Campaign pulse '+s.pulse+' fully settled'});
 evaluateCampaign(s);
}
// Explicit repair path for pre-Stage-9 campaigns already at the hard limit.
// No client-provided winner and no additional pulse or income.
export function reduceProgression(s,c,actor,rules){
 check(record(c)&&Object.keys(c).length===1&&c.type==='finalise'&&s.setup?.consent?.some(x=>x.id===actor&&x.accepted),'Invalid finalisation request');
 check(s.status==='active'&&s.pulse===s.definition.maxPulses,'Campaign is not at its final pulse');
 settleCampaignPulse(s,rules);
}
