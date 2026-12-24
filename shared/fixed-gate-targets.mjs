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
  if(!point.fixedGate||!point.condition||!states?.[point.id])continue;
  point.condition.damage=structuredClone(states[point.id]);
  const limits=fixedGateLimits(point.condition);
  if(limits.destroyed){point.condition.damage.shipDestroyed=true;point.destroyed=true;fixedGateClose(point,battle.turn,'destroyed');}
  else if(point.status==='open'&&(limits.duration===0||limits.engineDestroyed))fixedGateClose(point,battle.turn,'damage');
  else if(point.status==='closed'&&Number.isInteger(point.closedTurn))point.readyTurn=point.closedTurn+limits.delay;
 }
}
