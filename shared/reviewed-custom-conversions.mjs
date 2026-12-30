// Explicit releases of reviewed custom conversions. Other custom drafts stay disabled.
// Changes to the pinned geometry require a fresh review and updated digest checks.
export function isReleasedCustomConversion(h){
 const p=h?.geometryProvenance;
 return h?.id==='death-four-horsemen-v1-2e-custom'&&h.dataRevision===2&&
  h.source?.classification==='custom'&&
  h.source?.sha256==='f7c950ed75a5e318131b2b98bf9ba569259e9b73a7ee0e549b09e0f0aa047f4d'&&
  h.combatPoints===0&&h.provisionalCombatPoints===true&&h.customRefit?.pointValue==='N/A'&&
  p?.mode==='custom-conversion'&&p.reviewStatus==='reviewed'&&
  p.reviewReference==='docs/death-four-horsemen-geometry-review.json'&&typeof p.reviewedBy==='string'&&p.reviewedBy.length>0&&
  p.routingDigest==='88dc85a51c9ac23f1908885152d58e5dd222926f77c710f1a14e025502e0d1cd'&&
  p.diagramDigest==='999da7f958cab8ea4dae5148a88ac35efe348fcae9bca9241b7d31a3dddf8f2b'&&
  p.mountDigest==='11c0c715b87d439b165a70ec7e07135f9a3f14b9d4205c4931b1ebbdbc035dd9';
}
