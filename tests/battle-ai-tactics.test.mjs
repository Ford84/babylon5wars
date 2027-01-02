import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {aiObservation} from '../shared/battle-ai.mjs';
import {AI_TACTICS,tacticalContext,scoreTacticalPosition,searchTacticalMovement,chooseSatelliteCombatPivot} from '../shared/battle-ai-tactics.mjs';
import {aiNavigationCommand} from '../shared/battle-ai-navigation.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {satellitePivotOptions,applySatellitePivot} from '../shared/orbital-satellite.mjs';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';

const players=[{user_id:'p1'},{user_id:'bot'}],map=MAP_PRESETS.standard;
const t=ship=>ship.private_state.trial;
function fixture({facing=4,speed=0,libraryId='centauri-vorchan-v3-2e-sf',eq=9,er=10,q=6,r=10}={}){
 const rows=[{id:'a',owner_id:'p1',label:'Target',q:eq,r:er,facing:4,speed:0},{id:'b',owner_id:'bot',label:'AI',q,r,facing,speed}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='b'?{libraryId,shipDataRevision:hullProfile(libraryId).dataRevision,...(libraryId==='narn-tgan-v2-2e-sf'?{satelliteControl:'planetary'}:{})}:{})}}}));
 let s=createBattle(rows,players,'standard',{combatFlow:'automatic',operations:libraryId==='narn-tgan-v2-2e-sf'});
 // Satellite test exercises the isolated legal pivot helper; unmanned
 // installations do not take ordinary ship initiative actions.
 if(libraryId==='narn-tgan-v2-2e-sf')return s;
 for(const p of ['p1','bot'])s=executeBattle(s,p,{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},()=>2);
 s=executeBattle(s,'bot',{type:'initiative'},()=>19);
 s=executeBattle(s,'p1',{type:'ew',defensive:8});
 s=executeBattle(s,'bot',{type:'ew'});
 assert.equal(s.phase,'movement');
 return s;
}
const observation=s=>aiObservation(s,'bot',s.ships[1],'move');
function facingCopy(ship,facing){
 const copy=structuredClone(ship);copy.facing=facing;
 Object.assign(t(copy).movement.state,{facing,motionFacing:facing,pivotActive:false,pivotInProgress:false});
 return copy;
}
function replay(o,actions){
 let ship=structuredClone(o.ownShip);
 for(const action of actions){
  const legal=movementOptions(ship,o.turn,o.mapPreset).flatMap(x=>x.choices);
  assert.ok(legal.some(c=>JSON.stringify(c.action)===JSON.stringify(action)),'every chosen primitive is a normal player option');
  const r=applyVorchanStage({ship,privateState:ship.private_state,action,turn:o.turn,mapBounds:map,allowExit:false});
  assert.ok((r.movement.history.at(-1)?.path??[]).every(p=>boardContains(map,p)));
  assert.equal(r.nextPrivateState.trial.movement.pendingOverthrustChecks.length,0);
  ship={...ship,...r.nextShip,private_state:r.nextPrivateState};
 }
 const remaining=t(ship).movement.state.remaining;
 if(remaining){
  const r=applyVorchanStage({ship,privateState:ship.private_state,action:{type:'advance',hexes:remaining},turn:o.turn,mapBounds:map,allowExit:false});
  ship={...ship,...r.nextShip,private_state:r.nextPrivateState};
 }
 return ship;
}
test('bounded search turns a rear-facing Vorchan into a better firing position without modifying its observation',()=>{
 const o=observation(fixture()),before=structuredClone(o);
 const plan=searchTacticalMovement(o,'a');
 assert.ok(plan.best.actions.length>0);
 assert.ok(plan.best.score>plan.baseline.score);
 assert.ok(plan.best.expectedDamage>plan.baseline.expectedDamage);
 assert.ok(plan.best.actions.length<=AI_TACTICS.depth);
 assert.ok(plan.evaluated<=AI_TACTICS.candidates);
 const result=replay(o,plan.best.actions);
 assert.deepEqual(result,plan.best.finalShip);
 assert.deepEqual(o,before);
 assert.deepEqual(searchTacticalMovement(o,'a').best.actions,plan.best.actions);
});
test('operational port weapons can favour an off-nose firing position on the Primus',()=>{
 const s=fixture({libraryId:'centauri-primus-v3-2e-sf',facing:1,eq:9,er:11}),ship=s.ships[1],trial=t(ship),h=hullProfile(trial.libraryId);
 for(const m of h.weaponMounts.filter(x=>!['laser_1','laser_2'].includes(x.id)))trial.condition.damage.tracks[m.id].marked=h.scs.systems.find(x=>x.id===m.id).boxes;
 ship.private_state.trial=projectTrial(trial,s.turn);
 const o=observation(s),context=tacticalContext(o,'a');
 assert.ok(context.profiles.length>0);
 assert.ok(context.profiles.every(p=>['laser_1','laser_2'].includes(p.mount.id)));
 const nose=scoreTacticalPosition(context,facingCopy(o.ownShip,1)),port=scoreTacticalPosition(context,facingCopy(o.ownShip,2));
 assert.ok(port.arcFraction>nose.arcFraction);
 assert.ok(port.expectedDamage>nose.expectedDamage);
 assert.ok(port.score>nose.score);
});
test('slides and pivots are legal alternatives during an outstanding turn delay, and keep separate motion and hull headings',()=>{
 const s=fixture({facing:0,speed:2}),ship=s.ships[1],state=t(ship).movement.state;
 Object.assign(state,{turnDelayRemaining:1,turnDelayOriginal:1,hexesSinceTurn:0,started:true});
 const choices=movementOptions(ship,s.turn,'standard',null,{tacticalSearch:true,allocationLimit:AI_TACTICS.allocationLimit,previewBudget:AI_TACTICS.previewBudget}).flatMap(x=>x.choices);
 assert.ok(!choices.some(c=>c.action.type==='turn'));
 const slide=choices.find(c=>c.action.type==='slide'&&!c.overthrust.length);
 const pivot=choices.find(c=>c.action.type==='pivot-start'&&!c.overthrust.length);
 assert.ok(slide&&pivot);
 assert.equal(slide.preview.movement.remaining,state.remaining-1);
 assert.equal(pivot.preview.movement.motionFacing,state.motionFacing);
 assert.notEqual(pivot.preview.movement.facing,state.facing);
 const o=observation(s),plan=searchTacticalMovement(o,'a');
 if(plan.best.actions.length)replay(o,plan.best.actions);
});
test('optimal stationary firing position does not oscillate or spend unnecessary thrust',()=>{
 const o=observation(fixture({facing:1}));
 const plan=searchTacticalMovement(o,'a');
 assert.deepEqual(plan.best.actions,[]);
 assert.equal(aiNavigationCommand(o,{type:'movement-done'},'a').command.type,'movement-done');
});
test('search respects zero voluntary manoeuvre budget and ignores concealed contacts',()=>{
 const o=observation(fixture({facing:4}));
 assert.deepEqual(searchTacticalMovement(o,'a',{voluntaryRemaining:0}).best.actions,[]);
 assert.equal(searchTacticalMovement({...o,enemies:o.enemies.map(e=>({...e,contactOnly:true}))},'a'),null);
});
test('satellite combat pivot improves firing geometry within its authoritative allowed facings',()=>{
 let s=fixture({libraryId:'narn-tgan-v2-2e-sf',facing:4});
 let seed=87;const die=sides=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+seed%sides;};
 for(let i=0;i<80&&s.phase!=='combat_pivot';i++){
  const actor=requiredActors(s)[0];assert.ok(actor,'satellite battle must advance');
  s=executeResearchStep({...s,journal:[]},actor,null,die);
 }
 assert.equal(s.phase,'combat_pivot');
 // Compare all initial orientations; the T'Gan has side-facing weapons,
 // so a particular nominal rear facing need not be the least useful one.
 let improved=0,held=0;
 for(let initial=0;initial<6;initial++){
  const copy=structuredClone(s),ship=copy.ships[1],h=hullProfile(t(ship).libraryId);
  ship.facing=initial;if(t(ship).movement?.state)Object.assign(t(ship).movement.state,{facing:initial,motionFacing:initial});
  const option=satellitePivotOptions(copy,hullProfile,effectiveCondition).find(x=>x.shipId==='b');assert.ok(option);
  const o=observation(copy),before=structuredClone(o),facing=chooseSatelliteCombatPivot(o,option.facings,'a');
  assert.deepEqual(o,before);
  if(facing===null){held++;continue;}
  improved++;assert.ok(option.facings.includes(facing));
  const result=applySatellitePivot(h,ship,copy.turn,facing);
  assert.equal(result.facing,facing);assert.equal(result.thrustSpent,0);
  assert.equal(satellitePivotOptions(copy,hullProfile,effectiveCondition).some(x=>x.shipId==='b'),false);
 }
 assert.ok(improved>0,'at least one orientation must benefit from a legal pivot');
 assert.ok(held>0,'an optimal orientation must not waste its pivot');
});

