import test from 'node:test';
import assert from 'node:assert/strict';
import {RUTARIAN_FLIGHT_DATA as r,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
test('Rutarian official SCS statistics and weapon options',()=>{
 assert.equal(r.structureBoxes,11);
 assert.deepEqual(r.armour,{forward:4,port:3,starboard:3,aft:1});
 assert.equal(r.combatPoints*r.fighterCount,450);
 assert.equal(r.alternateWeapon.damage,'3d6');
 assert.deepEqual(r.alternateWeapon.fireControl,[0,0,-4]);
 assert.equal(r.specialRules.stealth,true);
 assert.equal(r.specialRules.mutuallyExclusiveWeapons,true);
 assert.equal(r.selectable,false);
 assert.ok(!fighterOptionsForCarrier({faction:'Centauri Republic',hangar:{fighters:12}}).some(f=>f.id===r.id));
});
