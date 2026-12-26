import test from 'node:test';
import assert from 'node:assert/strict';
import mapping from '../shared/ships/tirrith/tfs-blockade-runner-mapping.mjs';
import {hullProfile,hullThrusters,hullWeapon} from '../shared/hull-registry.mjs';
import {newCondition,resolveShipCritical,effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {minimumDefensiveEW} from '../shared/compulsory-defensive-ew.mjs';
const id='tfs-blockade-runner-v1-2e-rpp';
const hull=hullProfile(id);
function fixture(fn){return fn()}

test('Blockade Runner initialises actual condition tracks and thruster ratings',()=>fixture(()=>{const c=newCondition(id);assert.equal(Object.keys(c.damage.tracks).length,17);for(const s of hull.scs.systems)assert.equal(c.damage.tracks[s.id].marked,0);assert.equal(hullThrusters(id).forward_thrust,6);assert.equal(hullThrusters(id).aft_thrust,12);}));
test('Blockade Runner live hit resolver uses side and primary charts',()=>fixture(()=>{for(const side of ['port','starboard']){assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:1}).candidates,[side+'_thrust']);assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:9}).candidates,[side+'_structure']);assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:20,primaryRoll:8}).candidates,['forward_thrust','aft_thrust']);}assert.deepEqual(vorchanHitToken({libraryId:id,incoming:'forward',locationRoll:1}).choices,['port','starboard']);}));
test('Blockade Runner standard volley marks actual weapon track after armour',()=>fixture(()=>{const c=newCondition(id);const result=applyVorchanStandardVolley({state:c.damage,damage:5,incoming:'port',locationRoll:6,systemChoice:'w_01'});assert.equal(result.requiresChoice,false);assert.equal(result.state.tracks.w_01.marked,2);assert.equal(result.state.tracks.w_02.marked,0);}));
test('Blockade Runner sensor critical reduces compulsory EW',()=>fixture(()=>{const condition=newCondition(id);condition.damage.tracks.sensors.marked=1;const result=resolveShipCritical({libraryId:id,condition},1,{systemId:'sensors',kind:'damage',excess:0},18);const trial=result.trial??result;assert.equal(trial.condition.effects.qualifyingSensorCriticalLoss,2);assert.equal(minimumDefensiveEW(mapping.compulsoryDefensiveEW,{available:6,sensorCriticalLoss:trial.condition.effects.qualifyingSensorCriticalLoss}),3);}));

test('Blockade Runner destroyed thruster and weapon project canonical damage',()=>fixture(()=>{const condition=newCondition(id);condition.damage.tracks.port_thrust.marked=15;condition.damage.tracks.w_01.marked=4;const trial={libraryId:id,condition};const e=effectiveCondition(trial,1);assert.ok(e.destroyedSystems.includes('port_thrust'));assert.ok(e.destroyedSystems.includes('w_01'));assert.ok(!e.destroyedSystems.includes('w_02'));assert.equal(e.thrusterRatings.port_thrust,0);assert.equal(e.thrusterRatings.starboard_thrust,6);const projected=projectTrial(trial,1);assert.equal(projected.systemDamage.w_01,4);assert.equal(projected.thrusterDamageBoxes.port_thrust,15);assert.equal(projected.systemDamage.w_02,undefined);}));
test('Blockade Runner destroyed sensors and engine lose output independently',()=>fixture(()=>{const condition=newCondition(id);condition.damage.tracks.sensors.marked=12;condition.damage.tracks.engine.marked=20;const e=effectiveCondition({libraryId:id,condition},1);assert.equal(e.sensorStrength,0);assert.equal(e.freeThrust,0);assert.equal(e.shipDestroyed,false);}));
test('Blockade Runner weapon destruction and excess damage stay on struck side',()=>fixture(()=>{const condition=newCondition(id);const result=applyVorchanStandardVolley({state:condition.damage,damage:12,incoming:'port',locationRoll:6,systemChoice:'w_01'});assert.equal(result.requiresChoice,false);assert.equal(result.state.tracks.w_01.marked,4);assert.equal(result.state.tracks.port_structure.marked,1);assert.equal(result.state.tracks.starboard_structure.marked,0);assert.equal(result.state.tracks.w_02.marked,0);}));

test('Blockade Runner overflow is absorbed by intact side armour',()=>fixture(()=>{const result=applyVorchanStandardVolley({state:newCondition(id).damage,damage:10,incoming:'port',locationRoll:6,systemChoice:'w_01'});assert.equal(result.requiresChoice,false);assert.equal(result.state.tracks.w_01.marked,4);assert.equal(result.state.tracks.port_structure.marked,0);assert.equal(result.state.tracks.primary_structure.marked,0);}));

import {calculateReactorBudget,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {compulsoryEWForHull,validateCompulsoryDefensiveEW,allocateCompulsoryEW} from '../shared/compulsory-defensive-ew.mjs';
test('registered Blockade Runner uses canonical beam cards and printed movement data',()=>{
 for(const m of hull.weaponMounts){const w=hullWeapon(id,m.id);assert.equal(w.powerRequired,1);assert.equal(w.intercept,-2);assert.deepEqual(w.fireControl,[4,4,4]);assert.deepEqual(w.modes,['Standard']);assert.equal(w.armingTurns,1);assert.equal(w.firingOptions[0].damageDice.bonus,6);}
 assert.equal(effectiveCondition({libraryId:id,condition:newCondition(id)},1).freeThrust,12);
 assert.deepEqual(hull.turnCost,[1,1,2,2,3,3,4,4,5,5,6,6]);assert.deepEqual(hull.turnDelay,[1,1,1,2,2,2,3,3,3,4,4,4]);assert.deepEqual(hull.pivotCost,[2,2]);assert.deepEqual(hull.rollCost,[2,2]);
});
test('registered Blockade Runner power purchases require live system deactivation',()=>{
 const budget=opts=>calculateReactorBudget({hull,...opts});
 assert.equal(fixedSystemPower(hull).w_01,1);assert.equal(budget({}).availablePower,0);
 assert.throws(()=>budget({purchasedThrust:1}),/Insufficient/);
 assert.equal(budget({deactivated:['w_01','w_02'],purchasedThrust:1}).thrustPower,2);
 assert.throws(()=>budget({deactivated:['w_01'],destroyedSystems:['w_01']}),/Destroyed/);
 assert.equal(budget({shutdown:true}).reactorShutdown,true);
});
test('registered Blockade Runner compulsory EW validates human and AI allocations',()=>{
 const trial={libraryId:id,condition:newCondition(id)};
 const minimum=compulsoryEWForHull(hull,trial,{available:8});assert.equal(minimum,4);
 assert.throws(()=>validateCompulsoryDefensiveEW(3,minimum),/Compulsory/);
 const ai=allocateCompulsoryEW({available:8,minimum,targetId:'enemy',preferredOffensive:8});assert.equal(ai.defensive,4);assert.equal(ai.offensive.enemy,4);
 assert.equal(compulsoryEWForHull(hull,trial,{available:8,terrainType:'nebula'}),0);
});