test('ballistic guidance rewards legal positions only while target remains within original launch range',()=>{
 const o=observation(fixture({facing:1})),ship=o.ownShip;
 const baseline=scoreTacticalPosition(tacticalContext(o,'a'),ship);
 const salvo={targetId:'a',count:1,origin:{q:6,r:10},maximumTravelRange:25};
 const guided={...o,ownBallistics:[salvo]};
 const before=structuredClone(guided);
 assert.equal(scoreTacticalPosition(tacticalContext(guided,'a'),ship).score,baseline.score+2);
 const distant={...guided,ownBallistics:[{...salvo,origin:{q:0,r:0},maximumTravelRange:1}]};
 assert.equal(scoreTacticalPosition(tacticalContext(distant,'a'),ship).score,baseline.score);
 assert.deepEqual(guided,before);
 const plan=searchTacticalMovement(guided,'a');
 replay(guided,plan.best.actions);
 assert.deepEqual(guided,before);
});

import {shipAIRole} from '../shared/battle-ai-roles.mjs';
import {baseRotationOptions} from '../shared/starbase-rules.mjs';
test('armed Freedom installations take stationary combat role before civilian classification',()=>{
 for(const id of ['civilian-freedom-station','civilian-freedom-station-2258']){
  const h=hullProfile(id);assert.equal(h.automaticCombatReady,true);assert.equal(shipAIRole(h),'stationary-combat');
  assert.equal(shipAIRole({...h,weaponMounts:[]}), 'civilian');
  const ownShip={id:'station',private_state:{trial:{libraryId:id,movement:{turn:1,state:{remaining:0}}}}};
  assert.deepEqual(aiNavigationCommand({ownShip,turn:1,missionGoal:{q:5,r:5,radius:0}}, {type:'move'}, 'enemy'),{command:{type:'movement-done'},reason:'stationary-installation-hold'});
 }
 assert.deepEqual(baseRotationOptions(hullProfile('civilian-freedom-station-2258')),['clockwise']);
 assert.equal(shipAIRole({name:'Merchant Freighter',faction:'Civilian'}),'civilian');
});
