import {grandVariantEligibility,openGrandServiceHold} from './grand-campaign-service.mjs';
import {grandStructuralBlocks,applyGrandStructuralWork} from './grand-campaign-structures.mjs';
// Strategic facility scheduling. Tactical condition and catalogue changes remain
// the responsibility of their authoritative adapters.
import {recordGrandLifecycle,validateGrandLifecycle} from './grand-campaign-lifecycle.mjs';
import {chargeGrandResource} from './grand-campaign-economy.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(x);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const facility=(s,id)=>s.operations?.facilities.find(f=>f.id===id);
const asset=(s,id)=>s.operations?.assets.find(a=>a.unitId===id);
const review=(s,kind,id)=>s[kind+'Records']?.cases.find(c=>c.id===id);
const active=j=>j.status==='working';
export function initialiseGrandOperations(s,definition){
 check(!s.operations&&s.economy&&s.tacticalRecords&&definition&&Array.isArray(definition.facilities)&&
  Array.isArray(definition.assets),'Operational definition required');
 const n=structuredClone(s);
 n.assetLifecycle??={version:1,jobs:[],receipts:[]};
 n.operations={version:1,turn:s.economy.turn,facilities:structuredClone(definition.facilities),
  assets:structuredClone(definition.assets),points:Object.fromEntries(s.empires.map(e=>[e.id,0])),jobs:[],receipts:[]};
 for(const a of n.operations.assets)a.variantSourceRef??=a.assetRef;
 n.revision++;validateGrandOperations(n);return n;
}
export function validateGrandOperations(s){
 const o=s.operations;
 check(o?.version===1&&nat(o.turn)&&o.turn===s.economy?.turn&&Array.isArray(o.facilities)&&
  Array.isArray(o.assets)&&Array.isArray(o.jobs)&&Array.isArray(o.receipts),'Invalid operations');
 const empires=new Set(s.empires.map(e=>e.id)),fs=new Set(),as=new Set(),js=new Set(),rs=new Set();
 check(Object.keys(o.points).length===empires.size&&[...empires].every(e=>nat(o.points[e])),'Invalid repair stock');
 for(const f of o.facilities){
  check(key(f.id)&&!fs.has(f.id)&&empires.has(f.empireId)&&s.systems.some(x=>x.id===f.systemId)&&
   ['shipyard','drydock','base','factory'].includes(f.kind)&&Array.isArray(f.classes)&&
   f.classes.every(key)&&new Set(f.classes).size===f.classes.length,'Invalid operational facility');fs.add(f.id);
 }
 for(const a of o.assets){
  check(key(a.unitId)&&!as.has(a.unitId)&&unit(s,a.unitId)&&key(a.shipClass)&&nat(a.structuralBlocks)&&
   nat(a.constructionTurns)&&a.constructionTurns>0&&key(a.evidenceRef)&&Array.isArray(a.variants)&&
   a.variants.every(v=>key(v.targetRef)&&key(v.relationshipRef))&&key(a.assetRef)&&
   (a.variantSourceRef===undefined||key(a.variantSourceRef))&&
   typeof a.primaryIntact==='boolean'&&typeof a.reactorIntact==='boolean'&&typeof a.floatingDerelict==='boolean','Invalid strategic asset profile');as.add(a.unitId);
  const blocks=grandStructuralBlocks(s,a.unitId);
  check(blocks===undefined||blocks===a.structuralBlocks,'Structural stock differs from tactical evidence');
 }
 for(const j of o.jobs){
  const life=s.assetLifecycle.jobs.find(x=>x.id===j.id);
  check(key(j.id)&&!js.has(j.id)&&life&&['restoration','conversion','salvage'].includes(life.kind)&&
   nat(j.total)&&j.total>0&&nat(j.remaining)&&j.remaining<=j.total&&nat(j.rate)&&j.rate>0&&
   ['working','completed','cancelled'].includes(j.status)&&
   (j.status==='working'?life.status==='active':life.status===j.status)&&
   (life.kind==='salvage'?j.facilityId===null:fs.has(j.facilityId))&&
   (life.kind!=='conversion'||j.variant===undefined||j.variant&&j.variant.sourceRef===s.conversionRecords.cases.find(c=>c.id===life.caseId)?.sourceAssetRef&&
    j.variant.targetRef===s.conversionRecords.cases.find(c=>c.id===life.caseId)?.targetAssetRef&&key(j.variant.relationshipRef)),
   'Invalid operational job');
  js.add(j.id);
 }
 for(const r of o.receipts){check(key(r.id)&&!rs.has(r.id)&&typeof r.fingerprint==='string','Invalid operation receipt');rs.add(r.id);}
 return o;
}
function owned(s,id,empireId,kinds,shipClass){
 const f=facility(s,id);
 check(f&&f.empireId===empireId&&kinds.includes(f.kind)&&
  s.systems.some(x=>x.id===f.systemId&&x.ownerEmpireId===empireId)&&
  (!shipClass||f.classes.includes(shipClass)),'Facility unavailable or incompatible');return f;
}
function begin(s,c){
 const o=validateGrandOperations(s);
 check(c&&key(c.id)&&key(c.authorityRef),'Invalid operational command');
 const fingerprint=JSON.stringify(c),prior=o.receipts.find(r=>r.id===c.id);
 if(prior){check(prior.fingerprint===fingerprint,'Operational command ID reused');return false;}
 return fingerprint;
}
// Trusted factory purchase. The source prices one repair point at one credit
// and one ore. Purchase is immediate under this scenario convention.
export function buyGrandRepairPoints(s,c){
 const fp=begin(s,c);if(fp===false)return s;
 check(nat(c.points)&&c.points>0&&Number.isSafeInteger(c.points*100),'Invalid point quantity');
 owned(s,c.facilityId,c.empireId,['factory']);
 let n=s;
 for(const resource of ['credits','ore'])
  n=chargeGrandResource(n,{id:'points_'+c.id+'_'+resource,empireId:c.empireId,resource,
   exact100:c.points*100,source:'Repair point production '+c.id});
 n=structuredClone(n);n.operations.points[c.empireId]+=c.points;
 check(nat(n.operations.points[c.empireId]),'Repair stock overflow');
 n.operations.receipts.push({id:c.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandOperations(n);return n;
}
export function startGrandOperation(s,c){
 const fp=begin(s,c);if(fp===false)return s;
 check(['restoration','conversion','salvage'].includes(c.kind)&&key(c.caseId)&&key(c.jobId),'Invalid operational order');
 const r=review(s,c.kind,c.caseId),a=asset(s,r?.unitId);
 check(r?.status==='approved'&&a,'Approved case and verified asset profile required');
 let total,rate,facilityId=null,disposition,proceeds100;
 if(c.kind==='restoration'){
  const f=owned(s,c.facilityId,r.empireId,['shipyard','base'],a.shipClass);
  check(a.structuralBlocks>0&&s.operations.points[r.empireId]>=a.structuralBlocks,'Insufficient repair points or no structural work');
  facilityId=f.id;total=a.structuralBlocks;rate=f.kind==='shipyard'?50:20;
 }else if(c.kind==='conversion'){
  const f=owned(s,c.facilityId,r.empireId,['shipyard','drydock'],a.shipClass);
  check(c.targetRef===r.targetAssetRef&&grandVariantEligibility(s,r.unitId,r.sourceAssetRef,c.targetRef,c.relationshipRef),'Verified variant relationship required');
  facilityId=f.id;total=Math.max(1,Math.ceil(a.constructionTurns/2))*4;rate=1;
 }else{
  check(a.floatingDerelict&&a.primaryIntact&&a.reactorIntact&&['recover','sell','discard'].includes(c.disposition)&&
   (c.disposition==='sell'?nat(c.proceeds100)&&c.proceeds100>0:c.proceeds100===0)&&key(c.tugReceipt),
   'Reviewed salvage disposition and tug receipt required');
  check(!s.operations.jobs.some(j=>j.tugReceipt===c.tugReceipt)&&
   !s.custody?.transfers.some(t=>t.tugReceipt===c.tugReceipt),'Tug receipt reused');
  disposition=c.disposition;proceeds100=c.proceeds100;total=1;rate=1;
 }
 const terms={authorityRef:c.authorityRef,turns:Math.max(1,Math.ceil(total/(rate*4))),costs:[],
  ...(c.kind==='salvage'?{disposition,proceeds100}:{})};
 let n=recordGrandLifecycle(s,{id:'opstart_'+c.id,type:'start',jobId:c.jobId,kind:c.kind,
  caseId:c.caseId,authorityRef:c.authorityRef,terms});
 n=structuredClone(n);
 if(c.kind==='restoration')n.operations.points[r.empireId]-=total;
 n.operations.jobs.push({id:c.jobId,facilityId,total,remaining:total,rate,status:'working',
  ...(c.kind==='salvage'?{tugReceipt:c.tugReceipt}:{}),
  ...(c.kind==='conversion'?{variant:{sourceRef:r.sourceAssetRef,targetRef:r.targetAssetRef,relationshipRef:c.relationshipRef}}:{})});
 n.operations.receipts.push({id:c.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandOperations(n);return n;
}
export function cancelGrandOperation(s,c){
 const fp=begin(s,c);if(fp===false)return s;
 const j=s.operations.jobs.find(x=>x.id===c.jobId);
 check(j&&active(j),'Operational job unavailable');
 const life=s.assetLifecycle.jobs.find(x=>x.id===j.id);
 let n=recordGrandLifecycle(s,{id:'opcancel_'+c.id,type:'cancel',jobId:j.id,authorityRef:c.authorityRef});
 n=structuredClone(n);n.operations.jobs.find(x=>x.id===j.id).status='cancelled';
 if(life.kind==='restoration')n.operations.points[life.empireId]+=j.remaining;
 n.operations.receipts.push({id:c.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandOperations(n);return n;
}
// Called after strategic upkeep. Four certified tactical slots are represented
// by each strategic boundary. A facility handles one job at a time.
export function advanceGrandOperations(s,turn){
 const o=s.operations;
 check(o?.version===1&&turn===s.economy.turn&&turn===o.turn+1,'Operational turns must be consecutive');
 let n=structuredClone(s);
 const finished=new Set();
 // Allocate each of the four tactical slots in insertion order. A facility
 // can serve the next queued job in a later slot of the same strategic turn.
 for(let slot=0;slot<4;slot++){
  const occupied=new Set();
  for(const j of n.operations.jobs.filter(active)){
   if(finished.has(j.id))continue;
   const life=n.assetLifecycle.jobs.find(x=>x.id===j.id);
   if(life.kind==='conversion'&&(!j.variant||!grandVariantEligibility(n,life.unitId,j.variant.sourceRef,j.variant.targetRef,j.variant.relationshipRef)))continue;
   if(j.facilityId){
    const f=facility(n,j.facilityId);
    if(occupied.has(f.id)||!n.systems.some(x=>x.id===f.systemId&&x.ownerEmpireId===f.empireId))continue;
    occupied.add(f.id);
   }
   const before=j.remaining;
   j.remaining=Math.max(0,j.remaining-j.rate);
   if(life.kind==='restoration'){
    applyGrandStructuralWork(n,life.unitId,before-j.remaining);
    asset(n,life.unitId).structuralBlocks-=before-j.remaining;
   }
   if(j.remaining===0)finished.add(j.id);
  }
 }
 for(const id of finished){
  const life=n.assetLifecycle.jobs.find(x=>x.id===id);
  if(turn<life.dueTurn)continue;
  n=recordGrandLifecycle(n,{id:'opdone_'+id,type:'complete',jobId:id,authorityRef:'scheduler'});
  n.operations.jobs.find(x=>x.id===id).status='completed';
  if(life.kind==='conversion')asset(n,life.unitId).assetRef=unit(n,life.unitId).assetRef;
  if(life.kind!=='salvage'||life.terms.disposition==='recover'){
   const review=n[life.kind+'Records'].cases.find(c=>c.id===life.caseId);
   openGrandServiceHold(n,{sourceKind:'job',sourceId:id,unitId:life.unitId,empireId:life.empireId,linkId:review.linkId});
  }
 }
 n.operations.turn=turn;validateGrandOperations(n);return n;
}
export function grandOperationsView(s,empireId){
 if(!s.operations)return null;
 const o=validateGrandOperations(s),jobs=o.jobs.filter(j=>s.assetLifecycle.jobs.find(x=>x.id===j.id)?.empireId===empireId);
 return structuredClone({turn:o.turn,points:o.points[empireId],assets:o.assets.filter(a=>unit(s,a.unitId)?.empireId===empireId)
  .map(({unitId,shipClass,structuralBlocks,assetRef})=>({unitId,shipClass,structuralBlocks,assetRef})),facilities:o.facilities.filter(f=>f.empireId===empireId),jobs});
}

// Trusted backfill for an in-progress conversion created before variant
// provenance was recorded. Work stays paused until the relationship is reviewed.
export function reconcileGrandVariantJob(s,c){
 const fp=begin(s,c);if(fp===false)return s;
 const j=s.operations.jobs.find(x=>x.id===c.jobId),life=s.assetLifecycle.jobs.find(x=>x.id===c.jobId);
 const r=life&&review(s,'conversion',life.caseId);
 check(j&&active(j)&&j.variant===undefined&&life?.kind==='conversion'&&r&&
  grandVariantEligibility(s,life.unitId,r.sourceAssetRef,r.targetAssetRef,c.relationshipRef),
  'Reviewed variant backfill required');
 const n=structuredClone(s);
 n.operations.jobs.find(x=>x.id===j.id).variant={sourceRef:r.sourceAssetRef,targetRef:r.targetAssetRef,
  relationshipRef:c.relationshipRef};
 n.operations.receipts.push({id:c.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandOperations(n);return n;
}
