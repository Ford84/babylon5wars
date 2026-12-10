import {EXPECTED_PLAYABLE_IDS} from '../shared/ship-activation-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG,getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {auditVorchanIdentification} from '../shared/vorchan-scs-identification.mjs';

test('built-in catalogue contains selectable, versioned Centauri and Minbari ships',()=>{
 assert.equal(new Set(BUILTIN_SHIP_CATALOG.map(h=>h.id)).size,BUILTIN_SHIP_CATALOG.length);
 for(const id of ['minbari-leshath-v2-2e-sf','minbari-letann-v2-2e-sf2','minbari-morshin-v2-2e-sf','minbari-shantavi-v2-2e-sf','minbari-tigara-v2-2e-sf']){const h=getBuiltinShip(id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);}
 for(const id of ["centauri-amar-v2-2e-sf","centauri-balvarin-v2-2e-sf","centauri-balvarix-v2-2e-sf","centauri-decurion-v2-2e-sf"]){const h=getBuiltinShip(id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);}
 assert.deepEqual(BUILTIN_SHIP_CATALOG.filter(h=>h.selectable===true&&h.automaticCombatReady===true).map(h=>h.id).sort(),EXPECTED_PLAYABLE_IDS);
 const ship=getBuiltinShip('centauri-vorchan-v3-2e-sf');
 assert.ok(ship);assert.equal(ship.faction,'Centauri Republic');
 assert.equal(ship.source.revision,'Version 3: 2E/SF');
 assert.equal(ship.combatPoints,360);assert.equal(ship.initiativeBonus,8);
 assert.equal(ship.weapons.length,2);assert.equal(ship.weapons.reduce((n,w)=>n+w.mounts,0),3);
 assert.equal(ship.selectable,true);assert.equal(ship.automaticCombatReady,true);
 assert.equal(getBuiltinShip('unknown'),null);
});
test('catalogue preserves independently counted structural damage tracks',()=>{
 const ship=getBuiltinShip('centauri-vorchan-v3-2e-sf');
 assert.equal(ship.scs.systems.length,18);
 assert.deepEqual(auditVorchanIdentification().unverifiedTracks,[]);
 assert.deepEqual(ship.scs.systems.filter(s=>s.kind==='structure').map(s=>s.boxes),[48,28,44]);
 assert.equal(listBuiltinShips().length,BUILTIN_SHIP_CATALOG.length);
});

test('Vorchan three weapon mounts resolve to individually tracked SCS systems',()=>{
 const ship=getBuiltinShip('centauri-vorchan-v3-2e-sf');
 assert.equal(ship.weaponMounts.length,3);
 const systems=new Map(ship.scs.systems.map(s=>[s.id,s]));
 for(const mount of ship.weaponMounts){
  const system=systems.get(mount.id);
  assert.ok(system,'missing mount damage track '+mount.id);
  assert.equal(system.kind,'weapon');
  assert.equal(system.boxes,mount.damageBoxes);
  assert.equal(system.armour,mount.armour);
  assert.ok(ship.weapons.some(w=>w.id===mount.weaponId));
  assert.equal(mount.arc.verified,true,'player-confirmed firing arc required');
 }
 assert.equal(ship.weaponMounts.filter(m=>m.weaponId==='plasma-accelerator').length,1);
 assert.equal(ship.weaponMounts.filter(m=>m.weaponId==='twin-array').length,2);
});

import {shipDisplayName,shipsForRace} from '../shared/ship-races.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
test('Earth Alliance display names omit faction prefixes and sort by the displayed ship name',()=>{
 assert.equal(shipDisplayName('EA Omega Destroyer (Beta Model)'),'Omega Destroyer (Beta Model)');
 assert.equal(shipDisplayName('ea Hyperion Heavy Cruiser'),'Hyperion Heavy Cruiser');
 assert.equal(shipDisplayName('Eagle Patrol Ship'),'Eagle Patrol Ship');
 assert.equal(shipDisplayName('Centauri Vorchan Attack Cruiser'),'Vorchan Attack Cruiser');
 assert.equal(shipDisplayName('Earth Lamprey Breaching Pod'),'Lamprey Breaching Pod');
 assert.equal(shipDisplayName('Earth Alliance Omega Destroyer'),'Omega Destroyer');
 const sample=[{id:'z',name:'EA Omega Destroyer',faction:'Earth Alliance'},{id:'a',name:'Avenger Carrier',faction:'Earth Alliance'},{id:'h',name:'EA Hyperion Cruiser',faction:'Earth Alliance'},{id:'n',name:'Nova Dreadnought',faction:'Earth Alliance'}];
 assert.deepEqual(shipsForRace(sample,'earth-alliance').map(x=>x.id),['a','h','n','z']);
 assert.equal(sample[0].name,'EA Omega Destroyer');
 for(const records of [BUILTIN_SHIP_CATALOG,SHOWCASE_MODELS]){
  const ships=shipsForRace(records,'earth-alliance');
  assert.ok(ships.length>0);
  const labels=ships.map(x=>shipDisplayName(x.name??x.label));
  assert.ok(labels.every(n=>!/^EA\s/i.test(n)));
  assert.deepEqual(labels,[...labels].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true})));
 }
 assert.ok(SHOWCASE_MODELS.filter(m=>m.faction==='Earth Alliance').every(m=>!/^EA\s/i.test(m.label)));
});
