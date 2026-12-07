// Run only after canonical import of both exact source-reviewed hulls.
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition,resolveShipCritical,systemPowerForHull} from '../shared/ship-condition.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {validMagazineTracks} from '../shared/missile-magazine-tracks.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {sensorBoostPlan,purchasedUsableEW} from '../shared/sensor-arrays.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
const hyperion='earth-hyperion-v3-2e-sf',oracle='earth-oracle-v2-2e-sf';
for(const [id,cp,mounts,boxes,fighters,sensors,shuttles] of [[hyperion,705,16,529,6,6,2],[oracle,600,13,486,0,10,4]]){
 const h=hullProfile(id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);assert.equal(h.combatPoints,cp);assert.equal(h.weaponMounts.length,mounts);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),boxes);assert.equal(h.hangar.fighters,fighters);assert.equal(h.hangar.shuttles,shuttles);assert.equal(h.sensorStrength,sensors);
 assert.equal(h.weaponMounts.filter(m=>m.weaponId==='interceptor-mk-i').length,4);assert.deepEqual(thrusterGroups(id).port,['port_thrust']);assert.deepEqual(thrusterGroups(id).starboard,['starboard_thrust']);
 const trial={libraryId:id,condition:newCondition(id)};
 assert.equal(effectiveCondition(trial,1).sensorStrength,sensors);
 assert.ok(h.scs.systems.some(s=>s.id==='jump_aft_centre'&&s.kind==='jump-engine'));
}
const h=hullProfile(oracle),t={libraryId:oracle,condition:newCondition(oracle)};
assert.equal(h.elint,true);assert.equal(h.limitedDeploymentPercent,33);assert.equal(validMagazineTracks(h),true);assert.equal(initialiseBallisticLaunchers(h).w_13.stored,20);
assert.equal(systemPowerForHull(oracle).sensors,3);assert.equal(systemPowerForHull(oracle).sensors_forward,2);
const fwd=vorchanHitToken({incoming:'forward',locationRoll:7,libraryId:oracle});assert.deepEqual(fwd.candidates,['sensors_forward']);
const primary=vorchanHitToken({incoming:'forward',locationRoll:20,primaryRoll:13,libraryId:oracle});assert.deepEqual(primary.candidates,['sensors']);
t.condition.damage.tracks.sensors_forward.marked=1;
const hit=resolveShipCritical(t,1,{systemId:'sensors_forward',kind:'damage',excess:0},18);
assert.equal(hit.trial.condition.effects.sensorArrayLoss.sensors_forward,2);
assert.equal(effectiveCondition(hit.trial,1).sensorStrength,8);
t.condition.damage.tracks.sensors_forward.marked=10;
assert.equal(effectiveCondition(t,1).sensorStrength,6);
t.powerAllocation={turn:1,deactivated:['sensors'],extraEW:0};
assert.equal(effectiveCondition(t,1).sensorStrength,0);
const online={libraryId:oracle,condition:newCondition(oracle),powerAllocation:{turn:1,deactivated:['sensors'],extraEW:2,sensorBoostId:'sensors_forward'}};
assert.deepEqual(sensorBoostPlan(h,online,{deactivated:['sensors'],points:2}),{power:11,arrayId:'sensors_forward'});
const condition=effectiveCondition(online,1);assert.equal(condition.sensorStrength,4);assert.equal(purchasedUsableEW(condition,online.powerAllocation),2);
assert.equal(fighterPurchase(hullProfile(hyperion),{'earth-starfury-v3-2e-sf':1}).count,6);
console.log('Both cruiser registrations, sensor criticals, powered arrays, Class-S magazine, and Hyperion fighter complement verified.');
