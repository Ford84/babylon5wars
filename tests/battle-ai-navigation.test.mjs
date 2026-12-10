import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {aiObservation} from '../shared/battle-ai.mjs';
import {AI_NAVIGATION,aiNavigationCommand,headingError} from '../shared/battle-ai-navigation.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {projectTrial} from '../shared/ship-condition.mjs';
import {hexDistance} from '../shared/phases.mjs';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
const players=[{user_id:'p1',role:'host'},{user_id:'bot',role:'passive'}];
const sequence=values=>{let i=0;return sides=>values[i++]??sides;};
const bot=s=>s.ships.find(x=>x.id==='b'),enemy=s=>s.ships.find(x=>x.id==='a');
function fresh({facing=1,speed=0,q=4,r=10,eq=12,er=10,behaviour='basic',operations=false,manual=false}={}){
 const rows=[{id:'a',owner_id:'p1',q:eq,r:er,facing:4,speed:0},{id:'b',owner_id:'bot',q,r,facing,speed}].map(x=>({...x,label:x.id,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 return createBattle(rows,players,'standard',{passivePlayerId:manual?null:'bot',opponentBehaviour:manual?'passive':behaviour,combatFlow:'automatic',operations});
}
function movePhase(s,manual=false){
 s=executeBattle(s,'p1',{type:'power'});
 if(manual)s=executeBattle(s,'bot',{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},sequence([2,1,20]));
 if(manual)s=executeBattle(s,'bot',{type:'initiative'},()=>7);
 s=executeBattle(s,'p1',{type:'ew',defensive:8,offensive:{}});
 if(manual)s=executeBattle(s,'bot',{type:'ew',defensive:8,offensive:{}});
 return s;
}
function throughMovement(s){
 s=movePhase(s);
 if(s.phase==='jump_formation')s=executeBattle(s,'p1',{type:'jump',open:false});
 if(s.phase==='movement')s=executeBattle(s,'p1',{type:'movement-done'});
 if(s.phase==='fighter_orders')s=executeBattle(s,'p1',{type:'fighter-orders',orders:[]});
 assert.equal(s.phase,'fire_commit');
 return s;
}
function decide(s){
 const ship=bot(s),remaining=ship.private_state.trial.movement.state.remaining;
 const baseline=remaining?{type:'move',action:{type:'advance',hexes:remaining}}:{type:'movement-done'};
 return aiNavigationCommand(aiObservation(s,'bot',ship,'move'),baseline,'a');
}
function apply(s,decision){
 const ship=bot(s);assert.equal(decision.command.type,'move');
 const legal=movementOptions(ship,s.turn,s.mapPreset).flatMap(x=>x.choices);
 assert.ok(legal.some(x=>JSON.stringify(x.action)===JSON.stringify(decision.command.action)),'AI action must be an ordinary player option');
 const result=applyVorchanStage({ship,privateState:ship.private_state,turn:s.turn,mapBounds:MAP_PRESETS.standard,action:decision.command.action,allowExit:true});
 Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;
 return result;
}
test('all six initial facings turn towards an enemy and approach by the second turn',()=>{
 for(let facing=0;facing<6;facing++){
  let s=throughMovement(fresh({facing}));
  assert.ok(headingError(bot(s),enemy(s))<=30+1e-6,'facing '+facing);
  assert.ok(hexDistance(bot(s),enemy(s))<=8);
  s=executeBattle(s,'p1',{type:'fire',fire:{shots:[]}},sides=>sides);
  assert.equal(s.turn,2);
  s=throughMovement(s);
  assert.ok(hexDistance(bot(s),enemy(s))<8,'pursuit from facing '+facing);
  assert.ok(boardContains(MAP_PRESETS.standard,bot(s)));
 }
});
test('basic pursuit accelerates, while passive movement is unchanged',()=>{
 const basic=throughMovement(fresh()),passive=throughMovement(fresh({behaviour:'passive'}));
 assert.ok(bot(basic).speed>0);assert.ok(hexDistance(bot(basic),enemy(basic))<8);assert.ok(hexDistance(bot(basic),enemy(basic))>=3);
 assert.equal(bot(passive).speed,0);assert.equal(hexDistance(bot(passive),enemy(passive)),8);
});
test('turn delay is satisfied with actual forward movement before a legal turn',()=>{
 const s=movePhase(fresh({facing:0,speed:2,manual:true}),true),ship=bot(s),state=ship.private_state.trial.movement.state;
 state.turnDelayRemaining=1;state.turnDelayOriginal=1;state.hexesSinceTurn=0;state.started=true;
 // Stage 6 may choose a slide or pivot rather than wait for a turn.
 const first=decide(s);assert.notEqual(first.command.action.type,'turn');
 assert.ok(!movementOptions(ship,s.turn,s.mapPreset).some(x=>x.choices.some(c=>c.action.type==='turn')));
 apply(s,{command:{type:'move',action:{type:'advance',hexes:1}}});
 assert.equal(ship.private_state.trial.movement.state.turnDelayRemaining,0);
 assert.ok(movementOptions(ship,s.turn,s.mapPreset).some(x=>x.choices.some(c=>c.action.type==='turn')));
 const second=decide(s);assert.equal(second.command.type,'move');apply(s,second);
});
test('stand-off and map edge braking use legal speed changes',()=>{
 const close=movePhase(fresh({speed:1,eq:7,manual:true}),true);
 const stop=decide(close);assert.equal(stop.command.action.type,'speed');assert.equal(stop.command.action.change,-1);apply(close,stop);
 assert.equal(bot(close).speed,0);
 const edge=movePhase(fresh({q:19,eq:10,speed:1,manual:true}),true);
 const brake=decide(edge);assert.equal(brake.command.action.change,-1);apply(edge,brake);
 assert.ok(boardContains(MAP_PRESETS.standard,bot(edge)));assert.equal(bot(edge).speed,0);
});
test('engine damage preserves compulsory inertia; no extra thrust is invented',()=>{
 const s=movePhase(fresh({speed:2,facing:0,manual:true}),true),ship=bot(s),t=ship.private_state.trial;
 t.condition.damage.tracks.engine.marked=11;ship.private_state.trial=projectTrial(t,s.turn);
 const d=decide(s);assert.equal(d.command.action.type,'advance');const result=apply(s,d);
 assert.equal(result.engineThrustSpent,0);assert.equal(result.movement.remaining,2-d.command.action.hexes);
});
test('no target or exhausted manoeuvre budget leaves the validated baseline in place',()=>{
 const s=movePhase(fresh({manual:true}),true),o=aiObservation(s,'bot',bot(s),'move'),baseline={type:'movement-done'};
 assert.deepEqual(aiNavigationCommand({...o,enemies:[]},baseline,'a').command,baseline);
 o.ownShip.private_state.trial.movement.state.history=Array.from({length:AI_NAVIGATION.maxVoluntaryActions},()=>({type:'turn'}));
 assert.deepEqual(aiNavigationCommand(o,baseline,'a').command,baseline);
});

test('the operations-enabled solo battle uses the current mover rather than a different ship',()=>{
 const s=throughMovement(fresh({operations:true}));
 assert.ok(bot(s).speed>0);assert.ok(hexDistance(bot(s),enemy(s))<8);assert.ok(hexDistance(bot(s),enemy(s))>=3);
 assert.equal(enemy(s).speed,0);assert.equal(enemy(s).q,12);
});
