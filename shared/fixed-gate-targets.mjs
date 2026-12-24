import {finishShipTurn} from './ship-condition.mjs';
import {settleFixedGateTurn} from './fixed-jump-gate-rules.mjs';
import {fixedGateLimits,fixedGateClose} from './fixed-jump-gate-rules.mjs';
// Neutral installations are combat targets, never fleet members or phase actors.
export function neutralFixedGateTargets(battle){
 return (battle.jumpPoints??[]).filter(p=>p.fixedGate&&p.libraryId&&p.condition&&!p.destroyed&&!p.condition.damage?.shipDestroyed).map(p=>({
 id:p.id,label:p.label,kind:'ship',neutralInstallation:true,owner_id:null,libraryId:p.libraryId,q:p.q,r:p.r,facing:p.facing,speed:0,
 public_state:{libraryId:p.libraryId,rolled:false},
 private_state:{trial:{libraryId:p.libraryId,condition:structuredClone(p.condition),ewAllocation:{offensive:{},defensive:0},movement:{state:{speed:0,rolled:false}},powerAllocation:{deactivated:[]}}},
 sameHexPrevious:battle.approaches?.[p.id]??{}
 }));
}

// Commit only completed combat-tier damage, never mutate the fire snapshot.
export function commitFixedGateDamage(battle,states){
 for(const point of battle.jumpPoints??[]){
  if(!point.fixedGate||!point.condition||point.destroyed||!states?.[point.id])continue;
  point.condition.damage=structuredClone(states[point.id]);
  const limits=fixedGateLimits(point.condition);
  if(limits.destroyed){point.condition.damage.shipDestroyed=true;point.destroyed=true;fixedGateClose(point,battle.turn,'destroyed');(battle.journal??=[]).push({turn:battle.turn,phase:battle.phase,type:'fixed_installation_destroyed',targetId:point.id});}
  else if(point.status==='open'&&(limits.duration===0||limits.engineDestroyed))fixedGateClose(point,battle.turn,'damage');
  else if(point.status==='closed'&&Number.isInteger(point.closedTurn))point.readyTurn=point.closedTurn+limits.delay;
 }
}

export function finishFixedGateTurn(battle,die){
 for(const point of battle.jumpPoints??[]){
  if(!point.fixedGate||!point.condition||point.destroyed)continue;
  if(point.condition.lastCriticalTurn!==battle.turn){
   const unit=neutralFixedGateTargets(battle).find(u=>u.id===point.id);
   if(!unit)continue;
   const result=finishShipTurn(unit.private_state.trial,battle.turn,die);
   point.condition=result.trial.condition;
   commitFixedGateDamage(battle,{[point.id]:point.condition.damage});
   if(result.results.length)battle.journal.push({turn:battle.turn,phase:battle.phase,type:'critical_checks',shipId:point.id,results:result.results});
  }
  settleFixedGateTurn(point,battle.turn);
 }
}

// Neutral installations have no player to make legal damage allocation choices.
export function neutralGateChoice(battle,pending,die){
 if(!pending||!battle.jumpPoints?.some(p=>p.fixedGate&&p.id===pending.targetId))return null;
 if(!Array.isArray(pending.choices)||!pending.choices.length)throw new RangeError('No legal neutral gate damage choice');
 const roll=pending.choices.length===1?1:die(pending.choices.length,{privateTo:'server',label:'Neutral gate damage choice'});
 if(!Number.isInteger(roll)||roll<1||roll>pending.choices.length)throw new RangeError('Invalid neutral gate choice roll');
 const value=pending.choices[roll-1];
 (battle.journal??=[]).push({turn:battle.turn,phase:battle.phase,type:'neutral_gate_damage_choice',targetId:pending.targetId,choiceType:pending.choiceType??pending.type,value});
 return {value};
}
