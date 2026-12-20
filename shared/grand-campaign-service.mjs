// Strategic service certification. The certificate is an external reviewed
// decision; this module never changes tactical condition or equipment.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const asset=(s,id)=>s.operations?.assets.find(a=>a.unitId===id);
const link=(s,id)=>s.tacticalRecords?.links.find(l=>l.id===id);
export function grandVariantEligibility(s,unitId,sourceRef,targetRef,relationshipRef){
 const a=asset(s,unitId);
 return !!(a&&key(sourceRef)&&key(targetRef)&&key(relationshipRef)&&sourceRef!==targetRef&&
  a.assetRef===sourceRef&&(a.variantSourceRef??a.assetRef)===sourceRef&&
  a.variants.filter(v=>v.targetRef===targetRef&&v.relationshipRef===relationshipRef).length===1);
}
function origin(s,r){
 if(r.sourceKind==='job'){
  const j=s.assetLifecycle?.jobs.find(x=>x.id===r.sourceId);
  const review=j&&s[j.kind+'Records']?.cases.find(c=>c.id===j.caseId);
  check(j?.status==='completed'&&j.unitId===r.unitId&&j.empireId===r.empireId&&
   (j.kind!=='salvage'||j.terms.disposition==='recover')&&review?.linkId===r.linkId,'Invalid service job source');
 }else{
  const t=s.custody?.transfers.find(x=>x.id===r.sourceId);
  check(r.sourceKind==='custody'&&t?.disposition==='retain'&&t.unitId===r.unitId&&
   t.recipient===r.empireId&&t.linkId===r.linkId,'Invalid service custody source');
 }
 const l=link(s,r.linkId);
 check(l?.status==='settled'&&l.finalRevision===r.sourceRevision,'Invalid service evidence');
}
export function validateGrandService(s){
 const d=s.serviceRecords;
 check(d?.version===1&&Array.isArray(d.reviews)&&Array.isArray(d.receipts),'Invalid service records');
 const ids=new Set(),pending=new Set(),receipts=new Set();
 for(const r of d.reviews){
  check(key(r.id)&&!ids.has(r.id)&&key(r.unitId)&&key(r.assetRef)&&key(r.empireId)&&
   ['pending','approved','superseded'].includes(r.status)&&
   (r.status==='approved'?key(r.authorityRef)&&key(r.conditionRef)&&key(r.eligibilityRef)&&key(r.catalogueRef):
    r.authorityRef===null&&r.conditionRef===null&&r.eligibilityRef===null&&r.catalogueRef===null),'Invalid service review');
  origin(s,r);
  if(r.status==='pending'){
   const u=unit(s,r.unitId);
   check(!pending.has(r.unitId)&&u?.empireId===r.empireId&&u.status==='unavailable','Invalid service hold');
   pending.add(r.unitId);
  }
  ids.add(r.id);
 }
 for(const r of d.receipts){check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string','Invalid service receipt');receipts.add(r.id);}
 return d;
}
// Internal scheduling boundary. The caller has already completed the source
// job or custody transfer in the same strategic transaction.
export function openGrandServiceHold(s,{sourceKind,sourceId,unitId,empireId,linkId}){
 const u=unit(s,unitId),a=asset(s,unitId),l=link(s,linkId),id='service_'+sourceKind+'_'+sourceId;
 check(key(id)&&u?.empireId===empireId&&a&&l?.status==='settled','Service source unavailable');
 s.serviceRecords??={version:1,reviews:[],receipts:[]};
 check(!s.serviceRecords.reviews.some(r=>r.id===id),'Service source already recorded');
 for(const r of s.serviceRecords.reviews)if(r.unitId===unitId&&r.status==='pending')r.status='superseded';
 u.status='unavailable';
 s.serviceRecords.reviews.push({id,unitId,empireId,assetRef:a.assetRef,sourceKind,sourceId,linkId,
  sourceRevision:l.finalRevision,status:'pending',authorityRef:null,conditionRef:null,eligibilityRef:null,catalogueRef:null});
 validateGrandService(s);
}
// Trusted certification only. Structural completion is necessary, but does
// not establish whole-ship readiness. The external certificate is required.
export function approveGrandService(s,c){
 const d=validateGrandService(s);
 check(c&&key(c.id)&&key(c.reviewId)&&key(c.authorityRef)&&key(c.conditionRef)&&key(c.eligibilityRef)&&key(c.catalogueRef),
  'Reviewed service certificate required');
 const fingerprint=JSON.stringify(c),prior=d.receipts.find(r=>r.id===c.id);
 if(prior){check(prior.fingerprint===fingerprint,'Service command ID reused');return s;}
 const r=d.reviews.find(x=>x.id===c.reviewId),u=unit(s,r?.unitId),a=asset(s,r?.unitId);
 check(r?.status==='pending'&&u?.empireId===r.empireId&&u.status==='unavailable'&&
  a?.assetRef===r.assetRef&&a.structuralBlocks===0&&(!u.assetRef||u.assetRef===r.assetRef)&&
  !s.assetLifecycle.jobs.some(j=>j.unitId===u.id&&j.status==='active')&&
  !s.tacticalRecords.links.some(l=>['proposed','active'].includes(l.status)&&l.unitMap.some(m=>m.unitId===u.id)),
  'Asset is not eligible for return to service');
 const n=structuredClone(s),next=n.serviceRecords.reviews.find(x=>x.id===r.id);
 Object.assign(next,{status:'approved',authorityRef:c.authorityRef,conditionRef:c.conditionRef,eligibilityRef:c.eligibilityRef,catalogueRef:c.catalogueRef});
 unit(n,u.id).status='available';
 n.serviceRecords.receipts.push({id:c.id,fingerprint});n.revision=s.revision+1;
 validateGrandService(n);return n;
}
export function grandServiceView(s,empireId){
 if(!s.serviceRecords)return null;
 return {reviews:structuredClone(validateGrandService(s).reviews.filter(r=>r.empireId===empireId))};
}
