import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_HISTORICAL_FIGHTERS_STAGED as staged,GLAIVE_STAGED as glaive,PHALAN_STAGED as phalan,PHALAN_M_STAGED as missile,PHALAN_I_STAGED as interceptor,PHALAN_M_MISSILE as ammo} from '../shared/centauri-historical-fighter-source.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {fighterWeaponOptions,fighterWeaponReadiness,recordFighterWeaponFire,rollFighterWeaponDamage,fighterWeaponOrderSlots} from '../shared/fighter-weapons.mjs';
import {purchaseFighterAmmunition,spendFighterAmmunition,fighterMissileLoss} from '../shared/fighter-ammunition.mjs';
test('four historical Centauri source profiles retain printed dates, costs, tracks and linked guns without catalogue activation',()=>{
 assert.deepEqual(staged.map(f=>[f.serviceYear,f.combatPoints,f.structureBoxes,f.weapon.guns]),[[1995,28,8,2],[1882,22,12,2],[1870,25,12,2],[2001,30,12,3]]);
 for(const f of staged){assert.equal(f.fullFlightCombatPoints,f.combatPoints*6);assert.equal(f.fighterCount,6);assert.equal(f.flightsPerPrintedSheet,8);assert.equal(f.selectable,false);assert.equal(f.source.sha256.length,64);assert.ok(!FIGHTER_CATALOG.some(x=>x.id===f.id));assert.equal(f.weapon.linked,true);}
 assert.equal(interceptor.variantOf,phalan.id);assert.equal(interceptor.deployment,'Uncommon');assert.equal(glaive.jinkingLimit,10);
});
test('existing fighter weapon port applies plasma falloff and Phalan mutually exclusive two-turn heavy gun',()=>{
 const [blaster,gun]=fighterWeaponOptions(phalan);
 assert.equal(rollFighterWeaponDamage(blaster,()=>3,2),3);
 assert.equal(rollFighterWeaponDamage(blaster,()=>1,4),0);
 assert.equal(rollFighterWeaponDamage(gun,()=>3,2),7);
 assert.deepEqual(gun.fireControl,[4,4,-6]);assert.equal(gun.rangePenaltyPerHex,-3);assert.equal(gun.rangeHexesPerStep,2);
 assert.deepEqual(fighterWeaponOrderSlots(phalan,'primary'),fighterWeaponOrderSlots(phalan,'alternate'));
 const fired=recordFighterWeaponFire(phalan,{},1,'alternate');
 assert.ok(fighterWeaponReadiness(phalan,fired,1).every(w=>!w.ready));
 assert.equal(fighterWeaponReadiness(phalan,fired,2).find(w=>w.id==='alternate').ready,false);
 assert.equal(fighterWeaponReadiness(phalan,fired,2).find(w=>w.id==='primary').ready,true);
 assert.equal(fighterWeaponReadiness(phalan,fired,3).find(w=>w.id==='alternate').ready,true);
});
test('Phalan-M uses shared missile identity with four rounds at eight CP, one launch per turn, and external ammo loss',()=>{
 assert.equal(ammo.id,'basic-fighter-missile');assert.equal(ammo.range,10);assert.equal(ammo.fixedDamage,10);
 assert.equal(purchaseFighterAmmunition(ammo,Array(6).fill(4)).points,192);
 assert.throws(()=>purchaseFighterAmmunition(ammo,[5]),/Invalid/);
 const f={slot:1,ammunition:{[ammo.id]:4}};
 assert.throws(()=>spendFighterAmmunition(f,ammo,2,1),/Invalid/);
 const fired=spendFighterAmmunition(f,ammo,1,1);assert.equal(fired.ammunition[ammo.id],3);
 assert.throws(()=>spendFighterAmmunition(fired,ammo,1,1),/Invalid/);
 assert.equal(spendFighterAmmunition(fired,ammo,1,2).ammunition[ammo.id],2);
 assert.equal(fighterMissileLoss(fired,ammo,2).fighter.ammunition[ammo.id],2);
 assert.equal(missile.combatPoints*6+192,342);
});
