import test from 'node:test';
import assert from 'node:assert/strict';
import {RUTARIAN_FLIGHT_DATA as rutarian,SENTRI_FLIGHT_DATA as sentri,RAZIK_FLIGHT_DATA as razik} from '../shared/fighter-catalog.mjs';
import {fighterWeaponOptions,fighterWeaponReadiness,selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
test('Rutarian can fire ion bolt every second turn and light guns between',()=>{
 const initial={};
 const first=recordFighterWeaponFire(rutarian,initial,1,'alternate');
 assert.deepEqual(initial,{});
 assert.throws(()=>selectFighterWeapon(rutarian,first,1,'primary'));
 assert.throws(()=>selectFighterWeapon(rutarian,first,2,'alternate'));
 const second=recordFighterWeaponFire(rutarian,first,2,'primary');
 assert.equal(selectFighterWeapon(rutarian,second,3,'alternate').name,'Ion Bolt');
 assert.equal(fighterWeaponReadiness(rutarian,second,3).length,2);
 assert.throws(()=>selectFighterWeapon(rutarian,second,3,'invalid'));
});
test('existing fighters retain single weapon and damage dice',()=>{
 for(const [data,damage] of [[sentri,6],[razik,5]]){
  assert.equal(fighterWeaponOptions(data).length,1);
  assert.equal(rollFighterWeaponDamage(selectFighterWeapon(data,{},1),()=>4),damage);
  const fired=recordFighterWeaponFire(data,{},1);
  assert.throws(()=>selectFighterWeapon(data,fired,1));
  assert.ok(selectFighterWeapon(data,fired,2));
 }
 assert.equal(rollFighterWeaponDamage(rutarian.alternateWeapon,()=>4),12);
 assert.throws(()=>rollFighterWeaponDamage(rutarian.alternateWeapon,()=>7));
});
