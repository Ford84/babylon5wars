import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
import {createOperationalDimensionalBattle,executeOperationalDimensionalCommand,operationalDimensionalView} from '../shared/dimensional-battle-controller.mjs';
import {defaultCommand} from './fixtures/vorlon-heavy-fighter-guided.mjs';
const h=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),players=[{user_id:'a'},{user_id:'b'}];
const rows=[['a1','a',5,1],['b1','b',8,4],['ar','a',6,1],['br','b',7,4]].map(([id,owner_id,q,facing])=>({id,owner_id,label:id,q,r:10,facing,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,firstOneEra:'primordial',fighterFlights:{}}}}));
const make=()=>createOperationalDimensionalBattle(rows,players,{reserveIds:['ar','br'],agreement:['a','b']});
let roll=0;const die=n=>n===20?++roll%19+1:n===6?4:1;
const step=(s,b,actor,command)=>executeOperationalDimensionalCommand(JSON.parse(JSON.stringify(s)),actor,b.locationId,command,die);
test('actual local reducers preserve sealed reserve privacy and reject cross-board commands',()=>{
 const s=make(),enemy=s.boards.find(b=>b.battle.ships.some(u=>u.id==='br'));
 assert.equal(s.boards.length,3);assert.equal(operationalDimensionalView(s,'a').locations.length,2);
 assert.ok(!JSON.stringify(operationalDimensionalView(s,'a')).includes('"br"'));
 assert.throws(()=>step(s,enemy,'a',{type:'power',shipId:'br'}),/No available action/);
 const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar'));
 assert.throws(()=>step(s,home,'a',{type:'power',shipId:'b1'}),/Choose your own active ship/);
});
test('authoritative local reducers advance a complete turn without defeating one-sided reserves',()=>{
 let s=make(),steps=0;
 while(s.turn===1&&s.status==='active'&&steps++<300){
  const b=s.boards.find(b=>requiredActors(b.battle).length);
  assert.ok(b,JSON.stringify({turn:s.turn,phases:s.boards.map(b=>[b.locationId,b.battle.phase,b.battle.dimensionalClosureReady,b.battle.dimensionalTurnReady])}));
  const actor=requiredActors(b.battle)[0],cmd=defaultCommand(b.battle,actor);
  s=step(s,b,actor,cmd);
 }
 assert.equal(s.status,'active');assert.equal(s.turn,2);assert.equal(s.boards.length,3);assert.ok(s.boards.every(b=>b.battle.turn===2&&b.battle.status==='active'));
});

test('real jump formation transfers an operational ship and its aboard craft at the global barrier',()=>{
 let s=make(),steps=0,announced=false;const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar')).locationId;
 while(s.turn===1&&s.status==='active'&&steps++<300){
  const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b);
  const actor=requiredActors(b.battle)[0];let cmd=defaultCommand(b.battle,actor);
  if(cmd.type==='power')cmd={...cmd,shutdown:false};
  const ship=b.battle.ships.find(x=>x.id==='a1');
  if(!announced&&actor==='a'&&ship&&b.battle.phase==='jump_formation'){
   cmd={type:'jump',shipId:'a1',open:true,q:ship.q,r:ship.r,facing:ship.facing,transition:{mode:'proximity',dimension:'hyperspace',locationId:home,q:10,r:16,facing:1}};announced=true;
  }
  s=step(s,b,actor,cmd);
 }
 assert.ok(announced);assert.equal(s.turn,2);assert.ok(s.boards.find(b=>b.locationId===home).battle.ships.some(x=>x.id==='a1'));assert.ok(s.boards.find(b=>b.locationId===home).battle.shuttles.some(x=>x.carrierId==='a1'));
 assert.ok(!s.boards.find(b=>b.locationId!==home&&b.battle.ships.some(x=>x.id==='a1')));
 assert.equal(s.topology.units.find(x=>x.id==='a1').locationId,home);
});

// Source-backed generic capability admission is exercised with different hulls,
// not merely a mocked First One flag.
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {dimensionalHullAdmission} from '../shared/first-one-release-policy.mjs';
test('each newly admitted reviewed hull runs a complete real guided local turn',()=>{
 const eligible=HULL_PROFILES.filter(x=>dimensionalHullAdmission(x).allowed);
 assert.ok(eligible.length>2);
 for(const hull of eligible){
  const fleet=rows.slice(0,2).map(r=>({...r,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,firstOneEra:'primordial',fighterFlights:{}}}}));
  let s=createOperationalDimensionalBattle(fleet,players,{agreement:['a','b']}),steps=0;
  while(s.turn===1&&s.status==='active'&&steps++<300){const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b,hull.id);const actor=requiredActors(b.battle)[0];s=step(s,b,actor,defaultCommand(b.battle,actor));}
  assert.equal(s.turn,2,hull.id);assert.equal(s.status,'active',hull.id);
 }
});
test('actual tractor attach, release and consent fields cannot bypass trial scope',()=>{
 const s=make(),b=s.boards[0];
 for(const orders of [{attach:[{sourceId:'a1',beamId:'fake',targetId:'b1'}]},{release:['fake']},{consent:['a1']},{attach:'invalid'}])assert.throws(()=>step(s,b,'a',{type:'tractor-orders',...orders}),/No tractor links/);
});

