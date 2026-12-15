import test from 'node:test';import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {massDriverConversionOptions,massDriverConversionPlan,convertedConventionalMountAdmission} from '../shared/mass-driver-conversions.mjs';
const primus='centauri-primus-v3-2e-sf',centurion='centauri-centurion-v2-2e-sf',octurion='centauri-octurion-v2-2e-sf';
test('Compendium p91: Primus module costs 75 CP and obstructs exactly two explicitly adjudicated forward twin arrays',()=>{
 const h=hullProfile(primus),o=massDriverConversionOptions(primus);
 assert.equal(o.family,'primus');assert.equal(o.moduleCount,1);assert.equal(o.requiresUndersideIdentification,true);
 assert.deepEqual(o.candidateMounts.map(m=>m.id),['twin_5','twin_6','twin_7','twin_8']);
 assert.throws(()=>massDriverConversionPlan({libraryId:primus,moduleCount:1}),/two forward Twin Arrays/);
 assert.throws(()=>massDriverConversionPlan({libraryId:primus,moduleCount:1,undersideMountIds:['twin_5','twin_9']}),/two forward Twin Arrays/);
 assert.throws(()=>massDriverConversionPlan({libraryId:primus,moduleCount:2,undersideMountIds:['twin_5','twin_7']}),/Illegal module count/);
 const plan=massDriverConversionPlan({libraryId:primus,moduleCount:1,undersideMountIds:['twin_5','twin_7']});
 assert.equal(plan.combatPoints,905);assert.equal(plan.addedPowerRequired,9);assert.equal(plan.netAvailablePowerChange,-9);assert.equal(plan.extraPower,h.extraPower);assert.deepEqual(plan.blockedMountIds,['twin_5','twin_7']);
 assert.equal(plan.weaponMounts.length,h.weaponMounts.length);assert.equal(h.weaponMounts.some(m=>m.moduleObstruction),false);
 const shooter={q:2,r:5,facing:1};const ahead={q:5,r:5},quarter={q:4,r:8};
 const adm=(mountId,target)=>convertedConventionalMountAdmission({plan,mountId,shooter,target});
 assert.equal(adm('twin_5',ahead).allowed,false);assert.equal(adm('twin_6',ahead).allowed,true);
 // The original arc still constrains the remainder; at exact beam use an in-arc
 // 90-degree bearing (with the same coordinate convention as the HCV tests).
 assert.equal(adm('twin_5',{q:1,r:7}).allowed,true);
 assert.equal(adm('mass_driver_module_1',ahead).allowed,false);
 assert.equal(plan.modules[0].arc,null);assert.equal(plan.modules[0].damageTrack,null);assert.equal(plan.registrationAllowed,false);
});
test('Centurion removes only its forward laser and its original power couplings; no reclaimed power',()=>{
 const h=hullProfile(centurion),plan=massDriverConversionPlan({libraryId:centurion,moduleCount:1});
 assert.equal(plan.combatPoints,800);assert.deepEqual(plan.removedMountIds,['laser_1']);assert.deepEqual(plan.removedSystemIds,['laser_1']);assert.equal(plan.removedPowerCouplings,6);assert.equal(plan.addedPowerRequired,9);assert.equal(plan.netAvailablePowerChange,-9);assert.equal(plan.extraPower,h.extraPower);
 assert.equal(plan.weaponMounts.length,h.weaponMounts.length-1);assert.deepEqual(plan.blockedMountIds,[]);
 assert.equal(plan.weaponMounts.find(m=>m.id==='laser_2').arc.start,h.weaponMounts.find(m=>m.id==='laser_2').arc.start);
 assert.ok(plan.unresolved.includes('removed-laser-hit-chart-routing'));
 assert.equal(h.weaponMounts.some(m=>m.id==='laser_1'),true);
});
test('Octurion requires two modules, 150 CP and paired side obstruction',()=>{
 const h=hullProfile(octurion);assert.throws(()=>massDriverConversionPlan({libraryId:octurion,moduleCount:1}),/balanced pair/);
 const p=massDriverConversionPlan({libraryId:octurion,moduleCount:2});
 assert.equal(p.combatPoints,1500);assert.equal(p.addedPowerRequired,18);assert.equal(p.netAvailablePowerChange,-18);assert.equal(p.extraPower,h.extraPower);
 assert.deepEqual(p.blockedMountIds,['twin_19','twin_20','twin_21','twin_22']);assert.deepEqual(p.modules.map(m=>m.position),['underside-port','underside-starboard']);
 assert.equal(p.weaponMounts.length,h.weaponMounts.length);assert.equal(p.weaponMounts.filter(m=>m.moduleObstruction).length,4);
 assert.equal(p.modules.every(m=>m.arc===null),true);assert.equal(p.automaticCombatReady,false);
});
test('only registered named families are admitted; Primus variants retain family rule and source identity',()=>{
 assert.equal(massDriverConversionOptions('centauri-vorchan-v3-2e-sf'),null);
 const id='centauri-accelerator-primus-v1-2e-s5',o=massDriverConversionOptions(id);
 assert.equal(o.family,'primus');assert.equal(o.moduleCount,1);assert.equal(o.sourceSha256,'15079c67e48b6a5d1bc9521f5a3cf81061f2b203de81dd1d2d0ba45a7c6d434f');
 assert.throws(()=>massDriverConversionPlan({libraryId:'custom-test:mass-driver-launcher',moduleCount:1}),/No reviewed/);
});
