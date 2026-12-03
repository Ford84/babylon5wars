// Stage 11E. Server-only continuous arc history, based on committed
// movement primitives rather than just the two end-of-turn positions.
// Clear-space scenarios. All positions and mount arcs are server-owned.
import {hullProfile} from './hull-registry.mjs';
import {checkMountArc,lineOfSight} from './weapon-targeting.mjs';
const trial=u=>u.private_state?.trial;
const pos=u=>({q:u.q,r:u.r,facing:u.facing,public_state:{rolled:!!(trial(u)?.movement?.state?.rolled??u.public_state?.rolled)}});
const different=(a,b)=>a.q!==b.q||a.r!==b.r;
function observe(record,source,target,actorId,blockingHexes=[]){
 if(!source||!target||source.withdrawn||target.withdrawn){record.failed=true;record.reason='Target or firing unit unavailable';return;}
 const a=pos(source),b=pos(target),old=record.last;
 if(different(a,b)){
  record.approach={shooter:{q:a.q,r:a.r},target:{q:b.q,r:b.r}};
 }else if(old&&different(old.source,old.target)){
  record.approach={shooter:{q:old.source.q,r:old.source.r},target:{q:old.target.q,r:old.target.r}};
 }
 const arc=checkMountArc({shooter:a,target:b,arc:record.arc,sameHexPrevious:record.approach}).allowed;
 const clear=lineOfSight({shooter:a,target:b,blockingHexes}).clear;
 record.samples++;
 record.last={source:a,target:b};
 if(!clear){record.failed=true;record.reason='Line of sight interrupted';}
 if(record.failed)return;
 if(!arc){
  if(actorId===record.sourceId){record.failed=true;record.reason='Firing unit left arc or did not restore arc immediately';}
  else if(actorId===record.targetId){record.pendingRecovery=true;}
  else {record.failed=true;record.reason='Arc lost during unassigned movement';}
 }else if(record.pendingRecovery){
  if(actorId===record.sourceId){record.pendingRecovery=false;record.recovered=true;}
  else if(actorId===record.targetId){record.failed=true;record.reason='Target returned without a verified corrective manoeuvre';}
 }
}
// At the start of movement, build per-mount records only for ongoing beams.
export function beginSustainedMovement(battle,{lookup=hullProfile}={}){
 for(const source of battle.ships){
  const a=trial(source)?.advancedSystems;if(!a)continue;
  a.sustainedMovement={};
  const hull=lookup(trial(source).libraryId);
  for(const [mountId,state] of Object.entries(a.sustained??{})){
   if(!state.active)continue;
   const target=battle.ships.find(u=>u.id===state.active.targetId),mount=hull?.weaponMounts.find(m=>m.id===mountId);
   const r={turn:battle.turn,sourceId:source.id,targetId:state.active.targetId,arc:mount?.arc,qualified:false,failed:!mount?.arc?.verified,pendingRecovery:false,recovered:false,samples:0,approach:battle.approaches?.[source.id]?.[target?.id]??null};
   if(!r.failed)observe(r,source,target,null,battle.blockingHexes??[]);
   a.sustainedMovement[mountId]=r;
  }
 }
}
export function sampleSustainedMovement(battle,movedUnit=null){
 // Overrides only the currently moving unit, so every intermediate hex
 // and instantaneous orientation is seen by both attackers and targets.
 const units=battle.ships.map(u=>movedUnit?.id===u.id?movedUnit:u);
 for(const source of battle.ships){
  const records=trial(source)?.advancedSystems?.sustainedMovement;
  if(!records)continue;
  for(const r of Object.values(records)){
   if(r.turn!==battle.turn||r.failed)continue;
   if(movedUnit&&![r.sourceId,r.targetId].includes(movedUnit.id))continue;
   observe(r,units.find(u=>u.id===r.sourceId),units.find(u=>u.id===r.targetId),movedUnit?.id??null,battle.blockingHexes??[]);
  }
 }
}
// Collect samples outside the moving ship's old trial object, because
// commitMovement replaces that object. The record map is restored by the
// command handler after the committed move returns.
export function movementSamples(before,result){
 const old=trial(before)?.movement?.state;
 const next=result.movement;
 const steps=next.history.slice(old?.history?.length??0),samples=[];
 let u={...before};
 for(const step of steps){
  for(const point of step.path??[]){
   u={...u,q:point.q,r:point.r};
   samples.push(u);
  }
  // The movement adapter invokes this once per primitive, including
  // speed, rolls, pivot and snap turns (instantaneous manoeuvres).
 }
 const last={...before,...result.nextShip,private_state:result.nextPrivateState};
 samples.push(last);
 return samples;
}
export function finishSustainedMovement(battle){
 for(const source of battle.ships)for(const r of Object.values(trial(source)?.advancedSystems?.sustainedMovement??{})){
  if(r.turn!==battle.turn)continue;
  if(!r.failed&&!r.pendingRecovery){
   // Final sample also verifies the actual final orientation and position.
   observe(r,source,battle.ships.find(u=>u.id===r.targetId),null,battle.blockingHexes??[]);
  }
  r.qualified=!r.failed&&!r.pendingRecovery&&r.samples>0;
  if(r.pendingRecovery&&!r.reason)r.reason='Corrective manoeuvre not verified';
 }
}
