import {activeShuttles,activeFighterFlights,fighterCombatPivot} from './vorchan-operations.mjs';
import {advanceCriticals} from './guided-criticals.mjs';
import {advanceGuidedCombat} from './guided-combat.mjs';
import {attackId} from './weapon-resolution.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from './fire-orders.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {effectiveCondition,projectTrial,finishCriticalUpkeep} from './ship-condition.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handleCombat(s,playerId,command,die,{ship,t,e,lock},context){
 const {next,attackShips,combat,postTurn,resolveTier}=context;
 if(command.type==='fighter-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeFighterFlights(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||s.locks[playerId])fail('Fighter combat pivot unavailable');Object.assign(x,fighterCombatPivot(x,command.steps));record(s,'fighter_combat_pivot',{flightId:x.id,facing:x.facing,thrustSpent:x.thrustUsed});
 }else if(command.type==='shuttle-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeShuttles(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||![-1,1].includes(command.direction)||x.movement.spent+3>(x.stats?.thrust??4))fail('Insufficient Shuttle Thrust For Combat Pivot');x.facing=(x.facing+command.direction+6)%6;x.movement.spent+=3;record(s,'shuttle_combat_pivot',{shipId:x.id,facing:x.facing,thrustSpent:x.movement.spent});
 }else if(command.type==='fire'&&s.phase==='fire_commit'){
  const ships=attackShips(s),fire=validateFireDeclaration({ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,playerId,ships,fire:command.fire,turn:s.turn});
  if(fire.shots.some(x=>x.shipId!==ship.id))fail('Commit this ship’s weapons separately');
  for(const shot of fire.shots){const r=weaponReadiness({mountId:shot.mountId,gun:shot.gun,turn:s.turn,trial:projectTrial(t,s.turn),chargeTurns:shot.mountId==='plasma_forward'?shot.chargeTurns:null});if(!r.ready)fail(r.reasons.join('; '));}
  s.declarations.push({playerId,fire});lock();record(s,'fire_committed',{playerId});
  if(members(s).every(p=>s.locks[p])){next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});}
 }else if(command.type==='defence'&&s.phase==='fire_resolution'&&!s.combatStarted){
  const ships=attackShips(s),defence=validateDefensiveAssignment({playerId,ships,declarations:s.declarations,assignments:command.assignments||[],directions:command.directions||{}}),directions=command.directions||{};
  const expected=new Map();
  for(const shot of s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'&&ships.some(y=>y.id===x.targetId&&y.owner_id===playerId)))){const shooter=ships.find(x=>x.id===shot.shipId),target=ships.find(x=>x.id===shot.targetId),f=facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious[target.id]});if(f.requiresChoice)expected.set(shooter.id+':'+target.id,f.choices);}
  if(Object.keys(directions).some(id=>!expected.has(id))||[...expected].some(([id,choices])=>!choices?.includes(directions[id])))fail('Select each legal incoming boundary aspect before rolling');
  s.defences.push({playerId,defence,directions});s.locks[playerId]=true;record(s,'defence_committed',{playerId});combat(s,die);
 }else if(['critical-roll','critical-ok'].includes(command.type)&&s.phase==='critical_resolution'&&s.criticalResolution){
  if(advanceCriticals(s,playerId,command,die)){for(const x of s.ships){x.private_state.trial=finishCriticalUpkeep(trial(x),s.turn);record(s,'critical_checks',{shipId:x.id,results:(s.criticalResults||[]).filter(r=>r.shipId===x.id)});}s.criticalResults=[];postTurn(s);}
 }else if(['combat-roll','combat-ok','combat-choice'].includes(command.type)&&s.phase==='fire_resolution'&&s.resolution){
  if(advanceGuidedCombat(s,playerId,command,die))resolveTier(s,die);
 }else if(command.type==='damage-choice'&&s.phase==='fire_resolution'&&s.combatStarted){
  const pending=s.pending[0];if(!pending||[...s.ships,...(s.fighterFlights||[])].find(x=>x.id===pending.targetId)?.owner_id!==playerId||command.attackId!==pending.attackId||!pending.choices.includes(command.value))fail('Select a currently eligible defender choice');
  const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming',fighterSlot:'fighterSlot'}[pending.type];if(!key)fail('Unsupported damage decision');
  s.choices[pending.attackId]={...s.choices[pending.attackId],[key]:command.value};record(s,'defender_choice',{attackId:pending.attackId,choice:key,value:command.value});combat(s,die);
 }else return false;
 return true;
}
