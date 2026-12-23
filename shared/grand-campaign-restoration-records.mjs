import {grandRetainedCustodian} from './grand-campaign-custody.mjs';
// Administrative provenance for externally reviewed restoration cases.
// No unit condition, inventory or equipment is modified by this module.
import {recordGrandAdministration} from './grand-campaign-administration.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const link=(s,id)=>s.tacticalRecords?.links.find(l=>l.id===id);
export function initialiseGrandRestorationRecords(s){
 check(!s.restorationRecords,'Restoration records already initialised');
 return {...structuredClone(s),restorationRecords:{version:1,cases:[],receipts:[]}};
}
export function validateGrandRestorationRecords(s){
 const r=s.restorationRecords;
 check(r?.version===1&&Array.isArray(r.cases)&&Array.isArray(r.receipts),'Invalid restoration records');
 const ids=new Set(),sources=new Set(),receipts=new Set();
 for(const c of r.cases){
  const l=link(s,c.linkId),a=s.administration?.cases.find(x=>x.id===c.id);
  const outcome=l?.result?.outcomes.find(x=>x.unitId===c.unitId);
  const source=JSON.stringify([c.linkId,c.unitId]);
  check(key(c.id)&&!ids.has(c.id)&&!sources.has(source)&&key(c.empireId)&&
   l?.status==='settled'&&nat(c.sourceRevision)&&l.finalRevision===c.sourceRevision&&
   outcome&&(outcome.empireId===c.empireId||grandRetainedCustodian(s,c.linkId,c.unitId,outcome.empireId)===c.empireId)&&outcome.disposition===c.disposition&&
   a?.kind==='restoration'&&a.unitId===c.unitId&&a.empireId===c.empireId&&
   key(c.authorityRef)&&['pending','approved','rejected'].includes(c.status)&&
   (c.status==='pending'?c.decisionRef===null&&c.eligibilityRef===null:
    key(c.decisionRef)&&key(c.eligibilityRef))&&
   a.status===(c.status==='pending'?'open':c.status==='approved'?'closed':'void'),
   'Invalid restoration case');
  ids.add(c.id);sources.add(source);
 }
 for(const x of r.receipts){
  check(key(x.id)&&!receipts.has(x.id)&&typeof x.fingerprint==='string','Invalid restoration receipt');
  receipts.add(x.id);
 }
 return r;
}
// Trusted review only. References attest to external review; they are never
// interpreted as instructions or used to change the strategic unit.
export function recordGrandRestorationReview(s,command){
 const r=validateGrandRestorationRecords(s),c=command;
 check(c&&key(c.id)&&key(c.caseId)&&key(c.authorityRef),'Invalid restoration review');
 const fp=JSON.stringify(c),prior=r.receipts.find(x=>x.id===c.id);
 if(prior){check(prior.fingerprint===fp,'Restoration receipt ID reused');return s;}
 let n=structuredClone(s);
 if(c.type==='open'){
  const l=link(s,c.linkId),u=unit(s,c.unitId),o=l?.result?.outcomes.find(x=>x.unitId===c.unitId);
  check(key(c.linkId)&&key(c.unitId)&&key(c.empireId)&&l?.status==='settled'&&
   u&&!['linked','disposed'].includes(u.status)&&u.empireId===c.empireId&&o&&grandRetainedCustodian(s,c.linkId,c.unitId,o.empireId)===c.empireId&&
   !r.cases.some(x=>x.id===c.caseId||x.linkId===c.linkId&&x.unitId===c.unitId),
   'Restoration source unavailable or already recorded');
  n=recordGrandAdministration(n,{id:c.id,type:'case-open',authorityRef:c.authorityRef,
   caseId:c.caseId,unitId:c.unitId,empireId:c.empireId,kind:'restoration'});
  n.restorationRecords.cases.push({id:c.caseId,unitId:c.unitId,empireId:c.empireId,linkId:c.linkId,
   sourceRevision:l.finalRevision,disposition:o.disposition,authorityRef:c.authorityRef,
   status:'pending',decisionRef:null,eligibilityRef:null});
 }else if(c.type==='decide'){
  const target=n.restorationRecords.cases.find(x=>x.id===c.caseId);
  check(target?.status==='pending'&&['approved','rejected'].includes(c.decision)&&key(c.eligibilityRef),
   'Reviewed eligibility decision required');
  if(c.decision==='approved'){
   const u=unit(s,target.unitId);
   check(u&&!['linked','disposed'].includes(u.status)&&u.empireId===target.empireId,'Unit ownership requires review');
  }
  n=recordGrandAdministration(n,{id:c.id,type:'case-close',authorityRef:c.authorityRef,
   caseId:c.caseId,status:c.decision==='approved'?'closed':'void'});
  const updated=n.restorationRecords.cases.find(x=>x.id===c.caseId);
  updated.status=c.decision;updated.decisionRef=c.authorityRef;updated.eligibilityRef=c.eligibilityRef;
 }else throw new RangeError('Unknown restoration review');
 n.restorationRecords.receipts.push({id:c.id,fingerprint:fp});
 n.revision=s.revision+1;validateGrandRestorationRecords(n);return n;
}
export function grandRestorationRecordView(s,empireId){
 if(!s.restorationRecords)return null;
 const r=validateGrandRestorationRecords(s);
 return structuredClone({cases:r.cases.filter(c=>c.empireId===empireId)});
}
