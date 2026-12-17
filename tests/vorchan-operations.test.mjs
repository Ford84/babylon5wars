import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {movementOptions,manualTurnControls} from '../shared/movement-options.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {enableOperations,SHUTTLE,jumpAvailability,hangarOptions,applyHangar,openJumpPoint,closePoint,vortexClosure,entryOptions,enterJump,newShuttleMovement,moveShuttle} from '../shared/vorchan-operations.mjs';
const rows=()=>[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
function battle(){return createBattle(rows(),[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});}
const run=(s,p,c,die=()=>1)=>executeBattle(s,p,c,die);
function initial(s){for(const p of ['p1','p2'])s=run(s,p,{type:'power'});for(const p of ['p1','p2'])for(const x of [s.ships.find(x=>x.owner_id===p),...s.shuttles.filter(x=>x.owner_id===p&&x.status==='deployed')])s=run(s,p,{type:'initiative',unitId:x.id},()=>p==='p1'?1:20);for(const p of ['p1','p2'])if(requiredActors(s).includes(p)&&s.phase==='ew_commit')s=run(s,p,{type:'ew'});return s;}
function noCombat(s){while(s.phase==='movement'){const p=requiredActors(s)[0],id=battleView(s,p).movingUnitId,x=[...s.ships,...s.shuttles].find(x=>x.id===id),remaining=x.kind==='shuttle'?x.movement.remaining:x.private_state.trial.movement.state.remaining;s=run(s,p,remaining?{type:'move',action:x.kind==='shuttle'?{type:'advance'}:{type:'advance',hexes:remaining}}:{type:'movement-done'});}for(const p of ['p1','p2'])if(s.phase==='fire_commit'&&requiredActors(s).includes(p))s=run(s,p,{type:'fire',fire:{shots:[]}});return s;}
test('jump formation is before movement, becomes usable next turn, and closes with 16-turn recharge',()=>{
 let s=initial(battle());assert.equal(s.phase,'jump_formation');s=run(s,'p1',{type:'jump',open:true,q:4,r:9,facing:3});assert.equal(s.jumpPoints[0].status,'forming');assert.throws(()=>run(s,'p1',{type:'jump',open:true,q:4,r:9,facing:3}),/Wait/);s=run(s,'p2',{type:'jump',open:false});assert.equal(s.phase,'movement');s=noCombat(s);assert.equal(s.phase,'hangar');assert.equal(s.jumpPoints[0].status,'open');assert.equal(s.jumpPoints[0].activeTurn,2);for(const p of ['p1','p2'])s=run(s,p,{type:'hangar'});assert.equal(s.turn,2);s=initial(s);assert.equal(s.phase,'jump_formation');assert.equal(requiredActors(s).includes('p1'),false);s=run(s,'p2',{type:'jump',open:false});s=noCombat(s);assert.equal(s.phase,'vortex_closure');s=run(s,'p1',{type:'vortex',maintain:false});assert.equal(s.ships[0].private_state.trial.jump.readyTurn,18);assert.equal(s.jumpPoints[0].status,'closed');
});
test('launches inherit state, next-turn initiative penalties apply, and shuttles move in unit initiative order',()=>{
 let s=initial(battle());for(const p of ['p1','p2'])s=run(s,p,{type:'jump',open:false});s=noCombat(s);const ids=s.shuttles.filter(x=>x.owner_id==='p1').map(x=>x.id);s=run(s,'p1',{type:'hangar',launch:ids});s=run(s,'p2',{type:'hangar'});assert.equal(s.turn,2);assert.equal(s.shuttles[0].status,'deployed');assert.deepEqual([s.shuttles[0].q,s.shuttles[0].r,s.shuttles[0].facing,s.shuttles[0].speed],[3,10,0,0]);s=initial(s);assert.equal(s.ships[0].private_state.trial.initiative.modifiers.hangar,-4);assert.equal(s.shuttles[0].initiative.modifiers.launch,-10);for(const p of ['p1','p2'])s=run(s,p,{type:'jump',open:false});assert.equal(battleView(s,'p1').movingUnitId,ids[0]);s=run(s,'p1',{type:'move',action:{type:'speed',change:1}});s=run(s,'p1',{type:'move',action:{type:'advance'}});assert.deepEqual([s.shuttles[0].q,s.shuttles[0].r],[4,9]);assert.throws(()=>run(s,'p2',{type:'move',action:{type:'advance'}}),/Wait/);s=run(s,'p1',{type:'movement-done'});assert.equal(battleView(s,'p1').movingUnitId,ids[1]);
});
test('jump placement, damaged-engine risk, entry side and maximum lifetime are enforced',()=>{
 const s=battle(),ship=s.ships[0];ship.private_state.trial.powerAllocation={turn:1,deactivated:[]};assert.throws(()=>openJumpPoint(s,ship,{q:15,r:15,facing:0},()=>100),/four/);ship.private_state.trial.condition.damage.tracks.jump_aft_centre.marked=1;assert.equal(jumpAvailability(s,ship).risk,6);openJumpPoint(s,ship,{q:4,r:9,facing:3},()=>17);const p=s.jumpPoints[0];p.status='open';s.turn=2;Object.assign(ship,{q:4,r:9});s.lastHexEntry.a={q:3,r:10};assert.equal(entryOptions(s,ship).length,1);assert.throws(()=>enterJump(s,ship,'other'),/marked entry/);enterJump(s,ship,p.id);assert.equal(ship.escaped,true);assert.equal(p.forcedClose,true);
 const x=battle();x.ships[0].private_state.trial.condition.damage.tracks.jump_aft_centre.marked=8;const result=openJumpPoint(x,x.ships[0],{q:3,r:10,facing:0},()=>50);assert.equal(result.exploded,true);assert.equal(x.jumpPoints.length,0);
 const y=battle();openJumpPoint(y,y.ships[0],{q:3,r:10,facing:0},()=>100);y.jumpPoints[0].status='open';y.turn=5;assert.throws(()=>vortexClosure(y,y.ships[0],true),/must close/);
});
test('hangar rate, loss of occupied boxes, pivot prohibition and recovery conditions are enforced',()=>{
 const s=battle(),ship=s.ships[0],ids=s.shuttles.filter(x=>x.owner_id==='p1').map(x=>x.id);assert.equal(hangarOptions(s,ship).rate,2);ship.private_state.trial.movement={state:{pivotTurn:1}};assert.equal(hangarOptions(s,ship).available,false);assert.throws(()=>applyHangar(s,ship,{launch:ids}),/Pivoted/);ship.private_state.trial.movement.state={};applyHangar(s,ship,{launch:[ids[0]]});assert.deepEqual(hangarOptions(s,ship).recover,[ids[0]]);s.shuttles[0].speed=5;assert.deepEqual(hangarOptions(s,ship).recover,[]);ship.private_state.trial.condition.effects.hangarCollapse=2;assert.equal(hangarOptions(s,ship).rate,0);
});
test('shuttle movement uses four thrust, inertia through pivots, turn delay and per-hex cost',()=>{
 const s=battle(),x=s.shuttles[0];x.status='deployed';x.speed=3;newShuttleMovement(x);let n=moveShuttle(x,{type:'pivot',steps:1});assert.equal(n.facing,1);assert.equal(n.motionFacing,0);assert.throws(()=>moveShuttle(n,{type:'speed',change:1}),/before movement/);n=moveShuttle(n,{type:'advance'});assert.deepEqual([n.q,n.r],[4,9]);n=moveShuttle(n,{type:'turn',direction:1});assert.equal(n.facing,1);assert.equal(n.motionFacing,1);assert.equal(n.movement.turnDelay,1);assert.throws(()=>moveShuttle(n,{type:'turn',direction:1}),/delay/);assert.equal(SHUTTLE.boxes,10);
});
test('Vorchan attacks can target a deployed shuttle, skip location rolls, and persist its ten-box damage',()=>{
 let s=battle();const x=s.shuttles.find(x=>x.owner_id==='p2');Object.assign(x,{status:'deployed',q:6,r:7,facing:3,motionFacing:3});s=initial(s);for(const p of ['p1','p2'])s=run(s,p,{type:'jump',open:false});
 while(s.phase==='movement')s=run(s,requiredActors(s)[0],{type:'movement-done'});
 const shot={shipId:'a',targetId:x.id,mountId:'twin_nose_port',gun:1,role:'offensive',order:1};s=run(s,'p1',{type:'fire',fire:{shots:[shot]}});s=run(s,'p2',{type:'fire',fire:{shots:[]}});
 const step=(type,die=()=>1)=>{const r=s.resolution;s=run(s,r.actorId,{type,stage:r.stage,attackId:r.attack.id},die);};
 step('combat-roll');assert.equal(s.resolution.attack.hit,true);assert.equal(s.resolution.attack.breakdown.baseDefence,8);assert.equal(s.resolution.attack.breakdown.fireControl,6);step('combat-ok');assert.equal(s.resolution.stage,'damage_roll');step('combat-roll',()=>8);assert.equal(s.resolution.trace[0].marked,10);step('combat-ok');assert.equal(s.shuttles.find(y=>y.id===x.id).status,'destroyed');assert.equal(s.shuttles.find(y=>y.id===x.id).damage,10);
});
test('maintaining forces weapon shutdown, prevents purchased power, and intact engines cannot be deactivated',()=>{
 let s=initial(battle());s=run(s,'p1',{type:'jump',open:true,q:3,r:10,facing:0});s=run(s,'p2',{type:'jump',open:false});s=noCombat(s);for(const p of ['p1','p2'])s=run(s,p,{type:'hangar'});s=initial(s);s=run(s,'p2',{type:'jump',open:false});s=noCombat(s);s=run(s,'p1',{type:'vortex',maintain:true});for(const p of ['p1','p2'])if(s.phase==='hangar'&&requiredActors(s).includes(p))s=run(s,p,{type:'hangar'});assert.equal(s.turn,3);
 assert.throws(()=>run(s,'p1',{type:'power',purchasedThrust:1}),/all spare power/);assert.throws(()=>run(s,'p2',{type:'power',deactivated:['jump_aft_centre']}),/50%/);s=run(s,'p1',{type:'power'});assert.deepEqual(s.ships[0].private_state.trial.powerAllocation.deactivated,['plasma_forward','twin_nose_port','twin_nose_starboard']);assert.equal(s.ships[0].private_state.trial.powerAllocation.availablePower,0);assert.equal(hangarOptions(s,s.ships[0]).available,false);
});
test('shuttle extended turns carry across turns, slides require intervening straight travel, and 180° pivots preserve motion',()=>{
 const x=battle().shuttles[0];x.speed=15;newShuttleMovement(x);let n=moveShuttle(x,{type:'extended-start',direction:1,initialThrust:2});assert.throws(()=>moveShuttle(n,{type:'extended-complete'}));newShuttleMovement(n);n=moveShuttle(n,{type:'extended-complete'});assert.equal(n.facing,1);assert.equal(n.movement.spent,3);assert.equal(n.movement.turnDelay,5);
 const y=battle().shuttles[0];y.speed=3;newShuttleMovement(y);let z=moveShuttle(y,{type:'slide',direction:1});assert.throws(()=>moveShuttle(z,{type:'slide',direction:1}),/slide/);z=moveShuttle(z,{type:'advance'});assert.throws(()=>moveShuttle(z,{type:'slide',direction:-1}),/slide/);z=moveShuttle(z,{type:'slide',direction:1});assert.equal(z.movement.remaining,0);
 let p=moveShuttle(y,{type:'pivot',steps:3});assert.equal(p.speed,-3);assert.equal(p.motionFacing,3);p=moveShuttle(p,{type:'advance'});assert.deepEqual([p.q,p.r],[4,9]);
});
test('jump deactivation recharges at ten times delay and partial hangar loss requires a real casualty choice',()=>{
 let s=battle();s.ships[0].private_state.trial.condition.damage.tracks.jump_aft_centre.marked=9;s=run(s,'p1',{type:'power',deactivated:['jump_aft_centre']});assert.equal(s.ships[0].private_state.trial.jump.powered,false);
 s.phase='power';s.turn=2;s.locks={};s=run(s,'p1',{type:'power'});assert.equal(s.ships[0].private_state.trial.jump.readyTurn,162);
 const x=battle(),ship=x.ships[0];ship.private_state.trial.condition.damage.tracks.hangar.marked=1;const o=hangarOptions(x,ship);assert.equal(o.capacity,1);assert.equal(o.lossRequired,1);assert.throws(()=>applyHangar(x,ship,{launch:[o.aboard[0]]}),/occupied/);applyHangar(x,ship,{loss:[o.aboard[0]],launch:[o.aboard[1]]});assert.equal(x.shuttles[0].status,'destroyed');assert.equal(x.shuttles[1].status,'deployed');
});

test('fleet movement retains the current ship for a legal final-hex turn until explicitly finished',()=>{
 let s=initial(battle());for(const p of ['p1','p2'])s=run(s,p,{type:'jump',open:false});
 assert.equal(s.phase,'movement');
 const p=requiredActors(s)[0],id=battleView(s,p).movingUnitId,ship=s.ships.find(x=>x.id===id);
 assert.ok(ship);ship.speed=2;Object.assign(ship.private_state.trial.movement.state,{speed:2,remaining:2,moved:0,started:false,turnDelayRemaining:0});
 s=run(s,p,{type:'move',action:{type:'advance',hexes:2}});
 const active=()=>s.ships.find(x=>x.id===id);
 assert.equal(battleView(s,p).movingUnitId,id);assert.equal(active().private_state.trial.movement.state.remaining,0);
 const state=active().private_state.trial.movement.state;
 const turn=manualTurnControls(movementOptions(active(),s.turn,s.mapPreset,null,{compactAllocations:true}),state).port.choices[0];
 const before=[active().q,active().r,active().speed,active().facing];
 s=run(s,p,{type:'move',action:turn.action,advanceAfter:0});
 assert.deepEqual([active().q,active().r,active().speed],before.slice(0,3));assert.equal(active().facing,(before[3]+5)%6);
 assert.equal(battleView(s,p).movingUnitId,id);assert.ok(!s.unitLocks[id]);
 s=run(s,p,{type:'movement-done'});assert.ok(s.unitLocks[id]);assert.notEqual(battleView(s,p).movingUnitId,id);
});

import {advanceHex} from '../shared/movement-rules.mjs';
import {noteEntry,newFighterMovement} from '../shared/vorchan-operations.mjs';
import {newFighterFlight,RAZIK_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
import {inheritJumpApproach} from '../shared/jump-point-placement.mjs';
const activePoint=(s,ship,point,facing)=>({id:'test-vortex',shipId:ship.id,owner_id:ship.owner_id,kind:'jump-point',label:'Test Jump Point',...point,facing,status:'open',openedTurn:s.turn-1,activeTurn:s.turn,sourceEnvironment:'normal-space',destinationEnvironment:'hyperspace'});
function transitFixture(){let s=initial(battle());for(const p of ['p1','p2'])s=run(s,p,{type:'jump',open:false});assert.equal(s.phase,'movement');return s;}
test('all six recorded approach sides, wrong side, inactive vortex, stationary occupant, save/load and creator closure',()=>{
 for(let facing=0;facing<6;facing++){
  const s=battle(),ship=s.ships[0],point={q:10,r:15};Object.assign(ship,point,{facing:(facing+2)%6});const vortex=activePoint(s,ship,point,facing);s.jumpPoints=[vortex];
  assert.equal(entryOptions(s,ship).length,0);
  noteEntry(s,ship,advanceHex(point,(facing+1)%6));assert.equal(entryOptions(s,ship).length,0);
  noteEntry(s,ship,advanceHex(point,facing));vortex.status='forming';assert.equal(entryOptions(s,ship).length,0);
  vortex.status='open';vortex.activeTurn=s.turn+1;assert.equal(entryOptions(s,ship).length,0);
  vortex.activeTurn=s.turn;const saved=JSON.parse(JSON.stringify(s)),unit=saved.ships[0];assert.equal(entryOptions(saved,unit).length,1);
  // A stationary pivot does not erase the real recorded approach.
  noteEntry(saved,unit,point);assert.equal(entryOptions(saved,unit).length,1);
  enterJump(saved,unit,vortex.id);assert.equal(unit.escaped,true);assert.equal(saved.unitLocks[unit.id],true);assert.equal(saved.jumpPoints[0].forcedClose,true);assert.equal(saved.jumpPoints[0].status,'open');assert.equal(entryOptions(saved,unit).length,0);
 }
});
test('ship continuous travel pauses at enemy vortex, view is owner-only, decline continues and explicit entry consumes remaining travel',()=>{
 for(const accept of [false,true]){
  let s=transitFixture();const player=requiredActors(s)[0],id=battleView(s,player).movingUnitId,ship=s.ships.find(u=>u.id===id),enemy=s.ships.find(u=>u.id!==id),heading=ship.facing,point=advanceHex(ship,heading);
  ship.speed=3;Object.assign(ship.private_state.trial.movement.state,{speed:3,remaining:3,moved:0,started:false,turnDelayRemaining:0});
  s.jumpPoints=[activePoint(s,enemy,point,(heading+3)%6)];
  assert.throws(()=>run(s,player,{type:'move',action:{type:'advance',hexes:4}}),/Invalid movement segment/);
  s=run(s,player,{type:'move',action:{type:'advance',hexes:3}});
  let unit=s.ships.find(u=>u.id===id);assert.deepEqual([unit.q,unit.r],[point.q,point.r]);assert.equal(unit.private_state.trial.movement.state.remaining,2);
  assert.equal(battleView(s,player).entryPoints.length,1);assert.equal(battleView(s,enemy.owner_id).entryPoints.length,0);
  assert.throws(()=>run(s,enemy.owner_id,{type:'enter-jump',pointId:'test-vortex'}),/Wait/);
  if(accept){s=run(s,player,{type:'enter-jump',pointId:'test-vortex'});unit=s.ships.find(u=>u.id===id);assert.equal(unit.escaped,true);assert.equal(unit.private_state.trial.movement.state.remaining,0);}
  else{s=run(s,player,{type:'move',action:{type:'advance',hexes:2}});unit=s.ships.find(u=>u.id===id);assert.equal(!!unit.withdrawn,false);const dest=advanceHex(advanceHex(point,heading),heading);assert.deepEqual([unit.q,unit.r],[dest.q,dest.r]);assert.equal(unit.private_state.trial.movement.state.remaining,0);}
 }
});
test('deployed fighters and shuttles pause straight travel on a valid active vortex; entry is optional and owner-authorised',()=>{
 for(const kind of ['shuttle','fighter-flight'])for(const accept of [false,true]){
  let s=transitFixture(),carrier=s.ships[0],unit;
  if(kind==='shuttle')unit=s.shuttles.find(u=>u.carrierId===carrier.id);
  else{unit={...newFighterFlight(RAZIK_FLIGHT_DATA.id,2),id:'test-flight',kind,owner_id:carrier.owner_id,carrierId:carrier.id,label:'Test Flight'};s.fighterFlights.push(unit);}
  Object.assign(unit,{q:10,r:15,facing:0,motionFacing:0,speed:3,status:'deployed',scenarioDeployed:true});
  if(kind==='shuttle')newShuttleMovement(unit,s.turn);else newFighterMovement(unit,s.turn);
  s.unitMoveOrder=[unit.id,...s.unitMoveOrder.filter(id=>id!==unit.id)];s.unitLocks={};const id=unit.id,point=advanceHex(unit,0),player=unit.owner_id;
  s.jumpPoints=[activePoint(s,carrier,point,3)];
  s=run(s,player,{type:'move',action:{type:'advance',hexes:3}});
  unit=(kind==='shuttle'?s.shuttles:s.fighterFlights).find(u=>u.id===id);
  assert.equal(unit.movement.remaining,2);assert.deepEqual([unit.q,unit.r],[point.q,point.r]);assert.equal(battleView(s,player).entryPoints.length,1);
  if(accept){s=run(s,player,{type:'enter-jump',pointId:'test-vortex'});unit=(kind==='shuttle'?s.shuttles:s.fighterFlights).find(u=>u.id===id);assert.equal(unit.status,'escaped');assert.equal(unit.movement.remaining,0);assert.equal(s.unitLocks[id],true);}
  else{s=run(s,player,{type:'move',action:{type:'advance',hexes:2}});unit=(kind==='shuttle'?s.shuttles:s.fighterFlights).find(u=>u.id===id);assert.equal(unit.status,'deployed');assert.equal(unit.movement.remaining,0);}
 }
});
test('old approach cannot be used after relocation; relaunch replaces prior sortie evidence',()=>{
 const s=battle(),ship=s.ships[0],craft=s.shuttles[0],point={q:10,r:15};
 Object.assign(ship,point);noteEntry(s,ship,advanceHex(point,3));Object.assign(craft,{...point,status:'deployed'});inheritJumpApproach(s,craft,ship);s.jumpPoints=[activePoint(s,ship,point,3)];assert.equal(entryOptions(s,craft).length,1);
 Object.assign(craft,advanceHex(point,0));assert.equal(entryOptions(s,craft).length,0);
 Object.assign(ship,{q:5,r:5});Object.assign(craft,{q:5,r:5});inheritJumpApproach(s,craft,ship);assert.equal(s.lastHexEntry[craft.id],undefined);assert.equal(s.lastJumpEntry[craft.id],undefined);
});
