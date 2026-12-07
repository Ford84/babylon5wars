import test from 'node:test';
import assert from 'node:assert/strict';
import {EARTH_FIGHTER_SOURCES,EARTH_FIGHTER_CATALOG,EARTH_STAGED_FIGHTERS,fighterFlightData,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {newFighterFlight,resolveFlightAttack,resolveFighterVolleys,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const carrier={faction:'Earth Alliance',hangar:{fighters:18}};
test('all six original EA sources have exact stats, revision and unique source digest',()=>{
 assert.deepEqual(EARTH_FIGHTER_SOURCES.map(f=>[f.serviceYear,f.combatPoints,f.structureBoxes,f.freeThrust,f.rammingFactor,f.offensiveBonus,f.initiativeBonus,f.defence.forward,f.defence.port,f.armour.forward,f.armour.aft]),[
 [2203,47,11,8,18,3,16,8,6,2,1],[2230,52,12,10,20,4,16,8,6,2,2],[2244,57,13,12,22,5,16,8,6,3,2],[2255,70,15,10,25,6,17,9,6,3,3],[2259,80,15,13,24,5,16,8,7,3,2],[2259,61,13,12,22,5,16,8,6,3,2]]);
 assert.equal(new Set(EARTH_FIGHTER_SOURCES.map(f=>f.source.sha256)).size,6);
 for(const f of EARTH_FIGHTER_SOURCES){assert.match(f.source.sha256,/^[a-f0-9]{64}$/);assert.equal(f.faction,'Earth Alliance');assert.equal(f.class,'heavy fighter');assert.equal(f.fullFlightCombatPoints,f.combatPoints*6);assert.equal(f.armour.port,2);assert.equal(f.armour.starboard,2);}
});
test('only supported fighters are offered, purchased and looked up by runtime',()=>{
 assert.equal(EARTH_FIGHTER_CATALOG.length,6);assert.equal(EARTH_STAGED_FIGHTERS.length,0);
 assert.deepEqual(fighterOptionsForCarrier(carrier),EARTH_FIGHTER_CATALOG);
 const purchase=fighterPurchase(carrier,Object.fromEntries(EARTH_FIGHTER_CATALOG.slice(0,3).map(f=>[f.id,1])));
 assert.equal(purchase.count,18);assert.equal(purchase.points,936);
 assert.equal(purchase.flights.length,3);
 for(const f of EARTH_STAGED_FIGHTERS){assert.equal(f.selectable,false);assert.ok(f.verification.blockedBy.length);assert.throws(()=>fighterFlightData(f.id),RangeError);assert.throws(()=>fighterPurchase(carrier,{[f.id]:1}),RangeError);}
 assert.equal(fighterOptionsForCarrier({...carrier,faction:'Narn Regime'}).some(f=>f.faction==='Earth Alliance'),false);
 assert.deepEqual(fighterOptionsForCarrier({...carrier,hangar:{fighters:18,allowedFighterClass:'light fighter'}}),[]);
 assert.deepEqual(fighterOptionsForCarrier({...carrier,hangar:{fighters:18,allowedFighterIds:[EARTH_FIGHTER_CATALOG[2].id]}}),[EARTH_FIGHTER_CATALOG[2]]);
});
test('all conventional Starfuries reuse linked Standard damage and fighter defensive fire',()=>{
 for(const f of EARTH_FIGHTER_CATALOG.slice(0,3)){
  const flight={...newFighterFlight(f.id),kind:'fighter-flight',status:'deployed',id:f.id};
  assert.equal(f.weapon.guns,2);assert.equal(f.weapon.linked,true);assert.equal(f.weapon.damageMode,'standard');assert.equal(f.weapon.fireControl,null);assert.equal(f.weapon.rangePenaltyPerHex,-2);
  assert.equal(rollFighterWeaponDamage(f.weapon,()=>6),10);
  const hits=resolveFlightAttack(flight,15,1);assert.equal(hits.hits,6);assert.equal(hits.gunHits,12);
  const reserve=fighterDefensiveReserve(flight,1);assert.equal(reserve.groups.length,6);assert.equal(reserve.total,-12);
  const fired=recordFighterWeaponFire(f,flight,1);assert.equal(fighterWeaponReadiness(f,fired,1)[0].ready,false);assert.equal(fighterWeaponReadiness(f,fired,2)[0].ready,true);
  const killed=resolveFighterVolleys(flight,{slot:1,direction:'aft',volleys:[10,10],linked:true});assert.equal(fighterFlightStatus(killed.flight).activeCount,5);
 }
 const g=weaponRecord('gatling-pulse-cannon');assert.equal(g.interceptRating,-2);assert.equal(g.damageMode,'standard');assert.equal(rollFighterWeaponDamage(g,()=>6),18);
});
test('specialist printed equipment retained in executable source data',()=>{
 const gamma=EARTH_FIGHTER_CATALOG.find(f=>f.ammunitionWeapon?.snapFire);const badger=EARTH_FIGHTER_CATALOG.find(f=>f.tailWeapon);const thunderbolt=EARTH_FIGHTER_CATALOG.find(f=>f.navigatorOption);
 assert.equal(badger.sourceEquipment.tailGun.linked,false);assert.equal(badger.sourceEquipment.missile.capacity,8);
 assert.equal(thunderbolt.sourceEquipment.missile.capacity,6);assert.deepEqual(thunderbolt.sourceEquipment.navigator,{points:10,initiativeBonus:1,missileGuidance:true});
 assert.equal(gamma.sourceEquipment.missile.dogfight,true);assert.equal(gamma.sourceEquipment.missile.capacity,4);assert.equal(gamma.sourceEquipment.economicCostBonus,4);
});
