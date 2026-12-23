import {openGrandServiceHold} from './grand-campaign-service.mjs';
// Trusted strategic custody decisions for reviewed foreign derelicts.
import {creditGrandDisposal} from './grand-campaign-economy.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(x);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const source=(s,id)=>s.salvageRecords?.cases.find(c=>c.id===id);
const link=(s,id)=>s.tacticalRecords?.links.find(l=>l.id===id);
export function grandRetainedCustodian(s,linkId,unitId,fallback){
 const c=s.custody?.transfers.find(t=>t.linkId===linkId&&t.unitId===unitId&&t.disposition==='retain');
 return c?.recipient??fallback;
}
export function validateGrandCustody(s){
 const d=s.custody;
 check(d?.version===1&&Array.isArray(d.transfers)&&Array.isArray(d.receipts),'Invalid custody');
 const ids=new Set(),sources=new Set(),tugs=new Set(),receipts=new Set();
 for(const t of d.transfers){
  const r=source(s,t.caseId),l=link(s,t.linkId),o=l?.result?.outcomes.find(x=>x.unitId===t.unitId);
  check(key(t.id)&&!ids.has(t.id)&&key(t.unitId)&&!sources.has(JSON.stringify([t.linkId,t.unitId]))&&unit(s,t.unitId)&&
   r?.status==='approved'&&r.unitId===t.unitId&&r.linkId===t.linkId&&r.empireId===t.original&&
   r.disposition==='abandoned'&&l?.status==='settled'&&l.finalRevision===t.sourceRevision&&
   o?.empireId===t.original&&o.disposition==='abandoned'&&
   s.empires.some(e=>e.id===t.recipient)&&t.recipient!==t.original&&
   key(t.authorityRef)&&key(t.tugReceipt)&&!tugs.has(t.tugReceipt)&&
   !s.operations?.jobs.some(j=>j.tugReceipt===t.tugReceipt)&&
   ['retain','sell','discard'].includes(t.disposition)&&nat(t.proceeds100)&&
   (t.disposition==='sell'?t.proceeds100>0:t.proceeds100===0)&&
   (t.disposition==='retain'?key(t.retentionRef):t.retentionRef===null),
   'Invalid custody transfer');
  if(t.disposition==='sell'){
   const p=s.economy.ledger.find(x=>x.id==='disposal:custody_'+t.id);
   check(p&&p.empireId===t.recipient&&p.kind==='income'&&p.resource==='credits'&&
    p.exact100===t.proceeds100,'Missing custody proceeds');
  }
  ids.add(t.id);sources.add(JSON.stringify([t.linkId,t.unitId]));tugs.add(t.tugReceipt);
 }
 for(const r of d.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string','Invalid custody receipt');
  receipts.add(r.id);
 }
 return d;
}
// The adjudicator certifies the recipient, tug completion, disposition and,
// for retention, the recipient's eligibility. No player supplies these terms.
export function adjudicateGrandCustody(s,c){
 check(c&&key(c.id)&&key(c.transferId)&&key(c.authorityRef)&&key(c.caseId)&&
  key(c.recipient)&&key(c.tugReceipt),'Invalid custody decision');
 const d=s.custody?validateGrandCustody(s):{version:1,transfers:[],receipts:[]};
 const fp=JSON.stringify(c),prior=d.receipts.find(r=>r.id===c.id);
 if(prior){check(prior.fingerprint===fp,'Custody decision ID reused');return s;}
 const r=source(s,c.caseId),u=unit(s,r?.unitId),l=link(s,r?.linkId);
 const a=s.operations?.assets.find(x=>x.unitId===u?.id);
 check(s.members.every(m=>m.status==='accepted')&&r?.status==='approved'&&r.disposition==='abandoned'&&
  l?.status==='settled'&&u?.status==='unavailable'&&u.empireId===r.empireId&&
  a?.floatingDerelict&&a.primaryIntact&&a.reactorIntact&&
  s.empires.some(e=>e.id===c.recipient)&&c.recipient!==u.empireId&&
  !d.transfers.some(t=>t.id===c.transferId||t.linkId===l.id&&t.unitId===u.id||t.tugReceipt===c.tugReceipt)&&
  !s.operations.jobs.some(j=>j.tugReceipt===c.tugReceipt)&&
  !s.assetLifecycle.jobs.some(j=>j.unitId===u.id&&j.status!=='cancelled')&&
  !s.tacticalRecords.links.some(x=>['proposed','active'].includes(x.status)&&x.unitMap.some(m=>m.unitId===u.id)),
  'Foreign derelict custody unavailable');
 check(['retain','sell','discard'].includes(c.disposition)&&nat(c.proceeds100)&&
  (c.disposition==='sell'?c.proceeds100>0:c.proceeds100===0)&&
  (c.disposition==='retain'?key(c.retentionRef):c.retentionRef===undefined||c.retentionRef===null),
  'Reviewed disposition required');
 let n=structuredClone(s);
 const original=u.empireId;
 const target=unit(n,u.id);
 if(target.crewId!==null){
  const crew=n.administration?.crews.find(x=>x.id===target.crewId);
  check(!crew||crew.empireId===original,'Crew custody requires reconciliation');
  if(crew)crew.unitId=null;
  target.crewId=null;
 }
 target.empireId=c.recipient;
 target.status=c.disposition==='retain'?'unavailable':'disposed';
 n.operations.assets.find(x=>x.unitId===u.id).floatingDerelict=false;
 if(c.disposition==='sell')n=creditGrandDisposal(n,{id:'custody_'+c.transferId,
  empireId:c.recipient,exact100:c.proceeds100,source:'Custody disposal '+c.transferId});
 n.custody??=structuredClone(d);
 n.custody.transfers.push({id:c.transferId,caseId:r.id,unitId:u.id,linkId:l.id,
  sourceRevision:l.finalRevision,original,recipient:c.recipient,authorityRef:c.authorityRef,
  tugReceipt:c.tugReceipt,disposition:c.disposition,proceeds100:c.proceeds100,retentionRef:c.retentionRef??null});
 if(c.disposition==='retain')openGrandServiceHold(n,{sourceKind:'custody',sourceId:c.transferId,
  unitId:u.id,empireId:c.recipient,linkId:l.id});
 n.custody.receipts.push({id:c.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandCustody(n);return n;
}
export function grandCustodyView(s,empireId){
 if(!s.custody)return null;
 return {transfers:validateGrandCustody(s).transfers.filter(t=>t.original===empireId||t.recipient===empireId)
  .map(t=>({id:t.id,unitId:t.unitId,disposition:t.disposition,
   role:t.recipient===empireId?'recipient':'original',...(t.recipient===empireId&&t.disposition==='sell'?{proceeds100:t.proceeds100}:{})}))};
}
