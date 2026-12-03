import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STAGED_WEAPON_CATALOG,WEAPON_CATALOG,weaponRecord} from '../shared/weapon-catalog.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {executableShipMode} from '../shared/weapon-modes.mjs';
import {weaponType} from '../shared/weapon-types.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
const source=JSON.parse(readFileSync(new URL('../ship-imports/white-star/weapons.source.json',import.meta.url),'utf8'));
const whiteStar=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url),'utf8'));
test('White Star staged weapon catalogue preserves the reviewed v3 source cards',()=>{
 for(const card of source){
  const {verification,...record}=STAGED_WEAPON_CATALOG[card.id];
  assert.deepEqual(record,card);
  assert.equal(verification.readyForCombat,false);
  const {behaviour,verification:registered,...active}=weaponRecord(card.id);
  assert.deepEqual(active,card);assert.equal(registered.registeredForShipFire,true);assert.equal(registered.readyForCombat,false);
 }
});
test('real v3 source records map into prepared advanced profiles',()=>{
 const laser=prepareAdvancedWeapon(STAGED_WEAPON_CATALOG['improved-neutron-laser']);
 assert.deepEqual(laser.sustained,{power:7,armingTurns:3,maxTurns:3,damageMode:'raking'});
 assert.equal(laser.executable,false);
 const pulsar=prepareAdvancedWeapon(STAGED_WEAPON_CATALOG['molecular-pulsar']);
 assert.deepEqual(pulsar.pulse,{damage:10,dieSides:5,maximum:7,grouping:3,armingTurns:2,rapid:{dieSides:3,maximum:3,armingTurns:1}});
 assert.equal(pulsar.executable,false);
});
test('reviewed source import stays immutable while registered White Star is available for manual play',()=>{
 assert.equal(whiteStar.selectable,false);
 assert.equal(whiteStar.automaticCombatReady,false);
 assert.equal(hullProfile(whiteStar.id).automaticCombatReady,true);
 assert.equal(getBuiltinShip(whiteStar.id).selectable,true);
 for(const mode of ['Pulse','Sustained'])assert.ok(executableShipMode(mode));
 assert.equal(weaponType('Molecular').status,'implemented');
});
