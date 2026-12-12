import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_HISTORICAL_FIGHTERS_STAGED as staged,GLAIVE_STAGED as glaive,PHALAN_STAGED as phalan,PHALAN_M_STAGED as missile,PHALAN_I_STAGED as interceptor,PHALAN_M_MISSILE as ammo,PHALAN_I_HOT_STAGED as hot,hotRefitPhalanI,validateHistoricalCentauriFighterYear} from '../shared/centauri-historical-fighter-source.mjs';
import {FIGHTER_CATALOG,fighterFlightData,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterWeaponOptions,fighterWeaponReadiness,recordFighterWeaponFire,rollFighterWeaponDamage,fighterWeaponOrderSlots} from '../shared/fighter-weapons.mjs';
import {purchaseFighterAmmunition,spendFighterAmmunition,fighterMissileLoss} from '../shared/fighter-ammunition.mjs';
test('four historical Centauri source profiles retain printed dates, costs, tracks and linked guns with independently registered catalogue projections',()=>{
 assert.deepEqual(staged.map(f=>[f.serviceYear,f.combatPoints,f.structureBoxes,f.weapon.guns]),[[1995,28,8,2],[1882,22,12,2],[1870,25,12,2],[2001,30,12,3]]);
 for(const f of staged){assert.equal(f.fullFlightCombatPoints,f.combatPoints*6);assert.equal(f.fighterCount,6);assert.equal(f.flightsPerPrintedSheet,8);assert.equal(f.selectable,false);assert.equal(f.source.sha256.length,64);assert.equal(FIGHTER_CATALOG.find(x=>x.id===f.id)?.verification?.sourceReviewed,true);assert.equal(f.weapon.linked,true);}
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

import {fighterPurchase,validateFleetHangarAllocation,fighterReserveProfiles} from '../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {navigatorBonus,navigatorGuidesTarget} from '../shared/fighter-navigators.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
test('H.O.T. refit changes physical profile, not the Phalan family or base source',()=>{
 assert.deepEqual(hot.armour,{forward:1,aft:0,port:0,starboard:0});assert.equal(hot.freeThrust,10);assert.equal(hot.combatPoints,30);assert.equal(hot.fullFlightCombatPoints,180);assert.equal(hot.variantOf,phalan.id);
 assert.deepEqual(fighterFlightData(hot.id).armour,hot.armour);assert.equal(fighterOperationalStats(newFighterFlight(hot.id)).freeThrust,10);
 assert.throws(()=>hotRefitPhalanI(phalan),/only applies/);assert.deepEqual(interceptor.armour,{forward:2,aft:1,port:1,starboard:1});
 assert.throws(()=>validateVariantCounts([{record:phalan,count:1},{record:hot,count:1},{record:interceptor,count:1}]),/Uncommon/);
 assert.equal(validateVariantCounts([{record:phalan,count:2},{record:hot,count:1},{record:interceptor,count:1}]),true);
});
test('staged historical carrier purchase uses original service boundaries and independent bays',()=>{
 const hull=getBuiltinShip('centauri-sakar-v3-2e-wcr');
 const opt=year=>({stagedHistorical:true,historicalFighterYear:year});
 for(const f of staged){assert.throws(()=>validateHistoricalCentauriFighterYear({[f.id]:1},f.serviceYear-1),/until/);assert.equal(validateHistoricalCentauriFighterYear({[f.id]:1},f.serviceYear),true);}
 assert.throws(()=>fighterPurchase(hull,{[missile.id]:1},{},opt(1869)),/until/);
 assert.throws(()=>fighterPurchase(hull,{[missile.id]:1}),/scenario year/);assert.equal(fighterPurchase(hull,{[missile.id]:1},{},{historicalFighterYear:1875}).points,342);
 assert.ok(fighterOptionsForCarrier(hull,{stagedHistorical:true}).some(f=>f.id===missile.id));
 const bought=fighterPurchase(hull,{[missile.id]:1},{navigatorFlights:{[missile.id]:1}},opt(1875));
 assert.equal(bought.points,402);assert.equal(bought.count,6);assert.ok(bought.flights[0].fighters.every(f=>f.navigator&&f.ammunition[ammo.id]===4));
 validateFleetHangarAllocation(hull,bought,{count:0},{fighters:0,shuttles:0,assault:0});
 const f=bought.flights[0];assert.equal(navigatorBonus(f,missile),1);assert.equal(fighterOperationalStats(f).initiativeBonus,17);
 assert.equal(navigatorGuidesTarget({...f,navigatorGuidanceTurn:1,navigatorGuidanceTarget:'target'},missile,'target',1),true);
 f.fighters[0].navigator=false;assert.equal(navigatorBonus(f,missile),0);
 const typed=fighterPurchase(hull,{[missile.id]:1},{loadedPerFighter:2,reserve:1,reserves:{[ammo.id]:3}},opt(1875));
 assert.equal(typed.ammunitionReserve,1);assert.equal(typed.ammunitionReserves[ammo.id],3);assert.ok(fighterReserveProfiles(hull,{stagedHistorical:true}).some(p=>p.id===ammo.id));
 assert.equal(fighterOptionsForCarrier(hull).some(f=>f.id===missile.id),true);
});

import {validateHistoricalCentauriFleetYear} from '../shared/centauri-historical-fighter-source.mjs';
import {privateFleetPurchases} from '../shared/private-fleet.mjs';
import {fleetEntryFromStoredShip} from '../worker/battle-persistence.mjs';
test('historical year survives private purchases and persisted battle-start rows; both sides must agree',()=>{
 const entry=(id,year,ownerId='p1')=>({ownerId,catalogId:'centauri-sakar-v3-2e-wcr',fighterFlights:{[id]:1},historicalFighterYear:year});
 const a=entry(phalan.id,2001),b=entry(hot.id,2001,'p2');
 assert.equal(validateHistoricalCentauriFleetYear([a,b]),true);
 assert.throws(()=>validateHistoricalCentauriFleetYear([a,{...b,historicalFighterYear:2002}]),/share one scenario year/);
 assert.throws(()=>validateHistoricalCentauriFleetYear([a,{...b,historicalFighterYear:2000}]),/until/);
 assert.throws(()=>validateHistoricalCentauriFleetYear([{...a,historicalFighterYear:undefined}]),/scenario year/);
 assert.throws(()=>validateHistoricalCentauriFleetYear([a,{asturiasScenarioYear:2005}]),/share one scenario year/);
 assert.equal(validateHistoricalCentauriFleetYear([a,{asturiasScenarioYear:2001}]),true);
 assert.equal(validateHistoricalCentauriFleetYear([{fighterFlights:{'centauri-sentri-v3-2e-sf':1}}]),true);
 assert.equal(privateFleetPurchases(a).historicalFighterYear,2001);
 const row={owner_id:'p1',q:4,r:4,facing:0,speed:0,public_state_json:'{}',private_state_json:JSON.stringify({trial:{libraryId:a.catalogId,...privateFleetPurchases(a)}})};
 assert.equal(fleetEntryFromStoredShip(row).historicalFighterYear,2001);
});
