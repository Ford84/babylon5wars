import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/vorchar.mjs';
import {BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {hullAssets,SMALL_CRAFT_ASSETS,SCS_FONT_ROLES,tacticalShuttleModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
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

test('racial breaching pods resolve their own model and viewer entry',()=>{
 for(const [id,asset] of [['earth-breaching-pod',SMALL_CRAFT_ASSETS.earthPod],['narn-breaching-pod',SMALL_CRAFT_ASSETS.narnPod],['narn-armed-breaching-pod',SMALL_CRAFT_ASSETS.narnPod]]){
  assert.equal(tacticalShuttleModel({craftType:id}),asset);assert.ok(SHOWCASE_MODELS.some(m=>m.id===asset.id&&m.url===asset.url));
 }
});

test('fighter display slots occupy distinct positions in three dimensions for every model',async()=>{
 const {FIGHTER_DISPLAY_POSITIONS,FIGHTER_MODELS,fighterModel,fighterDisplayPosition}=await import('../shared/ship-assets.mjs');
 assert.equal(FIGHTER_DISPLAY_POSITIONS.length,6);
 assert.equal(new Set(FIGHTER_DISPLAY_POSITIONS.map(p=>p.slice(0,3).join(','))).size,6);
 assert.ok(new Set(FIGHTER_DISPLAY_POSITIONS.map(p=>p[1])).size>=5);
 for(const id of [...Object.keys(FIGHTER_MODELS),'unregistered-fighter']){
  const model=fighterModel(id);if(id==='vorlon-assault-fighter-v2-2e-sf2'){assert.deepEqual(model.formation,[[0,0]]);assert.deepEqual(fighterDisplayPosition(model,1),[0,0,0,0,0]);assert.equal(fighterDisplayPosition(model,2),null);}else assert.equal(model.formation.length,6);
 }
});

test('only requested new assets receive the extra half-turn, including shared aliases and petal poses',async()=>{
 const {modelYawCorrection,tacticalModelYaw,PREPARED_SHIP_MODELS,FIGHTER_MODELS,showcaseOpenPetalModel}=await import('../shared/ship-assets.mjs');
 const {facingYawRadians}=await import('../shared/ship-facing.mjs');
 const vorlons=PREPARED_SHIP_MODELS.filter(m=>m.faction==='Vorlon Empire');
 assert.ok(vorlons.length>=10);
 for(const model of [...vorlons,...SHOWCASE_MODELS.filter(m=>m.faction==='Vorlon Empire'&&m.url)]){
  assert.equal(modelYawCorrection(model),Math.PI,model.id);
  for(let facing=0;facing<6;facing++)assert.equal(tacticalModelYaw(facing,model),facingYawRadians(facing)+Math.PI);
 }
 for(const model of Object.values(FIGHTER_MODELS).filter(m=>m.faction==='Vorlon Empire')){
  assert.equal(modelYawCorrection(model),Math.PI);
  const open=showcaseOpenPetalModel(model);assert.ok(open);assert.equal(modelYawCorrection(open),Math.PI);
 }
 for(const type of ['centauri-breaching-pod','earth-breaching-pod','narn-breaching-pod','narn-armed-breaching-pod']){
  assert.equal(modelYawCorrection(tacticalShuttleModel({craftType:type})),Math.PI,type);
 }
 assert.equal(modelYawCorrection(tacticalShuttleModel({craftType:'minbari-breaching-pod'})),0);
 assert.equal(modelYawCorrection(SMALL_CRAFT_ASSETS.larisi),0);
 assert.equal(modelYawCorrection(SMALL_CRAFT_ASSETS.minbariFlyer),0);
 const scout=PREPARED_SHIP_MODELS.find(m=>m.id==='shadow-scout-destroyer');assert.ok(scout);
 assert.equal(modelYawCorrection(scout),Math.PI);
 for(const model of PREPARED_SHIP_MODELS.filter(m=>m.faction==='Shadows'&&m.id!==scout.id))assert.equal(modelYawCorrection(model),0,model.id);
});
