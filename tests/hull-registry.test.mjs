import test from 'node:test';
import assert from 'node:assert/strict';
import * as legacy from '../shared/vorchar.mjs';
import {createHullRegistry,HULL_PROFILES,hullProfile,hullSystems,hullWeapon,hullThrusters} from '../shared/hull-registry.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
test('legacy exports preserve existing hull identities and catalogue coverage',()=>{
 assert.equal(legacy.HULL_PROFILES,HULL_PROFILES);
 for(const name of ['hullProfile','hullSystems','hullWeapon','hullThrusters'])assert.equal(legacy[name],{hullProfile,hullSystems,hullWeapon,hullThrusters}[name]);
 assert.deepEqual(HULL_PROFILES.map(h=>h.id),BUILTIN_SHIP_CATALOG.map(h=>h.id));
 for(const h of HULL_PROFILES)assert.equal(hullProfile(h.id),h);
 assert.equal(hullProfile('unknown'),null);
 assert.equal(hullSystems('unknown'),HULL_PROFILES[0].scs.systems);
});
test('registry accepts faction-neutral records without Centauri fallback',()=>{
 const record={id:'test-hull',faction:'test',scs:{systems:[{id:'drive',kind:'thruster',iconValue:4}]},weaponMounts:[{id:'mount',weaponId:'gun'}],weapons:[{id:'gun'}]};
 const r=createHullRegistry([record]);
 assert.equal(r.profile(record.id),record);
 assert.deepEqual(r.thrusters(record.id),{drive:4});
 assert.equal(r.weapon(record.id,'mount'),record.weapons[0]);
 assert.deepEqual(r.systems('unknown'),[]);
 assert.throws(()=>createHullRegistry([record,record]));
 assert.throws(()=>createHullRegistry([record],{fallbackId:'unknown'}));
});
