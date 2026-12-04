import test from 'node:test';
import assert from 'node:assert/strict';
import {recordRepairableCritical,restoreCompletedCriticals} from '../shared/critical-repair.mjs';
import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from '../shared/self-repair.mjs';
const systems=[{id:'repair',kind:'self-repair',section:'primary',boxes:6,repairRate:3},{id:'sensors',kind:'sensor',section:'primary',boxes:15},{id:'command',kind:'command',section:'primary',boxes:16},{id:'gun',kind:'weapon',section:'forward',boxes:8},{id:'jammer',kind:'jammer',section:'primary',boxes:8},{id:'shield',kind:'shield',section:'primary',boxes:6}];
const hull={scs:{systems}};
function fixture(){return {condition:{damage:{tracks:Object.fromEntries(systems.map(s=>[s.id,{marked:0}])),destroyedSections:[],shipDestroyed:false},effects:{sensorLoss:0,fireControlLoss:0,initiativeLoss:0,offensiveLimited:false,weapons:{gun:{rangeLoss:0,damageLoss:0}}}},advancedSystems:{jammers:{jammer:{critical:'none'}},shields:{shield:{criticalLoss:0,absorptionDisabled:false}}}}}
function critical(t,systemId,turn,labels,change){const n=structuredClone(t);change(n);return recordRepairableCritical(t,n,hull,systems.find(s=>s.id===systemId),turn,{effects:labels});}
function start(t,turn){return {...t,condition:beginSelfRepairTurn(hull,t.condition,turn)}}
function allocate(t,turn,allocations){return restoreCompletedCriticals(t,{...structuredClone(t),condition:applySelfRepair(hull,t.condition,turn,allocations)})}
const points=(criticalId,points)=>({repairSystemId:'repair',criticalId,points});
test('two sensor criticals repair independently and reject current-turn repair',()=>{
 let t=start(fixture(),1);t=critical(t,'sensors',1,['Sensor Output Reduced By 2'],n=>n.condition.effects.sensorLoss+=2);
 t=critical(t,'sensors',1,['Sensor Output Reduced By 3'],n=>n.condition.effects.sensorLoss+=3);
 assert.throws(()=>allocate(t,1,[points('critical-1',1)]));t=start(t,2);t=allocate(t,2,[points('critical-1',1)]);assert.equal(t.condition.effects.sensorLoss,3);
 assert.equal(t.condition.selfRepair.spent.repair,1);assert.equal(t.condition.repairCriticals[0].completedTurn,2);
 t=start(t,3);assert.throws(()=>allocate(t,3,[points('critical-1',1)]));
});
test('combined C&C constituents cost four apiece, partial progress persists and no early effect restoration',()=>{
 let t=critical(fixture(),'command',1,['Sensor Controls Damaged','Major Communications Disruption','Systems Disabled Next Turn'],n=>Object.assign(n.condition.effects,{sensorLoss:2,offensiveLimited:true,initiativeLoss:2,fireControlLoss:1,disabledTurn:2}));
 assert.deepEqual(t.condition.repairCriticals.map(x=>x.cost),[4,4,4]);t=start(t,2);
 t=allocate(t,2,[points('critical-1',3)]);assert.equal(t.condition.effects.sensorLoss,2);assert.equal(t.condition.repairCriticals[0].paid,3);
 t=start(JSON.parse(JSON.stringify(t)),3);t=allocate(t,3,[points('critical-1',1),points('critical-2',2)]);
 assert.equal(t.condition.effects.sensorLoss,0);assert.equal(t.condition.effects.offensiveLimited,false);assert.equal(t.condition.effects.initiativeLoss,2);assert.equal(t.condition.selfRepair.spent.repair,6);
 t=start(t,4);t=allocate(t,4,[points('critical-2',2),points('critical-3',1)]);assert.equal(t.condition.effects.initiativeLoss,0);assert.equal(t.condition.effects.fireControlLoss,1);
});
test('physical and critical repair share a budget; critical-only options and duplicate allocations validated',()=>{
 let t=critical(fixture(),'gun',1,['range_penalty_worsened','damage_minus_2_per_die_minimum_1'],n=>Object.assign(n.condition.effects.weapons.gun,{rangeLoss:1,damageLoss:2}));
 t.condition.damage.tracks.gun.marked=2;t=start(t,2);assert.equal(selfRepairOptions(hull,t.condition,2)[0].criticals.length,2);
 const box={repairSystemId:'repair',systemId:'gun',boxes:2};assert.throws(()=>allocate(t,2,[box,points('critical-1',1),points('critical-2',1)]));assert.throws(()=>allocate(t,2,[points('critical-1',1),points('critical-1',1)]));
 t=allocate(t,2,[box,points('critical-1',1)]);assert.equal(t.condition.damage.tracks.gun.marked,0);assert.equal(t.condition.effects.weapons.gun.rangeLoss,0);assert.equal(t.condition.effects.weapons.gun.damageLoss,2);
});
test('overlapping boolean and severity criticals remain until individual effects repaired',()=>{
 let t=critical(fixture(),'jammer',1,['Partial Jammer Burnout'],n=>n.advancedSystems.jammers.jammer.critical='partial');
 t=critical(t,'jammer',1,['Complete Jammer Burnout'],n=>n.advancedSystems.jammers.jammer.critical='burnout');
 for(let i=0;i<2;i++)t=critical(t,'shield',1,['Shield Damage Absorption Disabled'],n=>n.advancedSystems.shields.shield.absorptionDisabled=true);
 t=start(t,2);t=allocate(t,2,[points('critical-2',1),points('critical-3',1)]);assert.equal(t.advancedSystems.jammers.jammer.critical,'partial');assert.equal(t.advancedSystems.shields.shield.absorptionDisabled,true);
 t=start(t,3);t=allocate(t,3,[points('critical-1',1),points('critical-4',1)]);assert.equal(t.advancedSystems.jammers.jammer.critical,'none');assert.equal(t.advancedSystems.shields.shield.absorptionDisabled,false);
});
test('repairing destroyed device critical does not undo physical damage, lost section remains ineligible',()=>{
 let t=critical(fixture(),'gun',1,['range_penalty_worsened'],n=>n.condition.effects.weapons.gun.rangeLoss=1);t.condition.damage.tracks.gun.marked=8;t=start(t,2);
 t=allocate(t,2,[points('critical-1',1)]);assert.equal(t.condition.damage.tracks.gun.marked,8);assert.deepEqual(t.condition.selfRepair.restoring,['gun']);
 t=critical(t,'gun',2,['range_penalty_worsened'],n=>n.condition.effects.weapons.gun.rangeLoss=1);t.condition.damage.destroyedSections=['forward'];t=start(t,3);assert.throws(()=>allocate(t,3,[points('critical-2',1)]));
});
