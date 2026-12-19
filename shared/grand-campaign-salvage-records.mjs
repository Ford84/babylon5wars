// Administrative evidence for externally adjudicated salvage outcomes.
// No recovery procedure, asset creation or unit-condition changes occur here.
import {recordGrandAdministration} from './grand-campaign-administration.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const link=(s,id)=>s.tacticalRecords?.links.find(l=>l.id===id);
export function initialiseGrandSalvageRecords(s){
 check(!s.salvageRecords,'Salvage records already initialised');
 return {...structuredClone(s),salvageRecords:{version:1,cases:[],receipts:[]}};
}
export function validateGrandSalvageRecords(s){
 const r=s.salvageRecords;
 check(r?.version===1&&Array.isArray(r.cases)&&Array.isArray(r.receipts),'Invalid salvage records');
 const ids=new Set(),sources=new Set(),approvedUnits=new Set(),recoveries=new Set(),receipts=new Set();
 for(const c of r.cases){
  const l=link(s,c.linkId),a=s.administration?.cases.find(x=>x.id===c.id);
  const o=l?.result?.outcomes.find(x=>x.unitId===c.unitId),source=JSON.stringify([c.linkId,c.unitId]);
  check(key(c.id)&&!ids.has(c.id)&&!sources.has(source)&&key(c.empireId)&&
   l?.status==='settled'&&nat(c.sourceRevision)&&l.finalRevision===c.sourceRevision&&
   o?.empireId===c.empireId&&o.disposition===c.disposition&&a?.kind==='salvage'&&
   a.unitId===c.unitId&&a.empireId===c.empireId&&key(c.authorityRef)&&
   ['pending','approved','rejected'].includes(c.status)&&
   (c.status==='pending'?c.decisionRef===null&&c.eligibilityRef===null&&c.recoveryRef===null:
    key(c.decisionRef)&&key(c.eligibilityRef)&&(c.status==='approved'?key(c.recoveryRef):c.recoveryRef===null))&&
   a.status===(c.status==='pending'?'open':c.status==='approved'?'closed':'void'),'Invalid salvage case');
  if(c.status==='approved'){
   check(!approvedUnits.has(c.unitId)&&!recoveries.has(c.recoveryRef),'Duplicate salvage attribution');
   approvedUnits.add(c.unitId);recoveries.add(c.recoveryRef);
  }
  ids.add(c.id);sources.add(source);
 }
 for(const x of r.receipts){
  check(key(x.id)&&!receipts.has(x.id)&&typeof x.fingerprint==='string','Invalid salvage receipt');
  receipts.add(x.id);
 }
 return r;
}
export function recordGrandSalvageReview(s,command){
 const r=validateGrandSalvageRecords(s),c=command;
 check(c&&key(c.id)&&key(c.caseId)&&key(c.authorityRef),'Invalid salvage review');
 const fp=JSON.stringify(c),prior=r.receipts.find(x=>x.id===c.id);
 if(prior){check(prior.fingerprint===fp,'Salvage receipt ID reused');return s;}
 let n=structuredClone(s);
 if(c.type==='open'){
  const l=link(s,c.linkId),u=unit(s,c.unitId),o=l?.result?.outcomes.find(x=>x.unitId===c.unitId);
  check(key(c.linkId)&&key(c.unitId)&&key(c.empireId)&&l?.status==='settled'&&u&&!['linked','disposed'].includes(u.status)&&
   u.empireId===c.empireId&&o?.empireId===c.empireId&&
   !r.cases.some(x=>x.id===c.caseId||x.linkId===c.linkId&&x.unitId===c.unitId),
   'Salvage source unavailable or already recorded');
  n=recordGrandAdministration(n,{id:c.id,type:'case-open',authorityRef:c.authorityRef,
   caseId:c.caseId,unitId:c.unitId,empireId:c.empireId,kind:'salvage'});
  n.salvageRecords.cases.push({id:c.caseId,unitId:c.unitId,empireId:c.empireId,linkId:c.linkId,
   sourceRevision:l.finalRevision,disposition:o.disposition,authorityRef:c.authorityRef,
   status:'pending',decisionRef:null,eligibilityRef:null,recoveryRef:null});
 }else if(c.type==='decide'){
  const target=n.salvageRecords.cases.find(x=>x.id===c.caseId);
  check(target?.status==='pending'&&['approved','rejected'].includes(c.decision)&&key(c.eligibilityRef),
   'Reviewed salvage decision required');
  if(c.decision==='approved'){
   const u=unit(s,target.unitId);
   check(u&&!['linked','disposed'].includes(u.status)&&u.empireId===target.empireId&&key(c.recoveryRef)&&
    !r.cases.some(x=>x.status==='approved'&&(x.unitId===target.unitId||x.recoveryRef===c.recoveryRef)),
    'Salvage attribution unavailable or duplicated');
  }else check(c.recoveryRef===undefined||c.recoveryRef===null,'Rejected case cannot attribute salvage');
  n=recordGrandAdministration(n,{id:c.id,type:'case-close',authorityRef:c.authorityRef,
   caseId:c.caseId,status:c.decision==='approved'?'closed':'void'});
  const targetNext=n.salvageRecords.cases.find(x=>x.id===c.caseId);
  targetNext.status=c.decision;targetNext.decisionRef=c.authorityRef;
  targetNext.eligibilityRef=c.eligibilityRef;targetNext.recoveryRef=c.decision==='approved'?c.recoveryRef:null;
 }else throw new RangeError('Unknown salvage review');
 n.salvageRecords.receipts.push({id:c.id,fingerprint:fp});
 n.revision=s.revision+1;validateGrandSalvageRecords(n);return n;
}
export function grandSalvageRecordView(s,empireId){
 if(!s.salvageRecords)return null;
 const r=validateGrandSalvageRecords(s);
 return structuredClone({cases:r.cases.filter(c=>c.empireId===empireId)});
}
