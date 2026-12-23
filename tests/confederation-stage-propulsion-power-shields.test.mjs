import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWarpDrive,disableWarpEngine,declareWarp,resolveWarpDeparture} from '../shared/warp-drive.mjs';
import {applyReactorCritical} from '../shared/reactor-critical-effects.mjs';
import {selectShield,shieldSnapshot} from '../shared/shields.mjs';
import {shieldPulseRemainders,applyRegenerativeAttack,regenerativeFacingChoices} from '../shared/regenerative-combat.mjs';
import {setHullScopeResolver,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
import {newCondition} from '../shared/ship-condition.mjs';

test('disabled nacelles stay offline across turns and cannot be selected for shutdown',()=>{
 let w=initialWarpDrive({delay:2,readyTurn:1,engines:[{id:'a',boxes:8},{id:'b',boxes:8}]});
 w=disableWarpEngine(w,{id:'a',turn:1});
 w=declareWarp(w,{turn:3,phase:'turn-start',authorized:true});
 const result=resolveWarpDeparture(w,{turn:3,rolls:{b:100}});
 assert.equal(result.departed,true);
 assert.equal(result.state.engines.a.disabled,true);
 assert.deepEqual(result.checks.map(x=>x.id),['b']);
 assert.throws(()=>resolveWarpDeparture(w,{turn:3,rolls:{a:100,b:100}}));
 const offline=disableWarpEngine(w,{id:'b',turn:3});
 assert.equal(resolveWarpDeparture(offline,{turn:3,rolls:{}}).departed,false);

});
test('maximum reactor critical uses normal loss and repeated Confederation breach destroys ship',()=>{
 const c={effects:{reactorLoss:0},damage:{}},h={confederationRules:{verified:true}};
 const first=applyReactorCritical(c,h,27);
 assert.equal(first.condition.effects.reactorLoss,10);
 assert.equal(first.condition.effects.containmentBreach,true);
 assert.equal(first.destroyed,false);
 const second=applyReactorCritical(first.condition,h,27);
 assert.equal(second.destroyed,true);
 assert.equal(second.condition.damage.shipDestroyed,true);
 assert.equal(applyReactorCritical(first.condition,{},27).destroyed,false);
});
test('same-hex fighters retain Confederation conventional and regenerative shields',()=>{
 const id='custom-test:confed-same-hex',h=structuredClone(hullProfile(base.id));
 h.id=id;h.confederationRules={verified:true};
 h.scs.systems.push(
 {id:'rg',kind:'regenerative-generator',section:'primary',verified:true,boxes:10,armour:0,powerRequired:2,capacity:1},
 {id:'rp',kind:'regenerative-projector',section:'forward',verified:true,boxes:7,armour:0,powerRequired:2});
 h.regenerativeShields={verified:true,generatorId:'rg',absorption:3,maxStrength:{forward:12,starboard:12,aft:12,port:12},projectors:[{id:'rp',regeneration:2,powerRequired:2,coverage:['forward','starboard','aft','port']}]};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const state=newCondition(id).damage,snapshot=shieldSnapshot([{id:'s',strength:2,destroyed:false,deactivated:false}]);
  assert.equal(selectShield(snapshot,{range:0,attackerKind:'fighter-flight',coveringIds:['s'],sameHexFighterProtection:true}).shield.id,'s');
  assert.equal(selectShield(snapshot,{range:0,attackerKind:'fighter-flight',coveringIds:['s']}).bypassed,true);
  assert.deepEqual(regenerativeFacingChoices(undefined,{allowUnknown:true}),['forward','starboard','aft','port']);
  const r=applyRegenerativeAttack({state,hull:h,damage:{damage:8},range:0,attackerKind:'fighter-flight',faceChoice:'port'});
  assert.equal(r.damage.damage,5);
  assert.equal(r.state.regenerativeShields.strength.port,9);
  assert.equal(r.state.regenerativeShields.strength.forward,12);
  const burst=applyRegenerativeAttack({state,hull:h,damage:{pulse:true,pulseVolleys:[2,7,8],damage:17},range:0,attackerKind:'fighter-flight',faceChoice:'port'});
  assert.deepEqual(burst.damage.pulseVolleys,[0,4,5]);
  assert.equal(burst.damage.damage,9);
  const residual=shieldPulseRemainders(burst.damage,{id:'s',strength:2});
  assert.deepEqual(residual.pulseVolleys,[0,2,3]);
  assert.equal(residual.shieldAbsorbed,4);
  assert.equal(residual.damage,5);
  assert.equal(burst.damage.regenerativeAbsorbed,8);
  assert.equal(burst.state.regenerativeShields.strength.port,4);
  assert.throws(()=>applyRegenerativeAttack({state,hull:h,damage:{damage:8},range:0,attackerKind:'fighter-flight'}),/defender choice/);
 }finally{setHullScopeResolver(()=>null);}
});

test('battle warp checkpoint honours disabled nacelles during departure',async()=>{
 const {disableBattleWarpEngine,commitBattleWarp,finishBattleWarp}=await import('../shared/battle-warp.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const id='custom-test:confed-disabled-warp',h=structuredClone(hullProfile(base.id));
 h.id=id;h.confederationRules={verified:true};
 h.scs.systems.push(...['wa','wb'].map(id=>({id,kind:'warp-engine',section:'aft',verified:true,boxes:8,armour:0,powerRequired:0})));
 h.warpDrive={verified:true,delay:2,engineIds:['wa','wb']};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  let t=projectTrial({libraryId:id,condition:newCondition(id)},1);
  t=disableBattleWarpEngine(t,{id:'wa',turn:1});
  t=commitBattleWarp(h,t,2,{depart:true});
  const ship={id:'ship',owner_id:'p1',private_state:{trial:t}},events=[];
  let rolls=0;
  finishBattleWarp(ship,2,()=>{rolls++;return 100;},type=>events.push(type));
  assert.equal(rolls,1);
  assert.equal(ship.withdrawn,true);
  assert.equal(ship.private_state.trial.condition.damage.warpDrive.engines.wa.disabled,true);
  assert.ok(events.includes('ship_warp_departed'));
 }finally{setHullScopeResolver(()=>null);}
});

test('ordinary reactor critical resolution applies catastrophic repeat breach to reviewed hulls',async()=>{
 const {projectTrial,resolveShipCritical}=await import('../shared/ship-condition.mjs');
 const id='custom-test:confed-reactor-critical',h=structuredClone(hullProfile(base.id));
 h.id=id;h.confederationRules={verified:true};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  let t=projectTrial({libraryId:id,condition:newCondition(id)},1);
  t.condition.damage.tracks.reactor.marked=8;
  const check={systemId:'reactor',kind:'damage',excess:0};
  t=resolveShipCritical(t,1,check,20).trial;
  assert.equal(t.condition.effects.containmentBreach,true);
  assert.equal(t.condition.effects.reactorLoss,10);
  t=resolveShipCritical(t,2,check,20).trial;
  assert.equal(t.condition.damage.shipDestroyed,true);
 }finally{setHullScopeResolver(()=>null);}
});
