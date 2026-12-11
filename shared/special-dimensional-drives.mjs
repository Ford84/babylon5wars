// Kitchen Sink pp207–208, §§10.18.5.1–2; pp210–211, §10.18.10–.1;
// p266, §12.6. These state reducers are source-backed; not hull activation.
import {advancedJumpDetonationRisk} from './advanced-jump-recharge.mjs';
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const pos=n=>Number.isSafeInteger(n)&&n>0;
const special=new Set(['traveller','phasing','extra-dimensional']);
const clone=x=>structuredClone(x);
export function specialDriveRules(type){
 check(special.has(type),'Unknown special drive');
 return {type,noScatter:true,concealOrigin:true,departureFire:type!=='phasing',hyperspaceImmunity:type!=='phasing',formationDetonation:type==='extra-dimensional',closurePhase:type==='phasing'?'adjust':'vortex_closure'};
}
export function travellerTransition({type='traveller',boxes,marked,ready,powered,roll=null,extraRechargePoints=0}){
 check(['traveller','extra-dimensional'].includes(type)&&pos(boxes)&&nat(marked)&&marked<=boxes&&typeof ready==='boolean'&&typeof powered==='boolean','Invalid Traveller drive condition');
 if(!ready||!powered||marked===boxes)return {outcome:'cancelled',risk:0,noScatter:true,departureFire:true};
 // EDJD expressly retains the damaged-drive detonation check during use.
 const risk=type==='extra-dimensional'?advancedJumpDetonationRisk(marked,boxes,extraRechargePoints):0;
 if(risk)check(pos(roll)&&roll<=100,'EDJD damaged-drive check required');
 return {outcome:risk&&roll<=risk?'destroyed':'transition',risk,noScatter:true,departureFire:true};
}
export function travellerHyperspaceChoice({type='traveller',ignore=false,singularityOutcome=null,allowedOutcomes=[]}){
 check(['traveller','extra-dimensional'].includes(type)&&typeof ignore==='boolean'&&Array.isArray(allowedOutcomes),'Invalid Traveller hyperspace choice');
 if(singularityOutcome!==null)check(allowedOutcomes.includes(singularityOutcome),'Select a published whirlpool outcome');
 return {ignoreEffects:ignore||singularityOutcome!==null,singularityOutcome,damageImmune:singularityOutcome!==null};
}
function phasingCondition(input,{half=false}={}){
 check(input&&pos(input.driveBoxes)&&nat(input.driveMarked)&&input.driveMarked<=input.driveBoxes&&Array.isArray(input.diffusers)&&input.diffusers.length&&input.diffusers.every(d=>typeof d.id==='string'&&pos(d.boxes)&&nat(d.marked)&&d.marked<=d.boxes),'Invalid phasing drive condition');
 check(new Set(input.diffusers.map(d=>d.id)).size===input.diffusers.length,'Duplicate diffuser');
 return half?input.driveMarked===0:input.driveMarked<input.driveBoxes&&input.diffusers.every(d=>d.marked<d.boxes)&&!(input.destroyedSegments?.length);
}
export function beginFullPhasing({condition,turn,direction,phase,ready,powered,roll=null,halfPhasing=false,docking=false}){
 check(pos(turn)&&['in','out'].includes(direction)&&phase==='jump_formation'&&typeof ready==='boolean'&&typeof powered==='boolean','Full phasing must be announced at Jump Point Formation');
 check(!halfPhasing&&!docking&&ready&&powered&&phasingCondition(condition),'Phasing drive or diffuser unavailable');
 const risk=advancedJumpDetonationRisk(condition.driveMarked,condition.driveBoxes);
 if(risk)check(pos(roll)&&roll<=100,'Damaged phasing drive overload check required');
 return {turn,mode:direction==='out'?'phase-out':'phase-in',driveMarkedAtStart:condition.driveMarked,destroyed:risk>0&&roll<=risk,completePhase:'adjust',weaponsDeactivated:direction==='out',canFire:false,noScatter:true,risk};
}
// Net penetration, not raw weapon damage: armour and diffuser absorption
// happen in the damage engine before this hook. It must run for each volley.
export function phasingDamage(state,{turn,driveDamage}){
 check(state&&state.turn===turn&&nat(driveDamage),'Invalid phasing damage event');
 return {...clone(state),destroyed:state.destroyed||driveDamage>0};
}
export function finishFullPhasing(state,{turn,phase,condition,shipDestroyed=false}){
 check(state&&state.turn===turn&&['phase-out','phase-in'].includes(state.mode)&&phase==='adjust','Full phasing completes only during Adjust Ship Systems');
 check(condition&&nat(condition.driveMarked),'Invalid final phasing condition');
 // A drive hit during the transition is fatal even if subsequently repaired;
 // callers must preserve phasingDamage's sticky destruction flag.
 const destroyed=state.destroyed||shipDestroyed||condition.driveMarked>state.driveMarkedAtStart;
 return {outcome:destroyed?'destroyed':'transition',direction:state.mode==='phase-out'?'out':'in',noScatter:true};
}
export function beginHalfPhasing({condition,turn,phase,thrusters,selected,fullPhasing=false,docking=false}){
 check(pos(turn)&&phase==='movement'&&!fullPhasing&&!docking&&phasingCondition(condition,{half:true}),'Half-phasing unavailable');
 check(Array.isArray(thrusters)&&Array.isArray(selected)&&selected.length===2&&new Set(selected).size===2,'Select two undamaged bio-thrusters');
 const reserved=selected.map(id=>thrusters.find(t=>t.id===id));
 check(reserved.every(t=>t&&t.bio===true&&pos(t.boxes)&&t.marked===0&&pos(t.rating)&&t.spent===0),'Two intact unused bio-thrusters required');
 return {turn,mode:'half',driveMarkedAtStart:0,destroyed:false,reserved:reserved.map(t=>({id:t.id,thrust:t.rating})),canFire:true,fireModifier:-10,ballisticDefenceBonus:8,otherDefenceBonus:4,vortexDisruptorAllowed:false,hangarAllowed:false,fullTransitionAllowed:false};
}
export function halfPhasingCombat(state,{turn,ballistic=false,otherHalfPhased=false}){
 const active=state?.mode==='half'&&state.turn===turn&&!state.destroyed;
 return {defenceBonus:active?(ballistic?8:4):0,fireModifier:active?-10:0,ramAllowed:!active||otherHalfPhased,vortexDisruptorAllowed:!active,hangarAllowed:!active,fullTransitionAllowed:!active};
}
export function finishHalfPhasing(state,{turn,phase,solidObject=false,dimension}){
 check(state?.mode==='half'&&state.turn===turn&&phase==='adjust'&&['normal-space','hyperspace'].includes(dimension)&&typeof solidObject==='boolean','Invalid half-phasing completion');
 return {outcome:state.destroyed||solidObject?'destroyed':'rematerialised',forcedDimension:solidObject?(dimension==='normal-space'?'hyperspace':'normal-space'):null};
}
export function phasingDocking({turn,previous=null,carrier,target,phase}){
 check(pos(turn)&&phase==='movement'&&carrier?.id&&target?.id&&carrier.id!==target.id&&carrier.phasingCapable===true&&pos(carrier.size)&&pos(target.size)&&carrier.size>=target.size,'Phasing docking needs a same-size or larger capable vessel');
 check(carrier.q===target.q&&carrier.r===target.r&&carrier.speed===target.speed&&carrier.facing===target.facing&&carrier.motionFacing===target.motionFacing,'Docking ships must match hex, speed and heading');
 check(!carrier.halfPhasing&&!target.halfPhasing&&!carrier.destroyed&&!target.destroyed,'Docking ships unavailable');
 if(previous){check(previous.carrierId===carrier.id&&previous.targetId===target.id&&previous.turn===turn-1,'Docking requires a full consecutive turn flying together');}
 return {carrierId:carrier.id,targetId:target.id,turn,ready:!!previous,canFire:false,separateTargets:true};
}
export function finishDockedPhasing(docking,result){
 check(docking?.ready===true&&['transition','destroyed','cancelled'].includes(result?.outcome),'Completed docking and phasing result required');
 return {carrierId:docking.carrierId,targetId:docking.targetId,outcome:result.outcome,damageBoth:result.outcome==='destroyed'};
}
// EDJD contribution is tracked in half-power-turn integer units, avoiding
// floating-point accumulation. Inputs must be resolved server-side from EW,
// connected energy-draining fields, actual drive condition and paid power.
export function abductionRequirement({targets}){
 check(Array.isArray(targets)&&targets.length&&targets.every(t=>typeof t.id==='string'&&pos(t.rammingFactor)&&typeof t.advancedArmour==='boolean'),'Verified target ramming factors required');
 check(new Set(targets.map(t=>t.id)).size===targets.length,'Duplicate connected target');
 // Connected units aggregate ramming factors. Mixed armour groups are
 // not resolved explicitly by source; conservative per-unit weighting.
 return Math.ceil(targets.reduce((n,t)=>n+t.rammingFactor/(t.advancedArmour?10:50),0))*2;
}
export function advanceAbduction(previous,{turn,targets,contributors,dimension}){
 check(pos(turn)&&typeof dimension==='string'&&dimension.length>0&&Array.isArray(contributors)&&contributors.every(c=>typeof c.id==='string'&&['extra-dimensional','traveller'].includes(c.type)&&nat(c.powerMultiples)&&typeof c.connected==='boolean'&&nat(c.offensiveEW)&&nat(c.defensiveEW)&&typeof c.operational==='boolean'&&typeof c.destroyed==='boolean'),'Invalid abduction contributions');
 check(new Set(contributors.map(c=>c.id)).size===contributors.length,'Duplicate contribution');
 const targetIds=targets.map(t=>t.id).sort(),required=abductionRequirement({targets});
 if(previous){check(previous.outcome==='charging'&&turn>previous.turn&&JSON.stringify(previous.targetIds)===JSON.stringify(targetIds)&&previous.dimension===dimension&&previous.required===required,'Abduction target or state changed');}
 const qualifying=contributors.filter(c=>c.connected&&c.operational&&!c.destroyed&&c.offensiveEW>c.defensiveEW&&(c.type==='extra-dimensional'?c.powerMultiples>0:c.powerMultiples>=2));
 const edjd=qualifying.filter(c=>c.type==='extra-dimensional');
 const continuity=previous&&turn===previous.turn+1?previous.continuity.filter(id=>qualifying.some(c=>c.id===id)):[];
 const continuing=continuity.length>0;
 if(!continuing&&!edjd.length)return {turn,targetIds,dimension,required,progress:0,continuity:[],outcome:'cancelled'};
 // One persistent contributor is required throughout the charging duration.
 // A Traveller may assist only after an EDJD has initiated the attempt.
 const points=qualifying.reduce((n,c)=>n+(c.type==='extra-dimensional'?2*c.powerMultiples:1),0);
 const progress=(continuing?previous.progress:0)+points;
 check(Number.isSafeInteger(progress),'Abduction power exceeded');
 return {turn,targetIds,dimension,required,progress,continuity:continuing?continuity:qualifying.map(c=>c.id),outcome:progress>=required?'abducted':'charging',targetDamage:0};
}
