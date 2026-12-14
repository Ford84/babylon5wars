import test from 'node:test';
import assert from 'node:assert/strict';
import {mineEntryTrigger,mineMovementEnd,settleProximity,captorImpactNumber,settleCaptor,settleDew,settleShotAtMine} from '../shared/mine-attack-lifecycle.mjs';
const mine=(kind,extra={})=>({id:'m',side:'p2',q:8,r:8,kind,range:kind==='proximity'?1:6,targetRanges:{capital:kind==='proximity'?1:6,fighter:1},damage:16,accuracy:4,signature:4,activeSignature:1,armour:2,boxes:4,marked:0,rechargeTurns:2,...extra});
const target=(extra={})=>({id:'a',side:'p1',q:7,r:8,targetClass:'capital',...extra});
test('proximity consumes exactly one mine on first qualifying entry, with immediate defender-owned fighter damage',()=>{
 const m=mine('proximity');assert.equal(mineEntryTrigger(m,target({q:6}),1),null);assert.equal(mineEntryTrigger(m,target({side:'p2'}),1),null);assert.equal(mineEntryTrigger(m,target({targetClass:'medium'}),1),null);
 const x=mineEntryTrigger(m,target({targetClass:'fighter',isFlight:true}),1);assert.equal(x.immediate,true);assert.equal(x.interceptable,false);assert.equal(x.event.requiresDefenderFighterChoice,true);assert.equal(x.event.damage,16);
 assert.equal(mineEntryTrigger(x.mine,target({id:'b'}),1),null);assert.throws(()=>settleProximity(x.mine,{targetId:'a',turn:1,damageApplied:false}));const done=settleProximity(x.mine,{targetId:'a',turn:1,damageApplied:true});assert.equal(done.destroyed,true);assert.equal(done.pending,undefined);assert.equal(m.active,undefined);
});
test('captor lock breaking halves original maximum range and queued impact does not recheck distance',()=>{
 const m=mine('captor');assert.equal(mineEntryTrigger(m,target({q:4}),1,{lockOn:false}),null);const x=mineEntryTrigger(m,target({q:5}),1,{lockOn:false});assert.equal(x.immediate,false);assert.equal(x.interceptable,true);assert.equal(x.event.targetId,'a');assert.equal(mineEntryTrigger(x.mine,target({id:'b'}),1),null);
 const saved=JSON.parse(JSON.stringify(x.mine));assert.equal(captorImpactNumber(saved,{targetId:'a',turn:1,defence:16,defensiveEW:5,interception:-3}),12);assert.throws(()=>settleCaptor(saved,{targetId:'b',turn:1,roll:1,defence:16}));
 const miss=settleCaptor(saved,{targetId:'a',turn:1,roll:13,defence:16,defensiveEW:5,interception:-3});assert.equal(miss.hit,false);assert.equal(miss.mine.destroyed,true);assert.equal(miss.defensiveDegradation,false);assert.equal(miss.damage,0);
 const hit=settleCaptor(saved,{targetId:'a',turn:1,roll:12,defence:16,defensiveEW:5,interception:-3});assert.equal(hit.damage,16);assert.deepEqual(hit.origin,{q:8,r:8});
});
test('DEW locks only at movement completion, retains first target, refuses impossible shots and rearms after firing',()=>{
 const m=mine('dew');assert.equal(mineEntryTrigger(m,target(),1),null);const x=mineMovementEnd(m,target(),1);assert.equal(x.mine.active,true);assert.equal(mineMovementEnd(x.mine,target({id:'b'}),1),null);
 const no=settleDew(x.mine,{targetId:'a',turn:1,toHit:0});assert.equal(no.fired,false);assert.equal(no.mine.lastFiredTurn,undefined);assert.equal(no.mine.active,true);assert.throws(()=>settleDew(x.mine,{targetId:'a',turn:1,toHit:0,roll:1}));
 const fired=settleDew(x.mine,{targetId:'a',turn:1,toHit:8,roll:9});assert.equal(fired.hit,false);assert.equal(fired.fired,true);assert.equal(fired.mine.lastFiredTurn,1);assert.equal(mineMovementEnd(fired.mine,target(),2),null);assert.ok(mineMovementEnd(fired.mine,target(),3));
});
test('targeted mine shots enforce contact visibility, lock-on and DEW armour; no proximity or non-damaging attacks',()=>{
 const args={visible:true,rangePenalty:-2,fireControl:[2,3,4],generalLock:1,roll:8,damage:3};
 assert.throws(()=>settleShotAtMine(mine('proximity'),{...args,visible:false}));assert.throws(()=>settleShotAtMine(mine('captor'),{...args,proximity:true}));assert.throws(()=>settleShotAtMine(mine('dew'),{...args,damaging:false}));
 const ordinary=settleShotAtMine(mine('proximity'),args);assert.equal(ordinary.toHit,8);assert.equal(ordinary.mine.destroyed,true);
 const specific=settleShotAtMine(mine('dew'),{...args,specificEW:2});assert.equal(specific.toHit,12);assert.equal(specific.mine.marked,1);assert.equal(specific.mine.destroyed,false);
 assert.equal(settleShotAtMine(specific.mine,{...args,specificEW:2,damage:5}).mine.destroyed,true);
});

test('an activated DEW remains a stationary target while a launched captor is not',()=>{
 const a=mineMovementEnd(mine('dew'),target(),1).mine;
 const b=mineEntryTrigger(mine('captor'),target(),1).mine;
 const shot={visible:true,rangePenalty:0,fireControl:[2,3,4],roll:1,damage:6};
 assert.equal(settleShotAtMine(a,shot).mine.destroyed,true);
 assert.throws(()=>settleShotAtMine(b,shot),/stationary target/);
});
