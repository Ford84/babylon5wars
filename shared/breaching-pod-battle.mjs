import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {shuttleEffectiveThrust} from './breaching-pod-catalog.mjs';
import {thresholdExplanation,boardingExplanation,boardingModifierParts} from './roll-presentation.mjs';
import {isBreachingPod,podSection,podSectionLimit} from './breaching-pod-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {podAttachment,boardingModifier,deliveryOutcome} from './boarding-rules.mjs';
import {officerModifiers,officerState} from './officer-rules.mjs';
import {rollDice} from './dice.mjs';
import {hasFirstOneCapability} from './first-one-technology.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);},t=x=>x.private_state.trial,h=x=>hullProfile(t(x).libraryId);
const find=(s,id)=>s.ships.find(x=>x.id===id),pod=(s,id)=>s.shuttles.find(x=>x.id===id);
const log=(s,type,data)=>(s.journal??=[]).push({turn:s.turn,phase:s.phase,type,...data});
const live=(s,x)=>x&&!x.withdrawn&&!effectiveCondition(t(x),s.turn).shipDestroyed;
const mod6=x=>(x%6+6)%6;
const sideFor=(p,b)=>{const d=mod6(p.facing+3-b.facing);return d===0?'forward':d===3?'aft':d<3?'starboard':'port';};
const sectionSystem=(b,section)=>h(b).scs.systems.find(x=>x.kind==='structure'&&x.section===section);
const destroyed=(b,id)=>{const x=h(b).scs.systems.find(x=>x.id===id);return !!x&&t(b).condition.damage.tracks[id].marked>=x.boxes;};
const security=b=>officerModifiers(h(b),officerState(t(b),h(b))).boardingShift;
export const attachedPod=x=>isBreachingPod(x)&&x.status==='deployed'&&!!x.podAttachment;
export function podOptions(s,ownerId){
 if(!s.operations||s.mapEnvironment==='hyperspace')return [];
 return (s.shuttles??[]).filter(p=>isBreachingPod(p)&&p.owner_id===ownerId&&p.marineLoaded&&!p.podAttachment&&p.attachAttemptTurn!==s.turn&&p.movement?.turn===s.turn&&p.movement.remaining===0&&!(s.tractorLinks??[]).some(l=>l.targetId===p.id)).flatMap(p=>s.ships.filter(b=>b.owner_id!==ownerId&&npcAttackAllowed(s,ownerId,b.owner_id)&&live(s,b)).flatMap(b=>{
  const side=sideFor(p,b),relative=mod6(p.facing+3-b.facing),section=podSection(h(b),side,relative),sys=sectionSystem(b,section);if(!section||!sys)return [];
  if((s.grappleLinks??[]).some(l=>l.targetId===b.id&&l.section===section))return [];
  const count=(s.shuttles??[]).filter(x=>attachedPod(x)&&x.podAttachment.targetId===b.id&&x.podAttachment.section===section).length;
  if(count>=podSectionLimit(h(b)))return [];
  const a=podAttachment({pod:{...p,thrust:shuttleEffectiveThrust(p)},target:{...b,class:h(b).class},turn:s.turn,section,attachedCount:count,advancedArmour:hasFirstOneCapability(h(b),'advancedArmour')});
  return a.eligible?[{podId:p.id,podLabel:p.label,targetId:b.id,targetLabel:b.label,section,side,structureId:sys.id,needsRoll:!!a.needsRoll}]:[];
 }));
}
export const podActors=s=>[...new Set((s.shuttles??[]).map(x=>x.owner_id))].filter(id=>!s.locks?.[id]&&podOptions(s,id).length);
export function commitPodAttach(s,ownerId,command,die){
 const o=podOptions(s,ownerId).find(x=>x.podId===command.podId&&x.targetId===command.targetId);check(command.type==='pod-attach'&&o,'Illegal pod attachment');
 const p=pod(s,o.podId),b=find(s,o.targetId),roll=o.needsRoll?rollDice(die,10,1,{actorId:ownerId,unitId:p.id,targetId:b.id,label:'Breaching Pod Attachment',presentation:thresholdExplanation({title:'Pod Attachment Results',threshold:Math.abs(b.speed)-Math.abs(p.speed),comparison:'atLeast',lines:['Pod Speed: '+Math.abs(p.speed),'Target Speed: '+Math.abs(b.speed),'Speed Difference: '+(Math.abs(b.speed)-Math.abs(p.speed))],success:'Pod Attaches',failure:'Attachment Fails'})})[0]:null;
 const result=podAttachment({pod:{...p,thrust:shuttleEffectiveThrust(p)},target:{...b,class:h(b).class},turn:s.turn,section:o.section,advancedArmour:hasFirstOneCapability(h(b),'advancedArmour'),roll});
 p.attachAttemptTurn=s.turn;
 if(result.attached){p.podAttachment={targetId:b.id,targetOwnerId:b.owner_id,section:o.section,side:o.side,structureId:o.structureId,attachedTurn:s.turn,sectionAlreadyDestroyed:destroyed(b,o.structureId),relativeFacing:mod6(p.facing-b.facing)};syncPod(p,b);p.movement.remaining=0;}
 log(s,'pod_attachment',{...o,roll,...result});
}
function syncPod(p,b){Object.assign(p,{q:b.q,r:b.r,speed:b.speed,facing:mod6(b.facing+p.podAttachment.relativeFacing),motionFacing:t(b).movement?.state?.motionFacing??b.facing});}
export function detachPod(s,p,b,reason){const a=p.podAttachment;if(b&&a){syncPod(p,b);p.facing=mod6(b.facing+a.relativeFacing+3);p.motionFacing=t(b).movement?.state?.motionFacing??b.facing;}
 delete p.podAttachment;p.detachedTurn=s.turn;p.launchedTurn=s.turn;p.movement={turn:s.turn,remaining:0,spent:0,started:true,turnDelay:0,extendedTurn:null};log(s,'pod_detached',{podId:p.id,targetId:a?.targetId,reason});}
