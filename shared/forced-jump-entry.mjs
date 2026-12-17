import {entryOptions,enterJump,noteEntry,checkPointRange} from './jump-operations.mjs';
import {hexDistance} from './phases.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {recordBattleEvent as record,failBattle as fail} from './battle-state-access.mjs';
export const forcedUnit=(s,id)=>[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].find(u=>u.id===id);
export function forcedUnitAvailable(s,u){
 if(!u||u.withdrawn||u.escaped||u.terrainLanded||u.podAttachment)return false;
 return u.private_state?.trial?!effectiveCondition(u.private_state.trial,s.turn).shipDestroyed:activeSmallCraft(s).some(x=>x.id===u.id);
}
export function clearForcedApproach(s,u){if(s.lastHexEntry)delete s.lastHexEntry[u.id];if(s.lastJumpEntry)delete s.lastJumpEntry[u.id];}
export function forcedStep(s,u,from){
 if(!s.operations)return;
 // A relocation or throw that skips hexes is not proof of crossing a particular side.
 if(hexDistance(from,u)===1){noteEntry(s,u,from);s.jumpForcedTravel??={};const previous=s.jumpForcedTravel[u.id];s.jumpForcedTravel[u.id]={turn:s.turn,hexes:(previous?.turn===s.turn?previous.hexes:0)+1};}
 else if(from.q!==u.q||from.r!==u.r)clearForcedApproach(s,u);
 if(u.private_state?.trial)checkPointRange(s,u);
}
export function offerForcedJump(s,u,from,{source,continuation,remaining=0}){
 if(!s.operations||!forcedUnitAvailable(s,u)||hexDistance(from,u)!==1)return false;
 const points=entryOptions(s,u);if(!points.length)return false;
 if(s.forcedJumpPending)fail('Resolve the previous forced jump choice');
 s.forcedJumpSerial=(s.forcedJumpSerial??0)+1;
 s.forcedJumpPending={id:'forced-jump-'+s.turn+'-'+s.forcedJumpSerial,turn:s.turn,actorId:u.owner_id,unitId:u.id,source,continuation,remaining,from:{q:from.q,r:from.r},hex:{q:u.q,r:u.r},pointIds:points.map(p=>p.id)};
 record(s,'forced_jump_choice_required',{shipId:u.id,source,remaining});return true;
}
export function forcedJumpView(s,viewer){
 const p=s.forcedJumpPending;if(!p)return null;if(p.actorId!==viewer)return {waiting:true};
 const u=forcedUnit(s,p.unitId),points=entryOptions(s,u).filter(x=>p.pointIds.includes(x.id));
 return {id:p.id,unitId:p.unitId,label:u?.label??p.unitId,source:p.source,hex:p.hex,remaining:p.remaining,points:points.map(x=>({id:x.id,label:x.label,facing:x.facing,destinationEnvironment:x.destinationEnvironment}))};
}
export function chooseForcedJump(s,actor,command){
 const p=s.forcedJumpPending;
 if(!p||p.turn!==s.turn||p.actorId!==actor||command.type!=='forced-jump-choice'||command.id!==p.id||typeof command.enter!=='boolean')fail('Resolve the current forced jump choice');
 const u=forcedUnit(s,p.unitId);
 if(!forcedUnitAvailable(s,u)||u.q!==p.hex.q||u.r!==p.hex.r)fail('Forced movement unit is no longer available');
 if(command.enter){if(!p.pointIds.includes(command.pointId)||!entryOptions(s,u).some(x=>x.id===command.pointId))fail('Choose a valid active jump point');enterJump(s,u,command.pointId);}
 else if(command.pointId!==undefined)fail('Declining does not select a jump point');
 delete s.forcedJumpPending;
 record(s,'forced_jump_choice_resolved',{shipId:u.id,source:p.source,entered:command.enter,...(command.enter?{pointId:command.pointId}:{})});
 return p.continuation;
}
