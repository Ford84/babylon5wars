import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {jumpClosureReason,settleJumpClosure,closePoint,vortexClosure,checkMaintainedJump,checkPointRange,noteEntry,entryOptions,enterJump} from '../shared/jump-operations.mjs';
import {recordVortexTransit,finishVortexTransits,pendingVortexTransits,settleVortexOrders,validateVortexOrders,vortexDisruptorOptions} from '../shared/shadow-vortex-battle.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {forcedStep} from '../shared/forced-jump-entry.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {RAZIK_FLIGHT_DATA,newFighterFlight} from '../shared/centauri-combat-data.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
function make(){const rows=[['a','p1',5,5],['b','p2',15,15]].map(([id,owner_id,q,r])=>({id,owner_id,label:id,q,r,facing:1,speed:0,private_state:{trial:newVorchanTrialState(id,owner_id,q,r,1)}}));return createBattle(rows,players,'standard',{operations:true});}
function point(s,ship=s.ships[0],extras={}){const p={id:'v',kind:'jump-point',shipId:ship.id,owner_id:ship.owner_id,label:'Vortex',q:ship.q,r:ship.r,facing:4,status:'open',openedTurn:1,activeTurn:2,sourceEnvironment:'normal-space',destinationEnvironment:'hyperspace',...extras};s.jumpPoints=[p];return p;}
function unit(id,owner,libraryId,q=10,r=10){const hull=hullProfile(libraryId);assert.ok(hull,libraryId);return {id,owner_id:owner,label:id,q,r,facing:1,speed:0,public_state:{libraryId},private_state:{trial:{libraryId,condition:newCondition(libraryId),jump:{readyTurn:1,powered:true},powerAllocation:{turn:2,deactivated:[],reactorShutdown:false},movement:{turn:2,state:{moved:0,remaining:0,q,r}},weaponReadiness:initialWeaponHistory(1,libraryId)}}};}
test('formation stays inactive until next turn; closure after fourth usable turn and recharge starts only once',()=>{
 const s=make(),ship=s.ships[0],p=point(s,ship,{status:'forming'});s.turn=1;settleJumpClosure(s);assert.equal(p.status,'open');assert.equal(p.activeTurn,2);
 assert.throws(()=>vortexClosure(s,ship,false),/No active/);
 for(let turn=2;turn<=4;turn++){s.turn=turn;assert.equal(jumpClosureReason(s,p),null);vortexClosure(s,ship,true);settleJumpClosure(s);assert.equal(p.status,'open');}
 s.turn=5;settleJumpClosure(s);assert.equal(p.status,'closed');assert.equal(p.closedTurn,5);assert.equal(ship.private_state.trial.jump.readyTurn,21);assert.equal(ship.private_state.trial.jump.maintaining,false);
 s.turn=6;assert.equal(closePoint(s,p),false);assert.equal(ship.private_state.trial.jump.readyTurn,21);assert.equal(s.journal.filter(x=>x.type==='jump_point_closed').length,1);
});
test('destroyed or unpowered generator aborts formation and range departure cannot be undone by returning',()=>{
 for(const why of ['destroyed','power','range']){
  const s=make(),ship=s.ships[0],p=point(s,ship,{status:'forming'}),t=ship.private_state.trial;
  if(why==='destroyed')t.condition.damage.shipDestroyed=true;
  if(why==='power')t.jump.powered=false;
  if(why==='range'){ship.q+=5;checkPointRange(s,ship);ship.q-=5;}
  settleJumpClosure(s);assert.equal(p.status,'closed');assert.ok(p.closeReason);assert.equal(s.journal.filter(x=>x.type==='jump_point_activated').length,0);
 }
});
test('damaged maintained engine checks once in formation; final usable turn still checks; explosion forces closure',()=>{
 const s=make(),ship=s.ships[0],p=point(s,ship),t=ship.private_state.trial,engine=hullProfile(t.libraryId).scs.systems.find(x=>x.kind==='jump-engine');
 t.jump.maintaining=true;t.condition.damage.tracks[engine.id].marked=1;s.turn=5;let count=0;
 assert.equal(checkMaintainedJump(s,ship,()=>{count++;return 100;}).exploded,false);checkMaintainedJump(s,ship,()=>{count++;return 100;});assert.equal(count,1);
 s.turn=6;assert.equal(checkMaintainedJump(s,ship,()=>1).exploded,true);assert.equal(p.forcedClose,true);settleJumpClosure(s);assert.equal(p.status,'closed');
});
test('Vorlon paid maintenance can continue beyond four turns; autonomous generator cannot maintain',()=>{
 const s=make(),v=unit('v','p1','vorlon-battle-destroyer-v2-2e-sf',5,5);s.ships[0]=v;const p=point(s,v);s.turn=8;
 assert.equal(jumpClosureReason(s,p),null);vortexClosure(s,v,true);settleJumpClosure(s);assert.equal(p.status,'open');
 v.private_state.trial.vorlonAutonomous=true;assert.match(jumpClosureReason(s,p),/Autonomous/);settleJumpClosure(s);assert.equal(p.status,'closed');
});
test('creator entry begins collapse but followers may still enter before normal closure',()=>{
 const s=make(),a=s.ships[0],b=s.ships[1],p=point(s,a);s.turn=2;
 Object.assign(b,{q:p.q,r:p.r});noteEntry(s,a,advanceHex(p,p.facing));noteEntry(s,b,advanceHex(p,p.facing));
 enterJump(s,a,p.id);assert.equal(p.forcedClose,true);assert.equal(p.status,'open');assert.equal(entryOptions(s,b).length,1);enterJump(s,b,p.id);settleJumpClosure(s);assert.equal(p.status,'closed');
});
function disruptorFixture(){
 const s=make(),shadow=unit('shadow','p2','shadow-cruiser-v2-2e-sf',12,12),mount=hullProfile(shadow.public_state.libraryId).weaponMounts.find(m=>m.weaponId==='vortex-disruptor');
 const xy=Array.from({length:6},(_,i)=>advanceHex(shadow,i)).find(p=>physicalMountArc({shooter:shadow,target:p,arc:mount.arc}).allowed);
 assert.ok(xy);shadow.private_state.trial.weaponReadiness[mount.id][1]={lastFiredTurn:-3,lastActivatedTurn:-3};
 const gen=s.ships[0],ordinary=s.ships[1],vorlon=unit('vorlon','p1','vorlon-transport-v2-2e-sf',xy.q,xy.r);
 Object.assign(gen,xy);Object.assign(ordinary,xy);ordinary.owner_id='p1';
 for(const u of [gen,ordinary])Object.assign(u.private_state.trial.movement??={}, {turn:2,state:{moved:2,remaining:0,q:xy.q,r:xy.r}});
 s.ships.push(shadow,vorlon);s.turn=2;s.phase='fire_resolution';
 const p=point(s,gen,{...xy,facing:4});
 return {s,shadow,mount,ordinary,vorlon,p};
}
test('Disruptor hit destroys ordinary and small craft, Vorlon escapes on threshold, collapse stops entry and closes at segment',()=>{
 const {s,shadow,mount,ordinary,vorlon,p}=disruptorFixture();
 // Position the generator adjacent to its point, not inside an enormous unit.
 const craft={...newFighterFlight(RAZIK_FLIGHT_DATA.id,2),id:'f',kind:'fighter-flight',owner_id:'p1',status:'deployed',q:p.q,r:p.r,facing:1,movement:{remaining:0},carrierId:'a'};s.fighterFlights.push(craft);
 for(const u of [ordinary,vorlon,craft]){noteEntry(s,u,advanceHex(p,p.facing));enterJump(s,u,p.id);}
 const options=vortexDisruptorOptions(s,shadow);const o=options.find(x=>x.pointId===p.id&&x.mountId===mount.id);assert.ok(o);
 s.declarations=[{fire:{vortexOrders:validateVortexOrders(s,shadow,[{mountId:mount.id,pointId:p.id}])}}];
 const hit=o.targetNumber-2;let n=0;settleVortexOrders(s,()=>++n===1?hit:2);
 assert.equal(ordinary.private_state.trial.condition.damage.shipDestroyed,true);assert.equal(craft.status,'destroyed');assert.ok(craft.fighters.every(f=>f.destroyed));assert.equal(vorlon.escaped,true);assert.equal(p.status,'open');assert.equal(p.disrupted,true);
 noteEntry(s,s.ships[0],advanceHex(p,p.facing));assert.equal(entryOptions(s,s.ships[0]).length,0);settleJumpClosure(s);assert.equal(p.status,'closed');assert.equal(p.closeReason,'Vortex Disrupted');
});
test('Disruptor miss does not kill occupants; late forced travel finalises safely without another fire roll',()=>{
 const {s,shadow,mount,ordinary,vorlon,p}=disruptorFixture();
 noteEntry(s,ordinary,advanceHex(p,p.facing));enterJump(s,ordinary,p.id);assert.equal(pendingVortexTransits(s),true);
 const o=vortexDisruptorOptions(s,shadow).find(x=>x.mountId===mount.id);assert.ok(o);
 s.declarations=[{fire:{vortexOrders:validateVortexOrders(s,shadow,[{mountId:mount.id,pointId:p.id}])}}];
 let rolls=0;settleVortexOrders(s,()=>{rolls++;return 20;});assert.equal(p.disrupted,undefined);assert.equal(ordinary.escaped,false);
 forcedStep(s,vorlon,advanceHex(p,p.facing));enterJump(s,vorlon,p.id);assert.equal(s.shadowVortexTransits.find(x=>x.id===vorlon.id).distanceMoved,1);
 finishVortexTransits(s);assert.equal(pendingVortexTransits(s),false);assert.equal(ordinary.escaped,true);assert.equal(vorlon.escaped,true);settleVortexOrders(s,()=>{rolls++;return 20;});assert.equal(rolls,1);
});

import {jumpMaintenanceDeactivations} from '../shared/jump-power.mjs';
test('conventional maintenance shuts all powered auxiliary systems and weapons, not basic propulsion/sensors or jump engine',()=>{
 const hull={weaponMounts:[{id:'gun'}],scs:{systems:[{id:'gun',kind:'weapon'},{id:'shield',kind:'shield'},{id:'jammer',kind:'jammer'},{id:'tractor',kind:'tractor'},{id:'sensors',kind:'sensors'},{id:'jump',kind:'jump-engine'},{id:'engine',kind:'engine'},{id:'hangar',kind:'hangar'}]}};
 const power={gun:4,shield:2,jammer:1,tractor:3,sensors:2,jump:4,engine:4,hangar:1};assert.deepEqual(jumpMaintenanceDeactivations(hull,power,['jammer']),['gun','shield','tractor','hangar']);
});
