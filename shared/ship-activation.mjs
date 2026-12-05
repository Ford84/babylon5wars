// Import policy v2: source import is never activation. Existing reviewed hulls
// without the policy marker retain their existing availability and save IDs.
const text=v=>typeof v==='string'&&v.trim().length>0;
const sha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/i.test(v);
export function activationEvidenceProblems(h){
 if(h.importContractVersion!==2)return [];
 const e=h.activationEvidence,issues=[];
 if(!e||e.hullId!==h.id||e.dataRevision!==h.dataRevision)issues.push('Review evidence must identify the exact hull revision');
 if(!sha(h.source?.sha256)||e?.sourceSha256!==h.source?.sha256||!text(e?.sourceReview))issues.push('Source hash and reviewed SCS reference required');
 if(!sha(e?.recordSha256))issues.push('Reviewed runtime record fingerprint required');
 for(const k of ['rulesRegression','battleAcceptance','browserAcceptance'])if(e?.[k]?.result!=='passed'||!text(e[k].reference))issues.push(k+' requires recorded passing evidence');
 if(h.modelDeferred||!h.modelUrl&&!h.mapToken)issues.push('Reviewed model or supported tactical counter required');
 if(!sha(e?.assets?.schematic)||!sha(e?.assets?.editable)||h.modelUrl&&!sha(e?.assets?.model))issues.push('Reviewed asset fingerprints required');
 return issues;
}
export function gateImportedActivation(h){
 if(h.importContractVersion!==2||!h.selectable&&!h.automaticCombatReady)return h;
 const issues=activationEvidenceProblems(h);
 return issues.length?{...h,selectable:false,automaticCombatReady:false,completeForAutomaticCombat:false,verification:{...h.verification,readyForCombat:false,activationBlocked:issues}}:h;
}
