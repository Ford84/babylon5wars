import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
import {isShadowOutpost} from './shadow-outpost.mjs';
import {systemDamageCapacity} from './starbase-rules.mjs';
import {shadowEnhancementParent} from './shadow-enhancement-runtime.mjs';
import {reviewedShadowCapitalProfile} from './shadow-capital-profile.mjs';
// Source-locked configuration, no conventional fighter hangar.
import {SHADOW_FIGHTER_CARRIER_SOURCES} from './shadow-fighter-carriers-source.mjs';
import {SHADOW_MEDIUM_FIGHTER_SOURCE} from './shadow-medium-fighter-source.mjs';
import {hasFighterBombCarrier} from './shadow-fighter-bombs.mjs';
export function fighterBombCarrierIssues(h){
 if(!hasFighterBombCarrier(h))return [];
 const source=SHADOW_FIGHTER_CARRIER_SOURCES.find(s=>s.sha256===h.source?.sha256);
 const systems=h.scs?.systems??[],structure=systems.filter(s=>s.kind==='structure'),hangar=systems.filter(s=>s.kind==='hangar');
 const issues=[],bad=(path,message)=>issues.push({path,message});
 if(!source||h.hangar?.fighters!==source.printedCapacity||h.hangar?.shuttles!==0)bad('hangar','Match a reviewed Shadow Fighter Bomb source and printed complement');
 if(h.shadow.primaryOnly!==true||structure.length!==1||structure[0].verified!==true||structure[0].section!=='primary'||!Number.isSafeInteger(structure[0].boxes)||structure[0].boxes<1)bad('shadow.fighterBomb','Requires verified primary structure track');
 if(hangar.length!==(isShadowOutpost(h)?4:1)||hangar.some(b=>b.verified!==true||b.arc?.verified!==true||![b.arc?.start,b.arc?.end,b.arc?.coverageDegrees].every(Number.isFinite)||b.arc.coverageDegrees<=0||b.arc.coverageDegrees>360||isShadowOutpost(h)&&(b.boxes!==6||b.iconValue!==6)))bad('shadow.fighterBomb','Requires verified physical hangar and printed firing arc');
 if(!h.shadow.diffusers?.length)bad('shadow.fighterBomb','Requires printed Energy Diffuser mapping');
 return issues;
}
export function fighterBombCarrierProfile(h){
 if(!hasFighterBombCarrier(h)||fighterBombCarrierIssues(h).length)throw new RangeError('Unreviewed Fighter Bomb carrier configuration');
 const structure=h.scs.systems.find(s=>s.kind==='structure'),hangars=h.scs.systems.filter(s=>s.kind==='hangar');
 return {structure,structurePoints:systemDamageCapacity(h,structure),hangar:hangars[0],hangars,multiBay:isShadowOutpost(h),capacity:h.hangar.fighters};
}
export function fighterBombPurchaseCount(h,count){
 const {capacity}=fighterBombCarrierProfile(h);
 if(!Number.isSafeInteger(count)||count<0||count>capacity)throw new RangeError('Fighter Bomb purchase exceeds printed complement');
 return {count,points:count*SHADOW_MEDIUM_FIGHTER_SOURCE.combatPoints};
}

// Each selection unit is one purchased essence; six is a flight size, not a purchase minimum.
export function fighterBombFlightSizes(count){
 if(!Number.isSafeInteger(count)||count<0||count>24)throw new RangeError('Invalid Shadow essence quantity');
 return Array.from({length:Math.ceil(count/6)},(_,i)=>Math.min(6,count-6*i));
}
export function reviewedShadowFighterCarrier(h){
 return !!(hasFighterBombCarrier(h)&&h.faction==='Shadows'&&h.selectable===true&&h.automaticCombatReady===true&&h.shadowEquipment&&h.importContractVersion===2&&(shadowEnhancementParent(h)??h).activationEvidence?.approvalMode==='source-reviewed'&&(reviewedShadowCapitalProfile(shadowEnhancementParent(h)??h)||reviewedShadowOutpostProfile(h))&&!fighterBombCarrierIssues(h).length);
}
