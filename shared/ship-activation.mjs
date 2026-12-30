import {isReleasedCustomConversion} from './reviewed-custom-conversions.mjs';
import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
import {reviewedShadowCapitalProfile} from './shadow-capital-profile.mjs';
// New imports enable on one source review. Historical v2 evidence remains valid;
// existing hulls without the policy marker retain availability and save IDs.
import {chameleonEquipmentIssues} from './chameleon-sensors.mjs';
import {reviewedShadowPatrolProfile} from './shadow-patrol-profile.mjs';
import {reviewedShadowDestroyerProfile} from './shadow-destroyer-profile.mjs';
import {CSS_PRIVATE_START_ENABLED,RELEASED_CSS_HULL_IDS} from './chameleon-release.mjs';
const text=v=>typeof v==='string'&&v.trim().length>0;
const sha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/i.test(v);
export function activationEvidenceProblems(h){
 if(h.importContractVersion!==2)return [];
 const e=h.activationEvidence,issues=[];
 if(!e||e.hullId!==h.id||e.dataRevision!==h.dataRevision)issues.push('Review evidence must identify the exact hull revision');
 if(!sha(h.source?.sha256)||e?.sourceSha256!==h.source?.sha256||!text(e?.sourceReview))issues.push('Source hash and reviewed SCS reference required');
 if(!sha(e?.recordSha256))issues.push('Reviewed runtime record fingerprint required');
 if(e?.approvalMode==='source-reviewed'){
  // One reviewed SCS import. No separate model or battle approval.
 }else if(e?.approvalMode==='consolidated-merge-gate'){
  if(!text(e.visualReview))issues.push('Explicit visual review required');
  // This is a review declaration, NOT a claim that tests have already passed.
  // The integrated PR gate tests this exact enabled revision before merge.
 }else{
  if(e?.approvalMode!==undefined)issues.push('Unknown approval mode');
  for(const k of ['rulesRegression','battleAcceptance','browserAcceptance'])if(e?.[k]?.result!=='passed'||!text(e[k].reference))issues.push(k+' requires recorded passing evidence');
 }
 if(e?.approvalMode!=='source-reviewed'&&(h.modelDeferred||!h.modelUrl&&!h.mapToken))issues.push('Reviewed model or supported tactical counter required');
 if(!sha(e?.assets?.schematic)||!sha(e?.assets?.editable)||e?.approvalMode!=='source-reviewed'&&h.modelUrl&&!sha(e?.assets?.model))issues.push('Reviewed asset fingerprints required');
 return issues;
}
export function gateImportedActivation(h){
 if(h.geometryProvenance?.mode==='custom-conversion'&&!isReleasedCustomConversion(h)&&(h.selectable||h.automaticCombatReady))
  return {...h,selectable:false,automaticCombatReady:false,completeForAutomaticCombat:false,verification:{...h.verification,readyForCombat:false,activationBlocked:[...(h.verification?.activationBlocked??[]),'Custom conversion geometry requires an independently approved release']}};

 if(h.chameleonSensors!==undefined&&!(CSS_PRIVATE_START_ENABLED&&RELEASED_CSS_HULL_IDS.includes(h.id)&&h.importContractVersion===2&&h.activationEvidence?.approvalMode==='source-reviewed'&&h.sourceMechanics?.some(x=>x.id==='chameleon-sensor-suite')&&!chameleonEquipmentIssues(h).length))return {...h,selectable:false,automaticCombatReady:false,completeForAutomaticCombat:false,verification:{...h.verification,readyForCombat:false,activationBlocked:[...(h.verification?.activationBlocked??[]),'Chameleon Sensors require complete private battle-view and combat-tier integration']}};
 if(h.importContractVersion!==2||!h.selectable&&!h.automaticCombatReady)return h;
 const issues=activationEvidenceProblems(h);
 if(h.shadow!==undefined&&!((reviewedShadowPatrolProfile(h)||reviewedShadowDestroyerProfile(h)||reviewedShadowCapitalProfile(h)||reviewedShadowOutpostProfile(h))&&h.activationEvidence?.approvalMode==='source-reviewed'))issues.push('Shadow hull requires exact accepted source profile and source-reviewed import');
 return issues.length?{...h,selectable:false,automaticCombatReady:false,completeForAutomaticCombat:false,verification:{...h.verification,readyForCombat:false,activationBlocked:issues}}:h;
}
