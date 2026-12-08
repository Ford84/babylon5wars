import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixedSystemPower,initialiseAdvancedState,prepareShipPower,calculateReactorBudget,finishAdvancedPowerTurn,advancedDefenceCondition,publicPowerJournal} from '../shared/advanced-ship-state.mjs';
import {resolveSustainedShot} from '../shared/sustained-fire.mjs';
import {advancedSystemConfig} from '../shared/advanced-ship-state.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {isStarbase} from '../shared/starbase-rules.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {isCapacitorHull} from '../shared/vorlon-power.mjs';
const source=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const cards=JSON.parse(readFileSync(new URL('../ship-imports/white-star/weapons.source.json',import.meta.url)));
const hull={...source,weapons:source.weapons.map(w=>({...w,...cards.find(c=>c.id===w.id)}))};
const initial=()=>({libraryId:hull.id,advancedSystems:initialiseAdvancedState(hull)});
const power=(trial=initial(),choices={})=>prepareShipPower({hull,trial,turn:1,...choices});
const save=(trial,r)=>({...trial,powerAllocation:r.allocation,advancedSystems:r.advancedSystems});
test('v3 fixed system power, including zero-powered shields but not variable tractor',()=>{
 const p=fixedSystemPower(hull);assert.equal(p.laser_1,7);assert.equal(p.pulsar_2,2);assert.equal(p.jammer,7);assert.equal(p.shield_port,0);assert.equal(p.shield_starboard,0);assert.equal(p.sensors,3);assert.equal(p.jump_aft_centre,4);assert.equal(Object.hasOwn(p,'tractor'),false);
});
test('new advanced state matches actual hull and is independent and serializable',()=>{
 const a=initial().advancedSystems,b=initial().advancedSystems;
 assert.equal(a.adaptiveArmour.pool,3);assert.equal(a.adaptiveArmour.maximumPerCategory,1);assert.deepEqual(Object.keys(a.sustained),['laser_1']);assert.deepEqual(Object.keys(a.shields),['shield_port','shield_starboard']);assert.equal(a.jammers.jammer.critical,'none');a.shields.shield_port.criticalLoss=1;assert.equal(b.shields.shield_port.criticalLoss,0);assert.deepEqual(JSON.parse(JSON.stringify(b)),b);
});
test('printed deficit forces reactor shutdown; jammer deactivation exactly covers it',()=>{
 const a=power();assert.equal(a.allocation.reactorShutdown,true);assert.ok(a.allocation.deactivated.includes('shield_port'));
 const b=power(initial(),{deactivated:['jammer']});assert.equal(b.allocation.reactorShutdown,false);assert.equal(b.allocation.unusedPower,0);assert.equal(b.budget.freedPower,7);
});
test('zero-power and destroyed systems do not cover shortage',()=>{
 assert.equal(power(initial(),{deactivated:['shield_port']}).allocation.reactorShutdown,true);
 assert.throws(()=>power(initial(),{deactivated:['jammer'],destroyedSystems:['jammer']}),/Destroyed/);
});
test('laser double arming costs seven additional power, not fourteen additional',()=>{
 const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
 const r=power(initial(),{deactivated:d,doubleArm:['laser_1']});assert.equal(r.budget.sustainedPower,7);assert.equal(r.allocation.unusedPower,1);assert.equal(r.advancedSystems.sustained.laser_1.power,14);assert.equal(r.advancedSystems.sustained.laser_1.armed,1);
});
test('all purchases share one budget and cannot overspend',()=>{
 const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
 assert.throws(()=>power(initial(),{deactivated:d,doubleArm:['laser_1'],purchasedThrust:1}),/Insufficient reactor power/);
 const r=power(initial(),{deactivated:d,doubleArm:['laser_1'],tractorReserve:{tractor:1}});assert.equal(r.allocation.unusedPower,0);assert.equal(r.budget.tractorPower,1);
 assert.throws(()=>power(initial(),{deactivated:d,doubleArm:['laser_1'],tractorReserve:{tractor:2}}),/Insufficient reactor power/);
});
test('EW uses printed sensor strength and shares power with thrust',()=>{
 const r=power(initial(),{deactivated:['laser_1','jammer','pulsar_2','pulsar_3','pulsar_4'],extraEW:1,purchasedThrust:1});
 assert.equal(r.budget.ewPower,11);assert.equal(r.budget.thrustPower,2);assert.equal(r.budget.unusedPower,0);
});
test('reject foreign mount IDs, duplicate choices, dead tractor and double-arming inactive mount',()=>{
 for(const choices of [{doubleArm:['jammer']},{doubleArm:['laser_1','laser_1']},{tractorReserve:{jammer:1}},{tractorReserve:{tractor:-1}},{tractorReserve:{tractor:1},destroyedSystems:['tractor']},{doubleArm:['laser_1'],deactivated:['laser_1']}])assert.throws(()=>power(initial(),choices));
});
test('sustained arming persists across consecutive turns and idle turns finish',()=>{
 let t=initial();
 const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
 for(let turn=1;turn<=3;turn++){const r=power(t,{turn,deactivated:d,doubleArm:['laser_1']});t=save(t,r);assert.equal(t.advancedSystems.sustained.laser_1.armed,turn);t=finishAdvancedPowerTurn(t,turn);}
 const r=power(t,{turn:4,deactivated:['jammer']});assert.equal(r.advancedSystems.sustained.laser_1.armed,0);assert.equal(r.advancedSystems.sustained.laser_1.power,7);
});
test('active sustained fire reserves double power, cooldown forces offline and releases baseline power',()=>{
 const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];let t=initial();
 const sc=advancedSystemConfig(hull).sustained.laser_1;
 for(let turn=1;turn<=5;turn++){
  const r=power(t,{turn,deactivated:d,doubleArm:turn<=3?['laser_1']:[]});t=save(t,r);
  if(turn>=3)t.advancedSystems.sustained.laser_1=resolveSustainedShot(sc,t.advancedSystems.sustained.laser_1,{targetId:'enemy',inArc:true,lineOfSight:true,movementQualified:true},true);
  t=finishAdvancedPowerTurn(t,turn);
 }
 assert.equal(t.advancedSystems.sustained.laser_1.cooldownTurn,6);
 const r=power(t,{turn:6});assert.equal(r.allocation.reactorShutdown,false);assert.ok(r.allocation.deactivated.includes('laser_1'));assert.equal(r.budget.freedPower,7);assert.equal(r.advancedSystems.sustained.laser_1.online,false);
});
test('shutdown and voluntary interruption clear active sustained fire without phantom shots',()=>{
 let t=initial();const sc=advancedSystemConfig(hull).sustained.laser_1,d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
 for(let turn=1;turn<=3;turn++){t=save(t,power(t,{turn,deactivated:d,doubleArm:['laser_1']}));if(turn===3)t.advancedSystems.sustained.laser_1=resolveSustainedShot(sc,t.advancedSystems.sustained.laser_1,{targetId:'enemy',inArc:true,lineOfSight:true,movementQualified:true},true);t=finishAdvancedPowerTurn(t,turn);}
 const r=power(t,{turn:4,deactivated:['laser_1']});assert.equal(r.advancedSystems.sustained.laser_1.active,null);assert.equal(r.advancedSystems.sustained.laser_1.armed,0);
});
test('defensive projections distinguish inactive, destroyed and damaged systems',()=>{
 const t=save(initial(),power(initial(),{deactivated:['jammer','shield_port']}));t.advancedSystems.shields.shield_starboard.criticalLoss=1;
 const d=advancedDefenceCondition(hull,t,1);assert.equal(d.shields.find(x=>x.id==='shield_port').strength,0);assert.equal(d.shields.find(x=>x.id==='shield_starboard').strength,1);assert.equal(d.jammers.jammer.powered,false);
 const dead=advancedDefenceCondition(hull,t,1,['shield_starboard']);assert.equal(dead.shields.find(x=>x.id==='shield_starboard').strength,0);
});
test('power journal does not disclose sustained choice, reserve or remaining power',()=>{
 const r=power(initial(),{deactivated:['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'],doubleArm:['laser_1'],tractorReserve:{tractor:1}});
 assert.deepEqual(Object.keys(publicPowerJournal(r.allocation)).sort(),['deactivated','reactorShutdown','turn']);
});
test('duplicate power and missing in-progress state rejected',()=>{
 const t=save(initial(),power(initial(),{deactivated:['jammer']}));
 assert.throws(()=>power(t,{deactivated:['jammer']}),/already committed/);
 assert.throws(()=>power({libraryId:hull.id},{turn:2,deactivated:['jammer']}),/missing/);
});
test('legacy hulls retain original shape and cannot reserve phantom power',()=>{
 for(const h of HULL_PROFILES){if(initialiseAdvancedState(h)||isStarbase(h)||isCapacitorHull(h))continue;const r=prepareShipPower({hull:h,trial:{libraryId:h.id},turn:1});assert.equal(r.advancedSystems,null);assert.equal(Object.hasOwn(r.allocation,'advancedPower'),false);assert.throws(()=>prepareShipPower({hull:h,trial:{libraryId:h.id},turn:1,tractorReserve:{tractor:1}}));}
});
test('Orion section reactors require real damage state and reject phantom tractor power',()=>{
 const h=HULL_PROFILES.find(x=>x.id==='earth-orion-v2-2e-sf');assert.ok(h&&isStarbase(h));
 const trial={libraryId:h.id,condition:newCondition(h.id)};
 const r=prepareShipPower({hull:h,trial,turn:1});assert.equal(r.budget.baseNetwork.valid,true);assert.equal(r.budget.baseNetwork.sections.length,7);
 assert.throws(()=>prepareShipPower({hull:h,trial:{libraryId:h.id},turn:1}),/Section reactor state/);
 assert.throws(()=>prepareShipPower({hull:h,trial,turn:1,tractorReserve:{phantom:1}}),/Unknown advanced power mount/);
});
test('movement budget recomputes same cost including private advanced reservations',()=>{
 const d=['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
 const r=power(initial(),{deactivated:d,doubleArm:['laser_1'],tractorReserve:{tractor:1}});
 const b=calculateReactorBudget({hull,deactivated:d,sustainedPower:r.allocation.advancedPower.sustained,tractorPower:r.allocation.advancedPower.tractor});
 assert.equal(b.unusedPower,0);
});
