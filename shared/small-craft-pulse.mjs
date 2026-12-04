import {podCollateralHost} from './pod-collateral.mjs';
import {checkMountArc,lineOfSight,facingDirections} from './weapon-targeting.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
// Pulse mode §5.6.6: attack the best defended selected small craft,
// then the defender distributes each pulse. Server must supply validated
// previews and actual hit count. No hit or target claims from the client.
import {pulseStackTarget,validatePulseAssignments} from './pulse-fire.mjs';
export function prepareSmallCraftPulseStack(candidates){
 const selected=pulseStackTarget(candidates);
 const owners=new Set(candidates.map(c=>c.owner_id));
 if(owners.size!==1||owners.has(undefined))throw new RangeError('Pulse targets must have one defending owner');
 return {...selected,defenderId:candidates[0].owner_id};
}
export function resolveSmallCraftPulseAssignments(stack,count,assignments,playerId){
 if(playerId!==stack.defenderId)throw new RangeError('Only the defender allocates pulses');
 return validatePulseAssignments({count,eligibleIds:stack.eligibleIds,assignments});
}

// Stage 12AA: one physical gun, one attack identity, an explicit subset of
// enemy small craft in one hex. targetId is the first selected unit, used as
// the existing animation/order anchor; it is NOT the unit forced to take damage.
export const declaredTargetIds=shot=>shot.targetIds??[shot.targetId];
export const isPulseCraft=x=>['fighter-flight','shuttle','combat-flyer'].includes(x?.kind);
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const fail=m=>{throw new RangeError(m)};
function activeCraft(x,turn){
 if(!isPulseCraft(x)||x.status!=='deployed'||x.withdrawn||x.escapedTurn===turn||x.public_state?.condition?.shipDestroyed)return false;
 if(x.kind==='fighter-flight')return fighterFlightStatus(x).activeCount>0;
 const damage=x.damage??x.public_state?.damage?.shuttleDamage??0;
 return Number.isSafeInteger(damage)&&damage>=0&&damage<(x.stats?.boxes??(x.kind==='combat-flyer'||x.craftType==='minbari-combat-flyer'?16:10));
}
// No values such as defence ratings, arcs, EW, ownership or target numbers
// are accepted from the client. Use the authoritative combat units and mount.
export function validatePulseTargetSelection({source,shot,weapon,mount,units,turn,blockingHexes=[]}){
 if(shot.role!=='offensive'||(shot.mode??weapon.modes[0])!=='Pulse'||!weapon.modes.includes('Pulse'))fail('Only offensive Pulse weapons can select a target stack');
 const ids=declaredTargetIds(shot);
 if(!Array.isArray(ids)||!ids.length||ids.length>units.length||ids.some(id=>!validId(id))||new Set(ids).size!==ids.length||shot.targetId!==ids[0])fail('Invalid pulse target selection or anchor');
 const byId=new Map(units.map(x=>[x.id,x]));
 const targets=ids.map(id=>byId.get(id));
 if(targets.some(x=>!x||x.id===source.id||x.owner_id===source.owner_id||!validId(x.owner_id)||!activeCraft(x,turn)))fail('Select only surviving enemy small craft');
 const first=targets[0];
 if(!Number.isInteger(first.q)||!Number.isInteger(first.r)||targets.some(x=>x.q!==first.q||x.r!==first.r||x.owner_id!==first.owner_id))fail('Pulse targets must share one hex and defending owner');
 for(const target of targets){
  if(podCollateralHost(source,target,units))fail('Pulse stacks involving attached-pod collateral are not enabled');
  const arc=checkMountArc({shooter:source,target,arc:mount.arc,sameHexPrevious:source.sameHexPrevious?.[target.id]??null});
  if(!arc.allowed)fail(arc.reason??'Pulse target outside firing arc');
  if(!lineOfSight({shooter:source,target,blockingHexes}).clear)fail('Pulse target line of sight blocked');
 }
 return {targetId:first.id,targetIds:[...ids],targets,hexKey:first.q+','+first.r,defenderId:first.owner_id};
}
// Aspect decisions are needed for every candidate, not only the anchor.
// Used before any attack roll by both real and passive defenders.
export function incomingShipAspects(declarations,units,playerId){
 const byId=new Map(units.map(x=>[x.id,x])),out=new Map();
 for(const d of declarations)for(const shot of d.fire.shots){
  if(shot.role!=='offensive')continue;
  const source=byId.get(shot.shipId);if(!source)continue;
  for(const id of declaredTargetIds(shot)){
   const target=byId.get(id);if(!target||target.owner_id!==playerId)continue;
   const aspect=facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
   if(aspect.requiresChoice)out.set(source.id+':'+target.id,aspect.choices);
  }
 }
 return out;
}
// previewTarget is the common server targeting calculation, including the
// candidate's own EW, aspect, jinking, range, fire control and ELINT.
// The one attack-wide interception penalty is applied by weapon-resolution,
// once after the lowest candidate threshold has been chosen.
export function resolveSmallCraftPulseTargeting(selection,previewTarget){
 const evaluated=selection.targets.map(target=>({target,preview:previewTarget(target)}));
 const blockers=evaluated.flatMap(({target,preview})=>preview?.readyForHitRoll&&Number.isSafeInteger(preview.hitOnD20AtOrBelow)?[]:(preview?.blockers?.length?preview.blockers:['Unverified pulse target number']).map(reason=>target.id+': '+reason));
 if(blockers.length)return {ready:false,blockers,preview:null,stack:null};
 const candidates=evaluated.map(({target,preview})=>({id:target.id,kind:target.kind,hexKey:selection.hexKey,owner_id:target.owner_id,targetNumber:preview.hitOnD20AtOrBelow}));
 const stack=prepareSmallCraftPulseStack(candidates);
 const limiting=evaluated.filter(x=>x.preview.hitOnD20AtOrBelow===stack.targetNumber).sort((a,b)=>a.target.id.localeCompare(b.target.id))[0];
 return {ready:true,blockers:[],preview:limiting.preview,stack:{...stack,limitingTargetId:limiting.target.id,candidates:candidates.map((c,i)=>({targetId:c.id,targetNumber:c.targetNumber,direction:evaluated[i].preview.chosenDirection}))}};
}
