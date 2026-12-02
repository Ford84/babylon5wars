import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/vorchar.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {hullAssets,SMALL_CRAFT_ASSETS,SCS_FONT_ROLES} from '../shared/ship-assets.mjs';
test('every selectable catalogue ship has a unique registered hull and schematic',()=>{
 assert.equal(new Set(HULL_PROFILES.map(h=>h.id)).size,HULL_PROFILES.length);
 for(const ship of BUILTIN_SHIP_CATALOG){
  assert.ok(hullProfile(ship.id),ship.id);
  assert.equal(hullProfile(ship.id).combatPoints,ship.combatPoints);
  assert.ok(hullAssets(ship.id).scsImage.startsWith('/images/'),ship.id);
 }
 assert.equal(hullProfile('unknown'),null);
 assert.equal(hullAssets('unknown'),null);
});
test('small craft assets and typography retain their existing roles',()=>{
 assert.equal(SMALL_CRAFT_ASSETS.sentri.format,'glb-gzip');
 assert.equal(SMALL_CRAFT_ASSETS.larisi.format,'glb-gzip');
 assert.equal(SMALL_CRAFT_ASSETS.razik.format,'glb-gzip');
 assert.equal(SCS_FONT_ROLES.section,'Omni Black');
});

test('Rutarian preview uses supplied painted model',()=>{assert.equal(SMALL_CRAFT_ASSETS.rutarian.format,'glb-gzip');assert.ok(SMALL_CRAFT_ASSETS.rutarian.url.endsWith('centauri-rutarian-painted.glb.gz'));});
