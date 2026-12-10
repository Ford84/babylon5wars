// Availability is independent of ship data. Legacy exceptions are frozen to the
// reviewed pre-migration inventory, not inferred from runtime flags.
import {planetKillerSourceIdentity} from './planet-killer-source-layout.mjs';
import manifest from './ship-activations.json' with {type:'json'};
import evidence from './ship-acceptance-evidence.json' with {type:'json'};
import {gateImportedActivation} from './ship-activation.mjs';
export const LEGACY_IMPORTED_IDS=Object.freeze(["centauri-centurion-v2-2e-sf","centauri-covran-v2-2e-sf","centauri-maximus-v2-2e-sf","centauri-altarian-v2-2e-sf","centauri-altarian-magnus-v2-2e-sf","centauri-darkner-v2-2e-sf","centauri-darmoti-v2-2e-sf","centauri-elutarian-v2-2e-sf","centauri-haven-v2-2e-sf","centauri-kutai-v2-2e-sf","centauri-octurion-v2-2e-sf","centauri-sulust-v2-2e-sf","centauri-vasachi-v2-2e-sf","centauri-kendari-v3-2e-wcr","centauri-kendari-v3-2e-wcr-1966","centauri-ventrus-v1-2e-v6","centauri-ventrus-v1-2e-v6-2007","centauri-amar-v2-2e-sf","centauri-balvarin-v2-2e-sf","centauri-balvarix-v2-2e-sf","centauri-decurion-v2-2e-sf"]);
export const CORE_APPROVED_IDS=Object.freeze(["centauri-vorchan-v3-2e-sf","centauri-vorchar-v2-2e-sf","centauri-mograth-v2-2e-sf","centauri-mogratti-v2-2e-sf","centauri-primus-v3-2e-sf","centauri-secundus-v2-2e-sf","civilian-passenger-liner-v1-2e-rpp","centauri-demos-v3-2e-sf","minbari-white-star-v3-2e-sf","minbari-white-star-command-v2-2e-sf","minbari-white-star-scout-v15-r1","centauri-primus-varla-prido","centauri-mograth-churio"]);
export const APPROVED_IMPORTED_IDS=Object.freeze([...LEGACY_IMPORTED_IDS,...manifest.enabled]);
export const EXPECTED_PLAYABLE_IDS=Object.freeze([...CORE_APPROVED_IDS,...APPROVED_IMPORTED_IDS.filter(id=>id!=='vorlon-planet-killer-v2-2e-sf')].sort());
export const activationManifest=manifest;
export const acceptanceEvidence=evidence;
export function projectImportedActivation(h,{activations=manifest,reviewed=evidence}={}){
 if(LEGACY_IMPORTED_IDS.includes(h.id)&&h.importContractVersion!==2)return h;
 const enabled=activations.version===1&&Array.isArray(activations.enabled)&&activations.enabled.includes(h.id);
 const approval=reviewed.version===1&&Object.hasOwn(reviewed.records??{},h.id)?reviewed.records[h.id]:undefined;
 const {activationEvidence:ignored,...raw}=h;
 const ready=enabled&&h.importContractVersion===2;
 const next={...raw,selectable:ready&&!(planetKillerSourceIdentity(raw)&&raw.scenarioOnly===true),automaticCombatReady:ready,...(!ready&&Object.hasOwn(raw,'completeForAutomaticCombat')?{completeForAutomaticCombat:false}:{}),...(approval?{activationEvidence:approval}:{}),verification:{...raw.verification,readyForCombat:ready,...(ready?{sourceReviewed:true}:{})}};
 return gateImportedActivation(next);
}
export function registryProblems(definitions,{activations=manifest,reviewed=evidence}={}){
 const issues=[],byId=new Map(definitions.map(h=>[h.id,h]));
 if(activations.version!==1||!Array.isArray(activations.enabled)||new Set(activations.enabled).size!==activations.enabled.length)issues.push('Invalid or duplicate activation manifest');
 if(reviewed.version!==1||!reviewed.records||Array.isArray(reviewed.records)||typeof reviewed.records!=='object')issues.push('Invalid evidence store');
 if(issues.length)return issues;
 for(const id of activations.enabled){const h=byId.get(id);if(!h||h.importContractVersion!==2||!Object.hasOwn(reviewed.records,id))issues.push('Unreviewed or unknown manifest hull: '+id);else if(!projectImportedActivation(h,{activations,reviewed}).automaticCombatReady)issues.push('Activation gate rejected '+id);}
 for(const [id,e] of Object.entries(reviewed.records))if(byId.get(id)?.importContractVersion!==2||e?.hullId!==id)issues.push('Evidence does not identify a registered v2 hull: '+id);
 for(const h of definitions){if(h.importContractVersion===2&&(h.selectable!==false||h.automaticCombatReady!==false||h.activationEvidence!==undefined))issues.push('Inline activation is forbidden for v2 hull '+h.id);if(h.importContractVersion!==2&&!LEGACY_IMPORTED_IDS.includes(h.id))issues.push('Unregistered legacy exception '+h.id);}
 return issues;
}
