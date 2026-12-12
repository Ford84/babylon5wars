import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,weaponRecord,fighterWeapon} from '../shared/weapon-catalog.mjs';
import {BUILTIN_WEAPON_DEFINITIONS} from '../shared/weapons/index.mjs';
import {IMPORTED_WEAPON_DEFINITIONS} from '../shared/imported-weapons.mjs';
import {IMPORTED_SHIP_SOURCES,IMPORTED_SHIPS,IMPORTED_SHIP_MODULE_PATHS} from '../shared/imported-ships.mjs';
import {serializeImportedShipIndex,serializeImportedShipRecord} from '../shared/imported-ship-serialization.mjs';
import {SITARA_FLIGHT_DATA} from '../shared/sitara-fighter.mjs';
import {BALLISTIC_TORPEDO} from '../shared/ballistic-weapons.mjs';
import {LARISI} from '../shared/combat-flyers.mjs';
test('individual definition modules have unique IDs and preserve catalogue data',()=>{
 const definitions=[...BUILTIN_WEAPON_DEFINITIONS,...IMPORTED_WEAPON_DEFINITIONS];
 assert.equal(new Set(definitions.map(x=>x.record.id)).size,definitions.length);
 for(const {record} of definitions){if(!Object.hasOwn(WEAPON_CATALOG,record.id))continue;const active=weaponRecord(record.id);for(const [key,value] of Object.entries(record))if(!['verification','behaviour'].includes(key))assert.deepEqual(active[key],value,record.id+' '+key);}
 assert.equal(weaponRecord('twin-array').behaviour.independentGuns,2);assert.equal(weaponRecord('guardian-array').behaviour.guardianInterception,true);
});
test('all imported hulls resolve weapon installations at runtime without stored stats',()=>{
 for(const [i,h] of IMPORTED_SHIP_SOURCES.entries())for(const [j,w] of h.weapons.entries()){
  const installation=w.technologyOrigin===undefined?{}:{technologyOrigin:w.technologyOrigin};
  assert.deepEqual(Object.keys(w).sort(),w.technologyOrigin===undefined?['id','mounts']:['id','mounts','technologyOrigin']);assert.deepEqual(IMPORTED_SHIPS[i].weapons[j],{...weaponRecord(w.id),mounts:w.mounts,...installation});
 }
 const generated=serializeImportedShipIndex(IMPORTED_SHIP_MODULE_PATHS);assert.ok(generated.includes('shipWeapon(w.id,w.mounts,w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{})'));assert.ok(!generated.includes('"damageDice"'));
 for(const hull of IMPORTED_SHIPS){const module=serializeImportedShipRecord(hull);assert.ok(module.files.every(f=>!f.content.includes('"damageDice"')),hull.id);if(hull.weapons.some(w=>w.technologyOrigin==='first-one'))assert.ok(module.files[0].content.includes('"technologyOrigin":"first-one"'),hull.id);}
 const patrol=IMPORTED_SHIP_SOURCES.find(h=>h.id==='shadow-patrol-cruiser-v1-2e-wa');assert.equal(patrol.weapons[0].technologyOrigin,'first-one');
});
test('ballistic and armed shuttle projections use the same weapon statistics',()=>{
 const torpedo=weaponRecord('ballistic-torpedo');for(const key of ['capacity','powerRequired','maximumLaunchRange','maximumTravelRange','fireControl','damageDice'])assert.deepEqual(BALLISTIC_TORPEDO[key],torpedo[key]);
 assert.equal(LARISI.weapon.damage,weaponRecord('light-particle-gun').damage);assert.equal(LARISI.weapon.rangePenaltyPerHex,weaponRecord('light-particle-gun').rangePenaltyPerHex);
 assert.deepEqual(SITARA_FLIGHT_DATA.weapon,fighterWeapon('ion-bolt',1,false,{firingArc:'standard-fighter-forward'}));
});
