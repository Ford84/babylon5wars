import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {initialiseMovementPhase} from '../shared/battle-movement-phase.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {newStagedMovement} from '../shared/staged-movement.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {movementHeading} from '../shared/movement-rules.mjs';
import {moveTractorFollower} from '../shared/battle-tractors.mjs';
import {openJumpPoint,entryOptions,enterJump,closePoint,moveShuttle,newShuttleMovement,shuttleMovementOptions} from '../shared/vorchan-operations.mjs';
import {hullProfile} from '../shared/vorchar.mjs';
import {jumpPointColour} from '../shared/jump-point-visuals.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}],trial=x=>x.private_state.trial;
function state(env='hyperspace'){
 const rows=players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:5,r:5,facing:i?4:1,speed:i?-10:10,private_state:{trial:newVorchanTrialState('s'+i,p.user_id,5,5,i?4:1)}}));
 const s=createBattle(rows,players,'standard',{operations:true,mapEnvironment:env});
 for(const ship of s.ships)trial(ship).powerAllocation={turn:s.turn,purchasedThrust:0,deactivated:[],extraEW:0,thrustPower:0};
 return s;
}
function movement(s,...rolls){
 let calls=0;initialiseMovementPhase(s,{next:(s,p)=>{s.phase=p;},checkVictory:()=>false,die:sides=>{assert.equal(sides,20);assert.ok(calls<rolls.length);return rolls[calls++];}});
 assert.equal(calls,rolls.length);return s;
}
test('tow and captured shuttle stay synchronised after combined current; follower does not move twice',()=>{
 const s=state(),[a,b]=s.ships,x=s.shuttles[0];Object.assign(x,{status:'deployed',speed:10,facing:0,motionFacing:1});
 s.tractorLinks=[{sourceId:a.id,targetId:b.id,kind:'tow',beamId:'tractor'},{sourceId:b.id,targetId:x.id,kind:'capture',beamId:'tractor'}];
 // Fixture uses independent links only to exercise the movement start calculation.
 movement(s,20,11);
 assert.equal(a.speed,8);assert.equal(b.speed,-8);
 assert.equal(movementHeading(trial(a).movement.state),movementHeading(trial(b).movement.state));
 assert.equal((b.facing-a.facing+6)%6,3);assert.equal(x.speed,b.speed);assert.equal(movementHeading(x),movementHeading(trial(b).movement.state));assert.equal(x.movement.remaining,0);
 s.tractorLinks=s.tractorLinks.slice(0,1);
 const before=structuredClone(a);a.r++;Object.assign(trial(a).movement.state,{r:a.r,remaining:7,moved:1});
 moveTractorFollower(s,before,a);assert.equal(b.r,a.r);assert.equal(s.unitLocks[b.id],true);assert.equal(trial(b).movement.engineThrustSpent,0);
});
test('runaway engine consumes thrust and cannot accelerate during a carried extended turn',()=>{
 const s=state(),a=s.ships[0],t=trial(a);s.turn=2;
 for(const ship of s.ships)trial(ship).powerAllocation.turn=2;
 t.movement={turn:1,state:{...newStagedMovement(a),turn:1,extendedTurn:{direction:1,totalCost:5,initialThrust:2,startedTurn:1}}};
 t.condition.effects.engineShort={turn:2,mode:'runaway'};
 const before=t.condition.damage.tracks.primary_structure.marked;
 movement(s,14);const n=trial(a),m=n.movement;
 assert.equal(a.speed,10);assert.equal(m.state.extendedTurn,null);assert.ok(m.engineThrustSpent>0);
 assert.ok(n.condition.damage.tracks.primary_structure.marked>before);
 assert.ok(s.journal.some(e=>e.type==='extended_turn_forced_cancel'));
 for(const [id,r] of Object.entries(effectiveCondition(n,2).thrusterRatings))assert.equal(m.thrusterLedger[id].rating,r);
});
test('shuttle extended turn carries original cost through a current change',()=>{
 let craft={speed:6,facing:1,motionFacing:1,q:5,r:5,stats:{thrust:4},hyperspaceCurrent:{turn:1,smallCraftTurnDivisor:2}};
 newShuttleMovement(craft,1);craft=moveShuttle(craft,{type:'extended-start',direction:1,initialThrust:1});
 assert.equal(craft.movement.extendedTurn.totalCost,3);craft.hyperspaceCurrent={turn:2,smallCraftTurnDivisor:3};newShuttleMovement(craft,2);
 assert.ok(shuttleMovementOptions(craft).some(o=>o.action.type==='extended-complete'&&o.cost===2));
 assert.throws(()=>moveShuttle(craft,{type:'extended-cancel'}));craft=moveShuttle(craft,{type:'extended-complete'});
 assert.equal(craft.facing,2);assert.equal(craft.movement.spent,2);
});
test('player-created jump points retain destination colour in the public battle view',()=>{
 for(const [environment,destination,colour] of [['normal-space','hyperspace','gold'],['hyperspace','normal-space','blue']]){
  const s=state(environment),a=s.ships[0];
  openJumpPoint(s,a,{q:5,r:5,facing:1},()=>{throw Error('Undamaged jump engine should not roll');});
  const point=battleView(s,'p1').jumpPoints[0];
  assert.equal(point.sourceEnvironment,environment);assert.equal(point.destinationEnvironment,destination);
  assert.equal(point.status,'forming');assert.equal(jumpPointColour(point),colour);
  s.turn=2;s.jumpPoints[0].status='open';
  assert.equal(jumpPointColour(battleView(s,'p1').jumpPoints[0]),colour);
 }
});
test('hyperspace vortex stays fixed through current shift, rejects wrong side, exits to normal space and recharges using SCS',()=>{
 const s=state(),[a,b]=s.ships;
 openJumpPoint(s,a,{q:5,r:5,facing:1},()=>{throw Error('Undamaged jump engine should not roll');});
 const p=s.jumpPoints[0];assert.equal(p.destinationEnvironment,'normal-space');assert.equal(p.activeTurn,2);
 assert.deepEqual(entryOptions(s,a),[]);s.turn=2;p.status='open';for(const ship of s.ships)trial(ship).powerAllocation.turn=2;
 movement(s,16,1);assert.deepEqual([p.q,p.r,p.facing],[5,5,1]);
 s.lastHexEntry[b.id]={q:5,r:6};assert.deepEqual(entryOptions(s,b),[]);
 s.lastHexEntry[b.id]={q:6,r:5};assert.equal(entryOptions(s,b)[0].id,p.id);
 enterJump(s,b,p.id);assert.equal(b.escapedTo,'normal-space');assert.equal(b.withdrawn,true);assert.equal(trial(b).movement.state.remaining,0);
 closePoint(s,p);assert.equal(trial(a).jump.readyTurn,s.turn+hullProfile(trial(a).libraryId).jumpDelay);
});
test('consecutive persisted movement starts replace temporary ratings, preserve cumulative speed and roll exactly once per turn',()=>{
 let s=state();movement(s,14);const normal=effectiveCondition(trial(s.ships[0]),2).thrusterRatings;
 assert.deepEqual(effectiveCondition(trial(s.ships[0]),1).thrusterRatings,Object.fromEntries(Object.entries(normal).map(([id,n])=>[id,Math.max(0,n-1)])));
 for(const [turn,rolls] of [[2,[20,11]],[3,[1]],[4,[18]]]){
  s=JSON.parse(JSON.stringify(s));s.turn=turn;for(const ship of s.ships)trial(ship).powerAllocation.turn=turn;
  assert.equal(battleView(s,'p1').hyperspaceCurrent,null);movement(s,...rolls);
  assert.deepEqual(effectiveCondition(trial(s.ships[0]),turn).thrusterRatings,normal);
 }
 assert.equal(s.ships[0].speed,7);assert.equal(s.ships[1].speed,-7);
 assert.deepEqual(s.journal.filter(e=>e.type==='hyperspace_current').map(e=>[e.turn,e.roll]),[[1,14],[2,20],[3,1],[4,18]]);
});
