import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {attachmentBlocked} from './advanced-armour.mjs';
import {thresholdExplanation,boardingExplanation,boardingModifierParts} from './roll-presentation.mjs';
// Equipment-gated attachment lifecycle. No hull is granted a claw by this module.
import {grappleRoll,grappleCapacity,grappleClassRank,verifiedClaw,grappleFollowerPose} from './grappling-claw-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {activeOfficers,officerState,officerModifiers} from './officer-rules.mjs';
import {enhancementMovementHull} from './ship-enhancement-rules.mjs';
import {turnChartDivisor} from './staged-movement.mjs';
import {physicalMountArc,facingDirections} from './weapon-targeting.mjs';
import {boardingModifier,deliveryOutcome,inherentMarines} from './boarding-rules.mjs';
import {rollDice} from './dice.mjs';
// Dependency injection is for isolated rules testing; production uses the authoritative registry and condition reducer.
export function createGrapplingBattle({lookup=hullProfile,condition=effectiveCondition,project=projectTrial}={}){
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);},t=x=>x.private_state.trial,h=x=>lookup(t(x).libraryId);
const find=(s,id)=>s.ships.find(x=>x.id===id),log=(s,type,data)=>(s.journal??=[]).push({turn:s.turn,phase:s.phase,type,...data});
const live=(s,x)=>x&&!x.withdrawn&&!condition(t(x),s.turn).shipDestroyed;
const systems=x=>h(x)?.scs?.systems??[];
const intact=(x,id)=>{const sys=systems(x).find(y=>y.id===id);return !!sys&&(t(x).condition.damage.tracks[id]?.marked??sys.boxes)<sys.boxes;};
const online=(s,x,id)=>{const e=condition(t(x),s.turn);return live(s,x)&&intact(x,id)&&!e.powerOff&&!e.commandDisabled&&!(t(x).powerAllocation?.turn===s.turn&&t(x).powerAllocation.deactivated?.includes(id))&&!t(x).jump?.maintaining&&t(x).condition.effects?.weapons?.[id]?.disabledTurn!==s.turn;};
const reserve=x=>t(x).marineReserve??inherentMarines(h(x));
const sourceGrapple=(s,id)=>(s.grappleLinks??[]).find(l=>l.sourceId===id);
const targetGrapples=(s,id)=>(s.grappleLinks??[]).filter(l=>l.targetId===id);
const grappleParticipant=(s,id)=>!!sourceGrapple(s,id)||targetGrapples(s,id).length>0;
const tractorHeld=(s,id)=>(s.tractorLinks??[]).some(l=>l.sourceId===id||l.targetId===id);
function structureFor(target,direction){
 const list=systems(target).filter(x=>x.kind==='structure');
 return list.find(x=>x.section===direction)?.id??(['medium','light_combat'].includes(h(target).class)?list.find(x=>x.section==='primary')?.id:null);
}
function grappleOptions(s,ownerId){
 if(!s.operations)return [];
 return s.ships.filter(a=>a.owner_id===ownerId&&live(s,a)&&!targetGrapples(s,a.id).length&&!tractorHeld(s,a.id)).flatMap(a=>{
  const existing=sourceGrapple(s,a.id),order=s.unitMoveOrder??[];
  return systems(a).filter(c=>verifiedClaw(c)&&online(s,a,c.id)&&!existing?.claws.some(x=>x.id===c.id)&&t(a).grappleAttempts?.[c.id]!==s.turn).flatMap(c=>s.ships.filter(b=>a.owner_id!==b.owner_id&&npcAttackAllowed(s,a.owner_id,b.owner_id)&&live(s,b)&&a.q===b.q&&a.r===b.r&&order.indexOf(b.id)>=0&&order.indexOf(a.id)>order.indexOf(b.id)&&!sourceGrapple(s,b.id)&&!tractorHeld(s,b.id)&&(!existing||existing.targetId===b.id)).flatMap(b=>{
   const sameHexPrevious=s.approaches?.[a.id]?.[b.id];
   if(attachmentBlocked(h(b),h(a)))return [];
   if(!physicalMountArc({shooter:a,target:b,arc:c.arc,sameHexPrevious}).allowed)return [];
   const aspect=facingDirections(a,b,{sameHexPrevious});
   return (aspect.choices??[aspect.direction]).flatMap(direction=>{
    const structureId=structureFor(b,direction);if(!structureId||!intact(b,structureId))return [];
    const section=systems(b).find(x=>x.id===structureId).section,links=targetGrapples(s,b.id);
    const podSections=(s.shuttles??[]).filter(p=>p.status==='deployed'&&p.podAttachment?.targetId===b.id).map(p=>p.podAttachment.section);
    if(!grappleCapacity({targetClass:h(b).class,section,existing:links,sourceId:a.id,podSections}))return [];
    return [{sourceId:a.id,sourceLabel:a.label,clawId:c.id,targetId:b.id,targetLabel:b.label,section,structureId}];
   });
  }));
 });
}
const grappleActors=s=>[...new Set(s.ships.map(x=>x.owner_id))].filter(id=>!s.locks?.[id]&&grappleOptions(s,id).length);
function setPose(a,b){
 const am=t(a).movement?.state,bm=t(b).movement?.state;
 Object.assign(a,{q:b.q,r:b.r,speed:b.speed});
 if(am)Object.assign(am,{q:b.q,r:b.r,speed:b.speed,motionFacing:bm?.motionFacing??b.facing,remaining:0,extendedTurn:null});
}
function refreshGrapples(s){
 if(!s.grappleLinks?.length)return;
 const participants=new Set(s.grappleLinks.flatMap(l=>[l.sourceId,l.targetId]));
 const retained=[];
 for(const l of s.grappleLinks){
  const a=find(s,l.sourceId),b=find(s,l.targetId),targetLost=!live(s,b)||!intact(b,l.structureId);
  if(targetLost&&live(s,a)){
   for(const c of l.claws){const sys=systems(a).find(x=>x.id===c.id),d=t(a).condition.damage.tracks[c.id];if(sys&&d)d.marked=sys.boxes;}
   a.private_state.trial=project(t(a),s.turn);
  }
  const claws=live(s,a)&&!targetLost?l.claws.filter(c=>intact(a,c.id)):[];
  if(claws.length)retained.push({...l,claws});
  else log(s,'grapple_released',{sourceId:l.sourceId,targetId:l.targetId,reason:targetLost?'Target or attached structure lost':'Claw or attaching ship destroyed'});
 }
 s.grappleLinks=retained;
 for(const x of s.ships.filter(x=>participants.has(x.id))){
  delete t(x).grappleMovement;delete t(x).grappleAttached;delete x.public_state.grappling;
  const own=sourceGrapple(s,x.id),tow=targetGrapples(s,x.id);
  if(own){t(x).grappleAttached=true;x.public_state.grappling={partnerIds:[own.targetId],blockedArcs:own.claws.map(c=>c.arc),attached:true};}
  if(tow.length){
   const base=enhancementMovementHull(h(x),t(x)),followers=tow.map(l=>find(s,l.sourceId));
   const sum=(key,fallback)=>[base,...followers.map(a=>enhancementMovementHull(h(a),t(a)))].reduce((n,v)=>n+1/turnChartDivisor(v,key,fallback),0);
   t(x).grappleMovement={costFraction:sum('turnCost',2),delayFraction:sum('turnDelay',3),canManoeuvre:followers.every(a=>grappleClassRank(h(x).class)>=grappleClassRank(h(a).class))};
   x.public_state.grappling={partnerIds:tow.map(l=>l.sourceId),blockedArcs:[],carrying:true};
  }
 }
}
function commitGrapple(s,ownerId,command,die){
 const option=grappleOptions(s,ownerId).find(o=>['sourceId','clawId','targetId','section'].every(k=>o[k]===command[k]));
 check(command.type==='grapple-attach'&&option,'Illegal grappling claw attachment');
 const a=find(s,option.sourceId),b=find(s,option.targetId),c=systems(a).find(x=>x.id===option.clawId),args={sourceSpeed:a.speed,targetSpeed:b.speed,expertHelmsman:activeOfficers(h(a),officerState(t(a),h(a))).includes('expert-helmsman'),targetClass:h(b).class},preview=grappleRoll({...args,roll:1}),roll=rollDice(die,20,1,{actorId:ownerId,unitId:a.id,targetId:b.id,label:'Grappling Claw Attachment',presentation:thresholdExplanation({title:'Grappling Claw Results',threshold:preview.difference+1,comparison:'atLeast',modifier:preview.modifier,lines:['Absolute Speed Difference: '+preview.difference,...(args.expertHelmsman?['Expert Helmsman +1']:[]),...(['enormous','base'].includes(args.targetClass)?['Large Target +2']:[])],success:'Claw Attaches',failure:'Attachment Fails'})})[0];
 const result=grappleRoll({sourceSpeed:a.speed,targetSpeed:b.speed,roll,expertHelmsman:activeOfficers(h(a),officerState(t(a),h(a))).includes('expert-helmsman'),targetClass:h(b).class});
 (t(a).grappleAttempts??={})[c.id]=s.turn;
 if(result.success){let link=sourceGrapple(s,a.id);if(!link){link={sourceId:a.id,targetId:b.id,section:option.section,structureId:option.structureId,attachedTurn:s.turn,claws:[]};(s.grappleLinks??=[]).push(link);}
  link.claws.push({id:c.id,arc:c.arc,attachedTurn:s.turn});setPose(a,b);refreshGrapples(s);
  // Already-launched mutual salvos cannot hit a now-joined ship.
  for(const salvo of s.ballisticSalvos??[])if(!salvo.resolved&&(salvo.sourceId===a.id&&salvo.targetId===b.id||salvo.sourceId===b.id&&salvo.targetId===a.id))salvo.cancelled=true;
 }
 log(s,'grapple_attachment',{...option,...result});
}
function followGrapples(s,before,after){
 const pose=x=>({...x,motionFacing:t(x).movement?.state?.motionFacing??x.facing,rolled:!!t(x).movement?.state?.rolled});
 const moved=[];
 for(const l of targetGrapples(s,after.id)){
  const a=find(s,l.sourceId);if(!live(s,a))continue;const n=grappleFollowerPose(pose(before),pose(after),pose(a)),m=t(a).movement?.state,leader=t(after).movement?.state;
  Object.assign(a,{q:n.q,r:n.r,speed:n.speed,facing:n.facing});
  if(m)Object.assign(m,{...n,remaining:0,started:true,extendedTurn:null,pivotActive:n.motionFacing!==n.facing,pivotInProgress:leader?.pivotInProgress,rollInProgress:leader?.rollInProgress,pivotTurn:leader?.pivotTurn,agileRollTurn:leader?.agileRollTurn,rollStartedTurn:leader?.rollStartedTurn});
  moved.push(a);log(s,'grapple_followed',{sourceId:a.id,targetId:after.id,q:a.q,r:a.r,speed:a.speed});
 }
 return moved;
}
function leaveWithGrapples(s,target){
 for(const l of targetGrapples(s,target.id)){const a=find(s,l.sourceId);if(a){a.withdrawn=true;a.escaped=!!target.escaped;a.escapedTo=target.escapedTo;for(const point of s.jumpPoints??[])if(point.shipId===a.id&&point.status!=='closed')point.forcedClose=true;}}
 // Departure together is not destruction; clear without marking claws.
 const ids=targetGrapples(s,target.id).map(l=>l.sourceId);
 s.grappleLinks=(s.grappleLinks??[]).filter(l=>l.targetId!==target.id);
 for(const x of s.ships.filter(x=>x.id===target.id||ids.includes(x.id))){delete t(x).grappleAttached;delete t(x).grappleMovement;delete x.public_state.grappling;}
}
function grappleTransferOptions(s,ownerId){
 const a=s.ships.find(x=>x.id===s.grappleMoverId)||s.ships.find(x=>x.owner_id===ownerId&&sourceGrapple(s,x.id)&&!s.unitLocks?.[x.id]&&x.id===(s.unitMoveOrder??[]).find(id=>!s.unitLocks?.[id]));
 if(!a||a.owner_id!==ownerId)return [];
 const l=sourceGrapple(s,a.id);if(!l||!live(s,a))return [];
 return l.claws.filter(c=>online(s,a,c.id)&&c.attachedTurn<s.turn).map(c=>({sourceId:a.id,targetId:l.targetId,clawId:c.id,reserve:reserve(a),canDeliver:c.deliveryTurn!==s.turn&&reserve(a)>0,recover:c.recoveryTurn===s.turn?[]:(s.boardingParties??[]).filter(p=>p.sourceId===a.id&&p.targetId===l.targetId&&p.section===l.section&&p.status==='aboard'&&p.mission!=='havoc').map(p=>p.id)}));
}
function settleDelivery(s,p,shift){
 const a=find(s,p.sourceId),l=sourceGrapple(s,a.id),c=l?.claws.find(x=>x.id===p.clawId);check(c,'Grapple no longer attached');
 const result=deliveryOutcome(p.roll,p.modifier,shift);
 c.deliveryTurn=s.turn;
 if(result.outcome!=='repelled'){t(a).marineReserve=reserve(a)-1;if(result.outcome==='entered')(s.boardingParties??=[]).push({id:a.id+':'+c.id+':'+s.turn,ownerId:a.owner_id,sourceId:a.id,targetId:l.targetId,section:l.section,status:'aboard',casualties:0,enteredTurn:s.turn});}
 s.grapplePending=null;log(s,'grapple_marine_delivery',{...p,...result});
}
function commitGrappleTransfer(s,ownerId,command,die,mover){
 if(s.grapplePending){
  const p=s.grapplePending,b=find(s,p.targetId),limit=officerModifiers(h(b),officerState(t(b),h(b))).boardingShift;
  check(command.type==='grapple-security'&&ownerId===p.actorId&&Number.isInteger(command.shift)&&Math.abs(command.shift)<=limit,'Invalid grapple security choice');settleDelivery(s,p,command.shift);return;
 }
 check(mover?.owner_id===ownerId&&sourceGrapple(s,mover.id),'Choose attached ship at its initiative');
 if(command.type==='movement-done'){s.unitLocks[mover.id]=true;return;}
 s.grappleMoverId=mover.id;
 const o=grappleTransferOptions(s,ownerId).find(x=>x.clawId===command.clawId);delete s.grappleMoverId;
 check(o,'Illegal claw transfer');
 const l=sourceGrapple(s,mover.id),c=l.claws.find(x=>x.id===o.clawId),b=find(s,l.targetId);
 if(command.type==='grapple-recover'){
  check(o.recover.includes(command.partyId),'Marine contingent is not recoverable');const party=s.boardingParties.find(p=>p.id===command.partyId);party.status='recovered';t(mover).marineReserve=reserve(mover)+1;c.recoveryTurn=s.turn;log(s,'grapple_marine_recovered',{partyId:party.id,sourceId:mover.id,clawId:c.id});return;
 }
 check(command.type==='grapple-deliver'&&o.canDeliver,'No Marine contingent available');
 const inputs={delivery:true,attackerCanRam:!!s.scenario?.rammingPlayers?.includes(ownerId),defenderCanRam:!!s.scenario?.rammingPlayers?.includes(b.owner_id),attackerSoldiers:h(mover).marineSoldierQuality??0,defenderSoldiers:h(b).marineSoldierQuality??0};
 const modifier=boardingModifier(inputs),presentation=boardingExplanation('delivery',modifier,officerModifiers(h(b),officerState(t(b),h(b))).boardingShift,boardingModifierParts(inputs)),roll=rollDice(die,10,1,{actorId:b.owner_id,unitId:mover.id,targetId:b.id,label:'Marine Entry Defence',presentation})[0];
 const p={presentation,sourceId:mover.id,targetId:b.id,clawId:c.id,actorId:b.owner_id,roll,modifier};
 if(officerModifiers(h(b),officerState(t(b),h(b))).boardingShift)s.grapplePending=p;else settleDelivery(s,p,0);
}
function grappleView(s,ownerId,mover){
 const temp={...s,grappleMoverId:mover?.id};
 return {links:s.grappleLinks??[],options:s.phase==='boarding_approach'?grappleOptions(s,ownerId):[],transfer:s.phase==='movement'&&mover?.owner_id===ownerId&&sourceGrapple(s,mover.id)?grappleTransferOptions(temp,ownerId):[],pending:s.grapplePending??null,attachedMover:s.phase==='movement'&&!!sourceGrapple(s,mover?.id)};
}

return {sourceGrapple,targetGrapples,grappleParticipant,grappleOptions,grappleActors,refreshGrapples,commitGrapple,followGrapples,leaveWithGrapples,grappleTransferOptions,commitGrappleTransfer,grappleView};
}
export const {sourceGrapple,targetGrapples,grappleParticipant,grappleOptions,grappleActors,refreshGrapples,commitGrapple,followGrapples,leaveWithGrapples,grappleTransferOptions,commitGrappleTransfer,grappleView}=createGrapplingBattle();