export function refreshPods(s){
 for(const p of (s.shuttles??[]).filter(isBreachingPod)){
  const a=p.podAttachment;if(!a)continue;const b=find(s,a.targetId);
  if(p.status!=='deployed'){delete p.podAttachment;p.marineLoaded=false;continue;}
  if(b?.withdrawn&&!effectiveCondition(t(b),s.turn).shipDestroyed){p.status='escaped';p.escapedTo=b.escapedTo;delete p.podAttachment;continue;}
  if(!live(s,b)){detachPod(s,p,b,'target destroyed');continue;}
  if(!a.sectionAlreadyDestroyed&&destroyed(b,a.structureId)){p.status='destroyed';p.damage=p.stats.boxes;p.marineLoaded=false;delete p.podAttachment;log(s,'pod_destroyed_with_section',{podId:p.id,targetId:b.id});continue;}
  syncPod(p,b);
 }
 for(const p of s.boardingParties??[]){if(!p.podId||p.status!=='aboard')continue;const b=find(s,p.targetId),sys=b&&sectionSystem(b,p.section);if(!live(s,b)||sys&&destroyed(b,sys.id)&&!p.sectionAlreadyDestroyed)p.status='killed';}
}
function settleDelivery(s,pending,shift){
 const p=pod(s,pending.podId),b=find(s,pending.targetId),a=p.podAttachment;check(a,'Pod is no longer attached');
 const r=deliveryOutcome(pending.roll,pending.modifier,shift);p.deliveryTurn=s.turn;
 if(r.outcome==='entered'){p.marineLoaded=false;(s.boardingParties??=[]).push({id:p.id+':marine:'+s.turn,podId:p.id,sourceId:p.originalCarrierId,ownerId:p.owner_id,targetId:b.id,section:a.section,sectionAlreadyDestroyed:a.sectionAlreadyDestroyed,status:'aboard',casualties:p.marineCasualties??0,enteredTurn:s.turn});}
 else{if(r.outcome==='killed')p.marineLoaded=false;detachPod(s,p,b,r.outcome);(s.unitLocks??={})[p.id]=true;}
 s.podPending=null;log(s,'pod_marine_delivery',{...pending,...r});
}
export function podMovementOptions(s,mover){if(!attachedPod(mover))return null;const a=mover.podAttachment;return {podId:mover.id,label:mover.label,targetId:a.targetId,canDeliver:mover.marineLoaded&&a.attachedTurn<s.turn&&mover.deliveryTurn!==s.turn,canDetach:true};}
export function commitPodMovement(s,ownerId,command,die,mover){
 if(s.podPending){const p=s.podPending,b=find(s,p.targetId);check(command.type==='pod-security'&&ownerId===p.actorId&&Number.isInteger(command.shift)&&Math.abs(command.shift)<=security(b),'Invalid Security Officer adjustment');settleDelivery(s,p,command.shift);return;}
 check(mover?.owner_id===ownerId&&attachedPod(mover),'Choose attached pod');const o=podMovementOptions(s,mover),b=find(s,o.targetId);
 if(command.type==='pod-detach'){detachPod(s,mover,b,'voluntary');(s.unitLocks??={})[mover.id]=true;return;}
 if(command.type==='movement-done'){check(!o.canDeliver,'Resolve Marine entry or detach');(s.unitLocks??={})[mover.id]=true;return;}
 check(command.type==='pod-deliver'&&o.canDeliver,'Marine delivery unavailable');
 const source=find(s,mover.originalCarrierId),inputs={delivery:true,destroyedSection:destroyed(b,mover.podAttachment.structureId),attackerCanRam:!!s.scenario?.rammingPlayers?.includes(ownerId),defenderCanRam:!!s.scenario?.rammingPlayers?.includes(b.owner_id),attackerSoldiers:source?h(source).marineSoldierQuality??0:0,defenderSoldiers:h(b).marineSoldierQuality??0};
 const modifier=boardingModifier(inputs),presentation=boardingExplanation('delivery',modifier,security(b),boardingModifierParts(inputs)),roll=rollDice(die,10,1,{actorId:b.owner_id,unitId:mover.id,targetId:b.id,label:'Breaching Pod Marine Entry',presentation})[0];
 const pending={presentation,podId:mover.id,targetId:b.id,actorId:b.owner_id,roll,modifier};if(security(b))s.podPending=pending;else settleDelivery(s,pending,0);
}
export function retreatToPod(s,party){const p=pod(s,party.podId);if(party.mission==='havoc'||!attachedPod(p)||p.podAttachment.targetId!==party.targetId||p.marineLoaded)return false;p.marineLoaded=true;p.marineCasualties=party.casualties;party.status='recovered';party.lastMissionTurn=s.turn;detachPod(s,p,find(s,party.targetId),'Marines returned');return true;}
export function podView(s,ownerId,mover){return {options:s.phase==='boarding_approach'?podOptions(s,ownerId):[],movement:s.phase==='movement'?podMovementOptions(s,mover):null,pending:s.podPending??null};}
