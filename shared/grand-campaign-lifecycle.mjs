// Strategic custody and accounting only. Physical work and equipment state are
// outside this adapter. All terms and completion certificates are trusted inputs.
import {chargeGrandResource,creditGrandDisposal} from './grand-campaign-economy.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const kinds=['restoration','conversion','salvage'];
const records=(s,k)=>s[k+'Records']?.cases??[];
const unit=(s,id)=>s.tacticalRecords?.units.find(x=>x.id===id);
function source(s,kind,id){
 const c=records(s,kind).find(x=>x.id===id);
 check(c?.status==='approved','Approved case required');
 return c;
}
function termsValid(kind,t){
 return t&&key(t.authorityRef)&&nat(t.turns)&&t.turns>=1&&Array.isArray(t.costs)&&
  t.costs.length<=5&&new Set(t.costs.map(x=>x.resource)).size===t.costs.length&&
  t.costs.every(x=>['credits','ore','haOre','food','maintenance'].includes(x.resource)&&nat(x.exact100)&&x.exact100>0)&&
  (kind==='salvage'?['sell','discard','recover'].includes(t.disposition)&&nat(t.proceeds100)&&
   (t.disposition==='sell'?t.proceeds100>0:t.proceeds100===0):t.disposition===undefined&&t.proceeds100===undefined);
}
export function validateGrandLifecycle(s){
 const d=s.assetLifecycle;
 check(d?.version===1&&Array.isArray(d.jobs)&&Array.isArray(d.receipts),'Invalid asset lifecycle');
 const ids=new Set(),cases=new Set(),active=new Set(),disposed=new Set(),receipts=new Set();
 for(const j of d.jobs){
  const c=source(s,j.kind,j.caseId),u=unit(s,j.unitId),k=j.kind+':'+j.caseId;
  check(kinds.includes(j.kind)&&key(j.id)&&!ids.has(j.id)&&!cases.has(k)&&u&&
   c.unitId===j.unitId&&c.empireId===j.empireId&&c.sourceRevision===j.sourceRevision&&
   termsValid(j.kind,j.terms)&&nat(j.startTurn)&&nat(j.dueTurn)&&j.dueTurn===j.startTurn+j.terms.turns&&
   key(j.authorityRef)&&j.previousStatus===(j.kind==='conversion'?'available':'unavailable')&&
   ['active','completed','cancelled'].includes(j.status)&&
   (j.status==='active'?j.certificate===null:key(j.certificate)),'Invalid lifecycle job');
  for(const [i,cost] of j.terms.costs.entries()){
   const x=s.economy.expenses.find(e=>e.id==='life_'+j.id+'_'+i);
   check(x&&x.empireId===j.empireId&&x.resource===cost.resource&&x.exact100===cost.exact100&&x.source==='Lifecycle '+j.id,'Missing lifecycle expense');
  }
  if(j.status==='active'){check(!active.has(j.unitId)&&u.status==='unavailable','Concurrent asset jobs');active.add(j.unitId);}
  if(j.status==='completed'&&j.kind==='salvage'&&j.terms.disposition==='sell'){
   const x=s.economy.ledger.find(e=>e.id==='disposal:life_'+j.id);
   check(x&&x.empireId===j.empireId&&x.resource==='credits'&&x.kind==='income'&&
    x.exact100===j.terms.proceeds100,'Missing disposal proceeds');
  }
  if(j.status==='completed'&&j.kind==='salvage'){check(!disposed.has(j.unitId),'Duplicate disposal');disposed.add(j.unitId);}
  ids.add(j.id);cases.add(k);
 }
 for(const r of d.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string','Invalid lifecycle receipt');receipts.add(r.id);
 }
 return d;
}
function eligible(s,j,starting=false){
 const u=unit(s,j.unitId),c=source(s,j.kind,j.caseId);
 check(u&&u.empireId===j.empireId&&c.unitId===u.id&&u.status===(starting&&j.kind==='conversion'?'available':'unavailable'),
  'Asset availability requires reconciliation');
 if(j.kind==='conversion')check(!u.assetRef||u.assetRef===c.sourceAssetRef,'Asset classification changed');
 if(j.kind==='salvage')check(c.disposition==='abandoned','Only a reviewed derelict can be disposed');
 return {u,c};
}
// Trusted server boundary. Starting reserves an unavailable asset and charges
// the approved costs. Cancellation retains charges and requires a certificate.
export function recordGrandLifecycle(s,command){
 const c=command;
 check(c&&key(c.id)&&key(c.authorityRef)&&['start','complete','cancel'].includes(c.type),'Invalid lifecycle command');
 const d=s.assetLifecycle?validateGrandLifecycle(s):{version:1,jobs:[],receipts:[]};
 const fp=JSON.stringify(c),prior=d.receipts.find(x=>x.id===c.id);
 if(prior){check(prior.fingerprint===fp,'Lifecycle command ID reused');return s;}
 check(s.members.every(m=>m.status==='accepted')&&s.economy,'Active campaign required');
 let n=structuredClone(s);n.assetLifecycle??=structuredClone(d);
 if(c.type==='start'){
  check(key(c.jobId)&&key(c.caseId)&&kinds.includes(c.kind)&&termsValid(c.kind,c.terms)&&
   !d.jobs.some(j=>j.id===c.jobId||j.kind===c.kind&&j.caseId===c.caseId),'Duplicate or invalid job');
  const review=source(s,c.kind,c.caseId);
  const j={id:c.jobId,kind:c.kind,caseId:c.caseId,unitId:review.unitId,empireId:review.empireId,
   sourceRevision:review.sourceRevision,terms:structuredClone(c.terms),startTurn:s.economy.turn,
   dueTurn:s.economy.turn+c.terms.turns,status:'active',certificate:null,authorityRef:c.authorityRef,
   previousStatus:unit(s,review.unitId)?.status};
  check(nat(j.dueTurn)&&!d.jobs.some(x=>x.unitId===j.unitId&&(x.status==='active'||x.status==='completed'&&x.kind==='salvage'&&x.terms.disposition!=='recover')),
   'Asset already reserved or disposed');
  check(!s.tacticalRecords.links.some(l=>['proposed','active'].includes(l.status)&&
   l.unitMap.some(m=>m.unitId===j.unitId)),'Asset has a pending tactical link');
  eligible(n,j,true);
  unit(n,j.unitId).status='unavailable';
  for(const [i,cost] of j.terms.costs.entries()){
   const id='life_'+j.id+'_'+i;
   check(id.length<=128&&!n.economy.expenses.some(x=>x.id===id),'Lifecycle expense ID reused');
   n=chargeGrandResource(n,{id,empireId:j.empireId,...cost,source:'Lifecycle '+j.id});
  }
  n.assetLifecycle.jobs.push(j);
 }else{
  check(key(c.jobId),'Invalid job');
  const j=n.assetLifecycle.jobs.find(x=>x.id===c.jobId);
  check(j?.status==='active','Job is not active');
  const {u,c:review}=eligible(n,j);
  if(c.type==='complete'){
   check(n.economy.turn>=j.dueTurn,'Job is not due');
   if(j.kind==='salvage'){
    if(j.terms.disposition==='sell'){
     const id='life_'+j.id;
     check(id.length<=128&&!n.economy.ledger.some(x=>x.id==='disposal:'+id),'Disposal receipt reused');
     n=creditGrandDisposal(n,{id,empireId:j.empireId,exact100:j.terms.proceeds100,source:'Disposal '+j.id});
    }
    unit(n,j.unitId).status=j.terms.disposition==='recover'?'unavailable':'disposed';
   }else{
    if(j.kind==='conversion')unit(n,j.unitId).assetRef=review.targetAssetRef;
    unit(n,j.unitId).status='available';
   }
   n.assetLifecycle.jobs.find(x=>x.id===j.id).status='completed';
  }else {j.status='cancelled';u.status=j.previousStatus;}
  n.assetLifecycle.jobs.find(x=>x.id===j.id).certificate=c.authorityRef;
 }
 n.assetLifecycle.receipts.push({id:c.id,fingerprint:fp});
 n.revision=s.revision+1;validateGrandLifecycle(n);return n;
}
export function grandLifecycleView(s,empireId){
 if(!s.assetLifecycle)return null;
 return structuredClone({jobs:validateGrandLifecycle(s).jobs.filter(j=>j.empireId===empireId)
  .map(j=>({...j,awaitingCertificate:j.status==='active'&&s.economy.turn>=j.dueTurn}))});
}