test('a reviewed carried heavy fighter flight transfers with its carrier without duplication',()=>{
 const carrier=hullProfile('vorlon-heavy-cruiser-v2-2e-sf'),fleet=rows.map(r=>r.id==='a1'?{...r,private_state:{trial:{libraryId:carrier.id,shipDataRevision:carrier.dataRevision,firstOneEra:'primordial',fighterFlights:{'vorlon-heavy-fighter-v2-2e-sf':1}}}}:r);
 let s=createOperationalDimensionalBattle(fleet,players,{reserveIds:['ar','br'],agreement:['a','b']}),steps=0,announced=false;
 const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar')).locationId;
 const initial=s.boards.flatMap(b=>b.battle.fighterFlights).find(f=>f.carrierId==='a1');assert.ok(initial);assert.equal(initial.fighters.length,6);
 while(s.turn===1&&s.status==='active'&&steps++<300){const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b);const actor=requiredActors(b.battle)[0];let cmd=defaultCommand(b.battle,actor);if(cmd.type==='power')cmd={...cmd,shutdown:false};const ship=b.battle.ships.find(x=>x.id==='a1');if(!announced&&actor==='a'&&ship&&b.battle.phase==='jump_formation'){cmd={type:'jump',shipId:'a1',open:true,q:ship.q,r:ship.r,facing:ship.facing,transition:{mode:'proximity',dimension:'hyperspace',locationId:home,q:10,r:16,facing:1}};announced=true;}s=step(s,b,actor,cmd);}
 assert.ok(announced);assert.equal(s.turn,2);const final=s.boards.flatMap(b=>b.battle.fighterFlights).filter(f=>f.id===initial.id);assert.equal(final.length,1);assert.equal(final[0].status,'aboard');assert.deepEqual(final[0].fighters,initial.fighters);assert.ok(s.boards.find(b=>b.locationId===home).battle.fighterFlights.some(f=>f.id===initial.id));
});
test('pending carrier escape remains visible and actionable after loss of the local carrier',()=>{
 const s=make(),b=s.boards.find(b=>b.battle.ships.some(x=>x.id==='ar')),x=b.battle.ships.find(x=>x.id==='ar');x.private_state.trial.condition.damage.shipDestroyed=true;b.battle.carrierEscape={carrierId:x.id,actorId:'a',roll:11,count:1,craft:b.battle.shuttles.map(c=>({id:c.id,label:c.label}))};
 const view=operationalDimensionalView(s,'a',b.locationId);assert.ok(view.local);assert.ok(view.actionLocations.includes(b.locationId));assert.ok(view.locations.some(l=>l.id===b.locationId&&l.local));assert.equal(operationalDimensionalView(s,'b',b.locationId).local,null);
});

test('reviewed local shuttle and fighter launches retain their locality across the global turn barrier',()=>{
 const carrier=hullProfile('vorlon-heavy-cruiser-v2-2e-sf'),fleet=rows.map(r=>r.id==='a1'?{...r,private_state:{trial:{libraryId:carrier.id,shipDataRevision:carrier.dataRevision,firstOneEra:'primordial',fighterFlights:{'vorlon-heavy-fighter-v2-2e-sf':1}}}}:r);
 let s=createOperationalDimensionalBattle(fleet,players,{reserveIds:['ar','br'],agreement:['a','b']}),steps=0,launched=false;const primary=s.topology.primaryLocationId;
 while(s.turn===1&&s.status==='active'&&steps++<300){const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b);const actor=requiredActors(b.battle)[0];let cmd=defaultCommand(b.battle,actor);if(cmd.type==='power')cmd={...cmd,shutdown:false};if(!launched&&actor==='a'&&b.locationId===primary&&b.battle.phase==='hangar'){const f=b.battle.fighterFlights.find(x=>x.carrierId==='a1');cmd={type:'hangar',shipId:'a1',launchFighterSlots:[f.id+':'+f.fighters[0].slot]};launched=true;}s=step(s,b,actor,cmd);}
 assert.ok(launched);assert.equal(s.turn,2);const b=s.boards.find(x=>x.locationId===primary);assert.ok(b.battle.fighterFlights.some(f=>f.carrierId==='a1'&&f.status==='deployed'));assert.ok(s.boards.filter(x=>x.locationId!==primary).every(x=>!x.battle.fighterFlights.some(f=>f.carrierId==='a1')));
 while(s.turn===2&&steps++<600){const board=s.boards.find(x=>requiredActors(x.battle).length);assert.ok(board);const actor=requiredActors(board.battle)[0];if(board.locationId===primary&&actor==='a'&&board.battle.phase==='jump_formation'){const ship=board.battle.ships.find(x=>x.id==='a1');assert.throws(()=>step(s,board,actor,{type:'jump',shipId:ship.id,open:true,q:ship.q,r:ship.r,facing:ship.facing,transition:{mode:'sfa',dimension:'hyperspace'}}),/Recover deployed craft/);return;}s=step(s,board,actor,defaultCommand(board.battle,actor));}
 assert.fail('Expected second-turn jump formation with deployed craft');
});

