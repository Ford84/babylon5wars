import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TIRRITH_MODEL,BACKGROUND_PLANET_MODELS,PLANET_MODELS,PLANETOID_MODELS,EDGE_BODY_MODELS,planetModelChoices} from '../shared/terrain-models.mjs';
test('Tirrith is a stationary scenario-only background model',()=>{
 assert.equal(BACKGROUND_PLANET_MODELS[TIRRITH_MODEL.id],TIRRITH_MODEL);
 assert.equal(TIRRITH_MODEL.stationary,true);
 assert.equal(TIRRITH_MODEL.backgroundOnly,true);
 for(const catalogue of [PLANET_MODELS,PLANETOID_MODELS,EDGE_BODY_MODELS])assert.ok(!Object.hasOwn(catalogue,TIRRITH_MODEL.id));
});
test('Tirrith graphics tiers resolve valid static GLBs with descending fallback',()=>{
 for(const [quality,expected] of [['standard',[1]],['high',[2,1]],['4k',[4,2,1]],['ultra',[4,2,1]]]){
  const choices=planetModelChoices(TIRRITH_MODEL,quality);
  assert.deepEqual(choices.map(c=>c.resolution),expected);
  for(const c of choices){
   assert.equal(c.format,'glb');
   assert.equal(c.stationary,true);
   const data=readFileSync(new URL('../public'+c.url,import.meta.url));
   assert.equal(data.toString('ascii',0,4),'glTF');
   assert.equal(data.readUInt32LE(4),2);
   assert.equal(data.readUInt32LE(8),data.length);
   assert.ok(data.length<25*1024*1024);
   const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
   assert.ok(json.meshes.length>0);
   assert.ok(!json.animations?.length);
  }
 }
});

import {tirrithCelestialPlacement,terrainModelPlan,terrainPhysicalObjects} from '../shared/terrain-models.mjs';
import {MAP_PRESETS,boardHexes} from '../shared/battle-setup.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
test('Tirrith fixed celestial placement is deterministic, separated and scenario-specific',()=>{
 const map=MAP_PRESETS.tirrith_system;
 const [planet,moon]=tirrithCelestialPlacement(map);
 assert.deepEqual(tirrithCelestialPlacement(map),[planet,moon]);
 assert.equal(planet.model.stationary,true);
 assert.equal(moon.model.stationary,true);
 assert.equal(moon.model.id,'planet-moon');
 assert.ok(Math.hypot(planet.x-moon.x,planet.z-moon.z)>planet.radius+moon.radius*1.25);
 for(const h of boardHexes(map)){
  const p=hexWorld(h.q,h.r);
  assert.ok(Math.hypot(p.x-planet.x,p.z-planet.z)>planet.radius);
 }
 assert.deepEqual(terrainModelPlan(map,[]).planets,[planet,moon]);
 assert.deepEqual(terrainPhysicalObjects([]),[]);
 for(const [id,other] of Object.entries(MAP_PRESETS))if(id!=='tirrith_system')assert.deepEqual(tirrithCelestialPlacement(other),[]);
});

import {tirrithBackgroundDisplay,TIRRITH_EARTH_RADIUS_RATIO,TIRRITH_LUNAR_ORBIT_RADII,TIRRITH_MOON_VISUAL_SCALE} from '../shared/terrain-models.mjs';
test('Tirrith uses an Earth–Moon scale and a distant orbit with a compressed background view',()=>{
 const [planet,moon]=tirrithCelestialPlacement(MAP_PRESETS.tirrith_system);
 const visibleMoon=moon.radius*TIRRITH_MOON_VISUAL_SCALE;
 assert.ok(Math.abs(planet.radius/visibleMoon-TIRRITH_EARTH_RADIUS_RATIO)<1e-9);
 assert.ok(Math.abs(Math.hypot(planet.x-moon.x,planet.z-moon.z)/visibleMoon-TIRRITH_LUNAR_ORBIT_RADII)<1e-8);
 const display=tirrithBackgroundDisplay(planet,{x:moon.x,y:visibleMoon*10,z:moon.z});
 assert.ok(display.radius<planet.radius);
 const displaySeparation=Math.hypot(display.x-moon.x,display.z-moon.z);
 const physicalSeparation=Math.hypot(planet.x-moon.x,planet.z-moon.z);
 const previousSeparation=moon.radius*(1.25+3.67+.65);
 assert.ok(displaySeparation>2*previousSeparation);
 assert.ok(physicalSeparation>2*displaySeparation);
 assert.deepEqual(tirrithCelestialPlacement(MAP_PRESETS.tirrith_system)[1],moon);
});
