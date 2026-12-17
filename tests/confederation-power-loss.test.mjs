import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPermanentPowerLoss} from '../shared/permanent-power-loss.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {shockReactorCapacityForHull} from '../shared/advanced-ship-state.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
test('permanent loss persists across turns and drains the shared power pool',()=>{
 const hull=hullProfile(base.id),capacity=shockReactorCapacityForHull(hull);
 const initial={libraryId:base.id,condition:newCondition(base.id)};
 const first=applyPermanentPowerLoss(initial,{amount:2,capacity});
 assert.equal(effectiveCondition(first,1).reactorLoss,2);
 assert.equal(effectiveCondition(first,2).reactorLoss,2);
 assert.equal(effectiveCondition(initial,1).reactorLoss,0);
 const drained=applyPermanentPowerLoss(first,{amount:capacity+1,capacity});
 assert.equal(drained.condition.damage.permanentPowerLoss,capacity);
 assert.equal(effectiveCondition(drained,2).powerOff,true);
 assert.throws(()=>applyPermanentPowerLoss(first,{amount:-1,capacity}),RangeError);
});
