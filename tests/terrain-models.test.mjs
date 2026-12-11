import test from 'node:test';import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {PLANET_MODELS,ASTEROID_FIELD_MODEL,planetaryEdgeHexes,planetGlobePlacement,terrainModelPlan,terrainPhysicalObjects,terrainDisplayObjects} from '../shared/terrain-models.mjs';
import {battlefieldSettings,newTerrainZone,validateMapHazards} from '../shared/terrain-editor.mjs';
test('all six planets and dense asteroid asset are registered separately from ship models',()=>{assert.equal(Object.keys(PLANET_MODELS).length,6);assert.equal(ASTEROID_FIELD_MODEL.url,'/models/terrain/asteroid-field.glb.gz');assert.ok(Object.values(PLANET_MODELS).every(m=>m.url.endsWith('.glb.gz')));});
test('planet edge is server-generated and regenerated after map resize',()=>{const h=newTerrainZone('planet',[],MAP_PRESETS.standard);const out=battlefieldSettings('normal-space','outer-rect',[{...h,hexes:[{q:1,r:1}],boardEdge:'top',curvature:2}]).terrainHazards[0];assert.deepEqual(out.hexes,planetaryEdgeHexes(MAP_PRESETS['outer-rect'],'top',2));assert.throws(()=>validateMapHazards('standard',[{...h,hexes:[{q:1,r:1}]}]),/footprint/);});
test('edge globe has a finite outward offset and a stable display radius on every board',()=>{for(const map of Object.values(MAP_PRESETS))for(const boardEdge of ['top','bottom','left','right'])for(const curvature of [0,1,2]){const h={...newTerrainZone('planet',[],map),boardEdge,curvature},p=planetGlobePlacement(map,h);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.radius>0);assert.ok(planetaryEdgeHexes(map,boardEdge,curvature).every(x=>boardContains(map,x)));}});
test('model plan uses authoritative live terrain, deduplicates asteroid hexes and removes destroyed bodies',()=>{const map=MAP_PRESETS.standard,p=newTerrainZone('planet',[],map),a={id:'a',type:'asteroid',hexes:[{q:3,r:4}]},b={...a,id:'b'};const plan=terrainModelPlan(map,[p,a,b]);assert.equal(plan.planets.length,1);assert.equal(plan.asteroids.length,1);assert.deepEqual(terrainModelPlan(map,[]),{planets:[],asteroids:[]});const [o]=terrainPhysicalObjects([p]);assert.deepEqual(o.hazardIds,[p.id]);assert.equal(terrainDisplayObjects([p],[o]).length,1);});
test('moon placement keeps selected hexes and rejects an unknown model',()=>{const h={...newTerrainZone('moon',[]),hexes:[{q:3,r:4},{q:4,r:4}]};assert.equal(terrainModelPlan(MAP_PRESETS.standard,[h]).planets.length,1);assert.throws(()=>battlefieldSettings('normal-space','standard',[{...h,modelId:'unregistered'}]),/model/);});

import {planetaryGravityTarget} from '../shared/terrain-models.mjs';
import {scenarioMapCells} from '../shared/planet-cracker-scenario-ui.mjs';
test('attached zones follow the planet edge or moon centre, with explicit strength and painted coverage',()=>{
 const map=MAP_PRESETS.standard,p=newTerrainZone('planet',[],map),moon={...newTerrainZone('moon',[p],map),hexes:[{q:8,r:8},{q:9,r:8},{q:9,r:7},{q:8,r:7},{q:7,r:8},{q:7,r:9},{q:8,r:9}]};
 const gravity={id:'pull',type:'gravity',bodyId:p.id,strength:2,hexes:[{q:3,r:4}]},air={id:'air',type:'atmosphere',bodyId:p.id,thickness:1,hexes:[{q:1,r:4}]};
 const hazards=battlefieldSettings('normal-space','standard',[p,moon,gravity,air]).terrainHazards;
 assert.deepEqual(terrainPhysicalObjects(hazards).find(o=>o.id==='terrain-object:'+p.id).hazardIds,[p.id,'pull','air']);
 for(const preset of Object.values(MAP_PRESETS))for(const edge of ['top','bottom','left','right'])assert.deepEqual(planetaryGravityTarget(preset,{...p,boardEdge:edge}).edgeCells,planetaryEdgeHexes(preset,edge,0));
 assert.deepEqual(planetaryGravityTarget(map,moon),{source:{q:8,r:8}});
});
test('map presents actual local hazard cells, strength, gas giant classification and the board-wide storm without an opaque overlay',()=>{
 const map=MAP_PRESETS.standard,p={...newTerrainZone('planet',[],map),modelId:'planet-gas-giant'},pos={q:4,r:8};
 const hazards=[p,{id:'air',type:'atmosphere',bodyId:p.id,thickness:2,hexes:[pos]},{id:'debris',type:'debris',strength:3,hexes:[{q:5,r:8}]},{id:'dust',type:'dust',hexes:[{q:6,r:8}]},{id:'rocks',type:'asteroid',hexes:[{q:7,r:8}]},{id:'battlefield-storm:1',type:'electromagnetic-storm',hexes:[{q:9,r:8}]}];
 const objects=terrainDisplayObjects(hazards,terrainPhysicalObjects(hazards)),cells=scenarioMapCells(map,objects);
 assert.equal(objects.filter(x=>x.id==='terrain-object:'+p.id).length,1);
 assert.equal(objects.find(x=>x.id==='terrain-object:'+p.id).kind,'zone');
 assert.match(objects.find(x=>x.id==='terrain-zone:air').label,/Thickness 2/);
 assert.equal(cells.find(c=>c.q===4&&c.r===8).terrainKind,'atmosphere');
 assert.equal(cells.find(c=>c.q===5&&c.r===8).terrainKind,'debris');
 assert.equal(cells.find(c=>c.q===6&&c.r===8).terrainKind,'dust');
 assert.equal(cells.find(c=>c.q===7&&c.r===8).terrainKind,'asteroid');
 assert.ok(!cells.some(c=>c.q===9&&c.r===8));
 assert.equal(objects.find(x=>x.id==='terrain-zone:battlefield-storm:1').overlay,false);
});
