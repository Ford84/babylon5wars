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
// Catalogue identity evidence is supplied by a trusted reviewer. It never
// changes a tactical unit or any of its component state.
function conversionSource(s,unitId,assetRef){
 return s.assetLifecycle?.jobs.findLast(j=>j.unitId===unitId&&j.kind==='conversion'&&j.status==='completed'&&
  s.conversionRecords?.cases.find(c=>c.id===j.caseId)?.targetAssetRef===assetRef);
}
function bindingFor(s,unitId,assetRef){
 const source=conversionSource(s,unitId,assetRef);
 return source&&s.serviceRecords?.bindings?.find(b=>b.unitId===unitId&&b.sourceJobId===source.id&&b.assetRef===assetRef);
}
export function checkGrandCatalogueMapping(s,unitId,live){
 const a=asset(s,unitId);
 if(!a||!conversionSource(s,unitId,a.assetRef))return;
 const b=bindingFor(s,unitId,a.assetRef);
 check(b&&live?.catalogId===b.catalogId&&(live.dataRevision??null)===b.dataRevision,
  'Reviewed target catalogue identity required');
}
// Compare catalogue metadata only. A conflict cannot be resolved by relabelling
// historical evidence, even when both catalogue entries are registered.
export function assessGrandCatalogueIdentity(s,unitId,catalogId,dataRevision){
 const record=s.structures?.records.findLast(r=>r.unitId===unitId);
 if(!key(catalogId)||!(dataRevision==null||Number.isSafeInteger(dataRevision)&&dataRevision>=0))
  return 'invalid-identity';
 if(record&&(record.catalogId!==catalogId||record.dataRevision!==(dataRevision??null)))
  return 'provenance-conflict';
 return 'identity-compatible';
}
// Trusted identity attestation only. Existing structural provenance must
// already match; differing identities require a separate condition review.
export function bindGrandCatalogueIdentity(s,c,profile){
 const d=validateGrandService(s);
 check(c&&key(c.id)&&key(c.reviewId)&&key(c.authorityRef)&&key(c.catalogueRef)&&key(c.catalogId)&&
  profile?.id===c.catalogId&&(profile.dataRevision==null||Number.isSafeInteger(profile.dataRevision)&&profile.dataRevision>=0)&&
  (profile.dataRevision??null)===(c.dataRevision??null),'Verified catalogue identity required');
 const fp=JSON.stringify(c),prior=d.bindingReceipts?.find(r=>r.id===c.id);
 if(prior){check(prior.fingerprint===fp,'Catalogue command ID reused');return s;}
 const r=d.reviews.find(x=>x.id===c.reviewId),a=asset(s,r?.unitId),source=conversionSource(s,r?.unitId,r?.assetRef);
 check(r?.status==='pending'&&source&&a?.assetRef===r.assetRef&&!bindingFor(s,r.unitId,r.assetRef),
  'Conversion catalogue review unavailable');
 check(assessGrandCatalogueIdentity(s,r.unitId,c.catalogId,c.dataRevision)==='identity-compatible',
  'Target structural provenance requires separate review');
 const n=structuredClone(s),next=n.serviceRecords;
 (next.bindings??=[]).push({unitId:r.unitId,assetRef:r.assetRef,sourceJobId:source.id,
  catalogId:c.catalogId,dataRevision:c.dataRevision??null,authorityRef:c.authorityRef,catalogueRef:c.catalogueRef});
 (next.bindingReceipts??=[]).push({id:c.id,fingerprint:fp});
 n.revision=s.revision+1;validateGrandService(n);return n;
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
 const bindings=d.bindings??[],bindingReceipts=d.bindingReceipts??[];
 check(Array.isArray(bindings)&&Array.isArray(bindingReceipts),'Invalid catalogue bindings');
 const bound=new Set(),commands=new Set();
 for(const b of bindings){
  const source=s.assetLifecycle?.jobs.find(j=>j.id===b.sourceJobId&&j.unitId===b.unitId&&j.kind==='conversion'&&j.status==='completed'),
   target=s.conversionRecords?.cases.find(c=>c.id===source?.caseId)?.targetAssetRef,k=JSON.stringify([b.unitId,b.sourceJobId]);
  check(source&&target===b.assetRef&&!bound.has(k)&&key(b.catalogId)&&key(b.authorityRef)&&key(b.catalogueRef)&&
   (b.dataRevision===null||Number.isSafeInteger(b.dataRevision)&&b.dataRevision>=0),'Invalid catalogue binding');bound.add(k);
 }
 for(const r of bindingReceipts){check(key(r.id)&&!commands.has(r.id)&&typeof r.fingerprint==='string','Invalid catalogue receipt');commands.add(r.id);}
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
 const binding=bindingFor(s,u.id,r.assetRef);
 check(!conversionSource(s,u.id,r.assetRef)||binding&&binding.catalogueRef===c.catalogueRef,
  'Reviewed target catalogue identity required');
 const n=structuredClone(s),next=n.serviceRecords.reviews.find(x=>x.id===r.id);
 Object.assign(next,{status:'approved',authorityRef:c.authorityRef,conditionRef:c.conditionRef,eligibilityRef:c.eligibilityRef,catalogueRef:c.catalogueRef});
 unit(n,u.id).status='available';
 n.serviceRecords.receipts.push({id:c.id,fingerprint});n.revision=s.revision+1;
 validateGrandService(n);return n;
}
export function grandServiceView(s,empireId){
 if(!s.serviceRecords)return null;
 return {reviews:validateGrandService(s).reviews.filter(r=>r.empireId===empireId).map(r=>{
  const source=conversionSource(s,r.unitId,r.assetRef);
  return {...structuredClone(r),catalogueIdentity:source?(bindingFor(s,r.unitId,r.assetRef)?'attested':'awaiting-attestation'):'not-required'};
 })};
}
