import test from 'node:test';
import assert from 'node:assert/strict';
import mapping from '../shared/ships/tirrith/tfs-blockade-runner-mapping.mjs';
import beam from '../shared/weapons/standard-particle-beam.mjs';
import {setClientBattleHulls,hullThrusters} from '../shared/hull-registry.mjs';
import {newCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {minimumDefensiveEW} from '../shared/compulsory-defensive-ew.mjs';
const id='custom-test:tfs-blockade-runner';
const hull={...mapping,id,name:'Blockade Runner test fixture',faction:'Tirrith Free State',class:'heavy combat vessel',sensorStrength:8,extraPower:0,initiativeBonus:6,engineEfficiency:{power:2,thrust:1},weapons:[beam],scs:{...mapping.scs,systems:mapping.scs.systems.map(s=>({...s,verified:true}))}};
function fixture(fn){setClientBattleHulls([hull]);try{return fn()}finally{setClientBattleHulls([])}}
test('Blockade Runner initialises actual condition tracks and thruster ratings',()=>fixture(()=>{const c=newCondition(id);assert.equal(Object.keys(c.damage.tracks).length,17);for(const s of hull.scs.systems)assert.equal(c.damage.tracks[s.id].marked,0);assert.equal(hullThrusters(id).forward_thrust,6);assert.equal(hullThrusters(id).aft_thrust,12);}));
test('Blockade Runner live hit resolver uses side and primary charts',()=>fixture(()=>{for(const side of ['port','starboard']){assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:1}).candidates,[side+'_thrust']);assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:9}).candidates,[side+'_structure']);assert.deepEqual(vorchanHitToken({libraryId:id,incoming:side,locationRoll:20,primaryRoll:8}).candidates,['forward_thrust','aft_thrust']);}assert.deepEqual(vorchanHitToken({libraryId:id,incoming:'forward',locationRoll:1}).choices,['port','starboard']);}));
test('Blockade Runner standard volley marks actual weapon track after armour',()=>fixture(()=>{const c=newCondition(id);const result=applyVorchanStandardVolley({state:c.damage,damage:5,incoming:'port',locationRoll:6,systemChoice:'w_01'});assert.equal(result.requiresChoice,false);assert.equal(result.state.tracks.w_01.marked,2);assert.equal(result.state.tracks.w_02.marked,0);}));
test('Blockade Runner sensor critical reduces compulsory EW',()=>fixture(()=>{const condition=newCondition(id);condition.damage.tracks.sensors.marked=1;const result=resolveShipCritical({libraryId:id,condition},1,{systemId:'sensors',kind:'damage',excess:0},18);const trial=result.trial??result;assert.equal(trial.condition.effects.qualifyingSensorCriticalLoss,2);assert.equal(minimumDefensiveEW(mapping.compulsoryDefensiveEW,{available:6,sensorCriticalLoss:trial.condition.effects.qualifyingSensorCriticalLoss}),3);}));