test('reserve arrival creates a public blue visual at the actual destination, without a usable jump point',()=>{
 let s=make(),steps=0,announced=false;const primary=s.topology.primaryLocationId;assert.deepEqual(operationalDimensionalView(s,'a',primary).local.arrivalVortices,[]);
 while(s.turn===1&&s.status==='active'&&steps++<300){
  const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b);
  const actor=requiredActors(b.battle)[0];let cmd=defaultCommand(b.battle,actor);if(cmd.type==='power')cmd={...cmd,shutdown:false};
  const reserve=b.battle.ships.find(x=>x.id==='ar');
  if(!announced&&actor==='a'&&reserve&&b.battle.phase==='jump_formation'){
   cmd={type:'jump',shipId:'ar',open:true,q:reserve.q,r:reserve.r,facing:reserve.facing,transition:{mode:'proximity',dimension:'normal-space',locationId:primary,q:10,r:16,facing:1}};announced=true;
  }
  s=step(s,b,actor,cmd);
 }
 assert.ok(announced);assert.equal(s.turn,2);
 const view=operationalDimensionalView(s,'b',primary).local,arrival=view.arrivalVortices.find(p=>p.shipId==='ar'),ship=view.ships.find(u=>u.id==='ar');
 assert.ok(arrival);assert.equal(arrival.vortexRole,'exit');assert.equal(arrival.visualOnly,true);assert.equal(arrival.arrivalComplete,true);
 assert.deepEqual([arrival.q,arrival.r,arrival.facing],[ship.q,ship.r,ship.facing]);
 assert.ok(!view.jumpPoints.some(p=>p.id===arrival.id));assert.ok(!view.entryPoints.some(p=>p.id===arrival.id));
 assert.ok(!Object.hasOwn(arrival,'sourceId'));assert.ok(!Object.hasOwn(arrival,'sourceEnvironment'));
 const reserveBoard=s.boards.find(b=>b.battle.ships.some(x=>x.id==='br'));assert.equal(operationalDimensionalView(s,'a',reserveBoard.locationId).local,null);
 s.turn=3;assert.equal(operationalDimensionalView(s,'b',primary).local.arrivalVortices.length,0);
});

import {advanceHex} from '../shared/movement-rules.mjs';
import {noteEntry,entryOptions} from '../shared/jump-operations.mjs';
test('linked reverse mouth forms on a known primary board, admits an eligible ship next turn, and transfers only at the global barrier',()=>{
 let s=make(),n=0,opened=false,entered=false;const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar')).locationId,primary=s.topology.primaryLocationId;
 while(s.turn<=2&&s.status==='active'&&n++<700){
  const board=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(board,'Local action required');
  const actor=requiredActors(board.battle)[0];let cmd=defaultCommand(board.battle,actor);
  if(cmd.type==='power')cmd={...cmd,shutdown:false};
  if(!opened&&board.locationId===home&&actor==='a'&&board.battle.phase==='jump_formation'){
   const u=board.battle.ships.find(x=>x.id==='ar');cmd={type:'jump',shipId:'ar',open:true,q:u.q,r:u.r,facing:u.facing,reverse:true,reverseEntrance:{locationId:primary,q:5,r:10,facing:3}};opened=true;
  }
  if(s.turn===2&&!entered&&board.locationId===primary&&board.battle.phase==='movement'&&actor==='a'){
   const u=board.battle.ships.find(x=>x.id==='a1'),p=board.battle.jumpPoints.find(p=>p.linkedProjection&&p.status==='open');
   if(u&&p&&p.q===u.q&&p.r===u.r){noteEntry(board.battle,u,advanceHex(p,p.facing));assert.equal(entryOptions(board.battle,u).length,1);cmd={type:'enter-jump',pointId:p.id};entered=true;}
  }
  s=step(s,board,actor,cmd);
 }
 assert.ok(opened&&entered);assert.equal(s.topology.units.find(u=>u.id==='a1').locationId,home);assert.equal(s.topology.units.find(u=>u.id==='ar').locationId,home);assert.ok(!s.boards.find(b=>b.locationId===primary).battle.ships.some(u=>u.id==='a1'));assert.equal(s.reverseLinks.length,0);
});
