// Portable structural checks. Import-time digest verification is performed by
// scripts/custom-geometry-digest.mjs.
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=v=>typeof v==='string'&&v.trim().length>0;
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);

// A source-reviewed import can retain explicitly custom geometry. The
// activation registry and build-time fingerprint checks own release approval.
export function hasReviewedCustomGeometry(ship){
 const p=ship?.geometryProvenance,e=ship?.activationEvidence;
 return ship?.source?.classification==='custom'&&p?.mode==='custom-conversion'&&
  p.reviewStatus==='reviewed'&&text(p.reviewReference)&&text(p.reviewedBy)&&
  ship.importContractVersion===2&&e?.approvalMode==='source-reviewed'&&
  e.hullId===ship.id&&e.dataRevision===ship.dataRevision&&
  sha(ship.source.sha256)&&e.sourceSha256===ship.source.sha256&&
  sha(e.recordSha256)&&sha(e.geometryReviewSha256)&&text(e.sourceReview)&&
  sha(e.assets?.schematic)&&sha(e.assets?.editable);
}

export function isCustomGeometryDraftSystem(ship,system){
 const p=ship?.geometryProvenance;
 return ((ship?.selectable===false&&ship?.automaticCombatReady===false)||
   (ship?.selectable===true&&ship?.automaticCombatReady===true&&hasReviewedCustomGeometry(ship)))&&
  p?.mode==='custom-conversion'&&system?.verified===false&&text(system.id)&&
  object(p.systemDigests)&&Object.hasOwn(p.systemDigests,system.id)&&sha(p.systemDigests[system.id]);
}

// Custom draft geometry may be simulated without claiming published verification.
// The activation gate requires a reviewed source receipt for selection.
export function isRuntimeGeometrySystem(ship,system){
 return system?.verified===true||isCustomGeometryDraftSystem(ship,system)&&
  ['draft','reviewed'].includes(ship.geometryProvenance.reviewStatus);
}

export function customGeometryDraftIssues(ship){
 const p=ship?.geometryProvenance;
 if(p===undefined)return [];
 const issues=[],bad=(path,message)=>issues.push({path,message});
 if(!object(p)){bad('geometryProvenance','Expected provenance object');return issues;}
 if(p.mode!=='custom-conversion')bad('geometryProvenance.mode','Expected custom-conversion');
 if(!['draft','reviewed'].includes(p.reviewStatus))bad('geometryProvenance.reviewStatus','Invalid review status');
 if(!text(p.parentId)||p.parentId===ship.id)bad('geometryProvenance.parentId','A distinct parent ID is required');
 for(const k of ['routingDigest','diagramDigest'])if(!sha(p[k]))bad('geometryProvenance.'+k,'SHA-256 digest required');
 if(!text(p.sourceReference))bad('geometryProvenance.sourceReference','Source reference required');
 if(p.reviewStatus==='reviewed'&&(!text(p.reviewReference)||!text(p.reviewedBy)))
  bad('geometryProvenance','Reviewed status requires a review reference and reviewer');
 if((ship.selectable!==false||ship.automaticCombatReady!==false)&&
    !(ship.selectable===true&&ship.automaticCombatReady===true&&hasReviewedCustomGeometry(ship)))
  bad('geometryProvenance','Custom geometry requires an exact source-reviewed activation receipt');
 if(ship.damageDiagram?.verifiedIndividualBoxes!==false||ship.damageDiagram?.verifiedArmour!==false)
  bad('damageDiagram','Custom geometry cannot claim published-source verification');
 const systems=ship.scs?.systems;
 if(!Array.isArray(systems)||!systems.length){bad('scs.systems','Systems required');return issues;}
 if(!object(p.systemDigests)){bad('geometryProvenance.systemDigests','System digests required');return issues;}
 if(systems.some(s=>s?.kind==='weapon')&&ship.weaponMounts?.some(m=>m.arc?.verified===false)&&!sha(p.mountDigest))
  bad('geometryProvenance.mountDigest','Unverified custom arcs require a mount digest');
 const ids=new Set();
 for(let i=0;i<systems.length;i++){
  const s=systems[i],id=s?.id;
  if(!text(id)||ids.has(id)){bad('scs.systems.'+i,'Missing or duplicate system ID');continue;}
  ids.add(id);
  if(!isCustomGeometryDraftSystem(ship,s))bad('scs.systems.'+i+'.verified','Custom systems must be unverified and have a digest');
 }
 for(const id of Object.keys(p.systemDigests))if(!ids.has(id))bad('geometryProvenance.systemDigests.'+id,'Unknown system ID');
 return issues;
}
