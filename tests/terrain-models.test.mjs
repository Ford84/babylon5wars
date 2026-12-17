import test from 'node:test';import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {PLANET_MODELS,ASTEROID_FIELD_MODEL,planetaryEdgeHexes,planetGlobePlacement,terrainModelPlan,terrainPhysicalObjects,terrainDisplayObjects} from '../shared/terrain-models.mjs';
import {battlefieldSettings,newTerrainZone,validateMapHazards} from '../shared/terrain-editor.mjs';
test('all six planets and shared asteroid library resolve active asset paths',()=>{assert.equal(Object.keys(PLANET_MODELS).length,6);assert.equal(ASTEROID_FIELD_MODEL.url,'/models/terrain/asteroid-rocks.glb.gz');assert.equal(ASTEROID_FIELD_MODEL.sceneLibrary,true);for(const model of Object.values(PLANET_MODELS)){assert.ok(readFileSync(new URL('../public'+model.url,import.meta.url)).length>0);for(const quality of ['standard','high','4k','ultra'])for(const choice of planetModelChoices(model,quality))for(const asset of [choice,...(choice.layers??[])])assert.ok(existsSync(new URL('../public'+asset.url,import.meta.url)),asset.url);}});
test('planet edge is server-generated and regenerated after map resize',()=>{const h=newTerrainZone('planet',[],MAP_PRESETS.standard);const out=battlefieldSettings('normal-space','outer-rect',[{...h,hexes:[{q:1,r:1}],boardEdge:'top',curvature:2}]).terrainHazards[0];assert.deepEqual(out.hexes,planetaryEdgeHexes(MAP_PRESETS['outer-rect'],'top',2));assert.throws(()=>validateMapHazards('standard',[{...h,hexes:[{q:1,r:1}]}]),/footprint/);});
test('edge globe has a finite outward offset and a stable display radius on every board',()=>{for(const map of Object.values(MAP_PRESETS))for(const boardEdge of ['top','bottom','left','right'])for(const curvature of [0,1,2]){const h={...newTerrainZone('planet',[],map),boardEdge,curvature},p=planetGlobePlacement(map,h);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.radius>0);assert.ok(planetaryEdgeHexes(map,boardEdge,curvature).every(x=>boardContains(map,x)));}});
test('model plan uses authoritative live terrain, deduplicates asteroid hexes and removes destroyed bodies',()=>{const map=MAP_PRESETS.standard,p=newTerrainZone('planet',[],map),a={id:'a',type:'asteroid',hexes:[{q:3,r:4}]},b={...a,id:'b'};const plan=terrainModelPlan(map,[p,a,b]);assert.equal(plan.planets.length,1);assert.equal(plan.asteroids.length,1);assert.deepEqual(terrainModelPlan(map,[]),{planets:[],asteroids:[],rocks:[]});const [o]=terrainPhysicalObjects([p]);assert.deepEqual(o.hazardIds,[p.id]);assert.equal(terrainDisplayObjects([p],[o]).length,1);});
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

import {ASTEROID_MODELS,ASTEROID_ROCK_LIBRARY,placeIndividualAsteroid,asteroidFootprint} from '../shared/terrain-models.mjs';
import {validateTerrainHazards,terrainEntries} from '../shared/terrain-hazards.mjs';
import {boardHexAt} from '../shared/battle-setup.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
test('all ten model choices map to the actual shared GLB scene indices',()=>{
 const catalogue=JSON.parse(readFileSync(new URL('../public/models/terrain/asteroid-rocks.json',import.meta.url),'utf8'));
 const glb=gunzipSync(readFileSync(new URL('../public/models/terrain/asteroid-rocks.glb.gz',import.meta.url)));
 const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString('utf8'));
 assert.equal(json.scenes.length,10);assert.equal(ASTEROID_ROCK_LIBRARY.sceneLibrary,true);
 assert.deepEqual(Object.values(ASTEROID_MODELS).map(m=>[m.id,m.scene]),catalogue.models.map(m=>[m.id,m.scene]));
 for(const m of Object.values(ASTEROID_MODELS))assert.equal(json.scenes[m.scene].name,m.id);
});
test('individual asteroid placement is deterministic and fits every board, while forged coverage fails',()=>{
 for(const [preset,map] of Object.entries(MAP_PRESETS)){
  const centre=boardHexAt(map,10,10);
  for(let n=0;n<=4;n++){
   const h=placeIndividualAsteroid(map,newTerrainZone('individual-asteroid',[]),{asteroidCentre:centre,asteroidRadius:n,asteroidRotation:359,modelId:'asteroid-10'});
   assert.equal(h.hexes.length,1+3*n*(n+1));assert.deepEqual(battlefieldSettings('normal-space',preset,[h]).terrainHazards,[h]);
   assert.deepEqual(terrainEntries([h],[centre]).map(e=>e.hazardType),['asteroid']);
   assert.throws(()=>validateMapHazards(preset,[{...h,hexes:[{q:0,r:0}]}]),/footprint/);
  }
  assert.throws(()=>placeIndividualAsteroid(map,newTerrainZone('individual-asteroid',[]),{asteroidCentre:boardHexAt(map,0,0),asteroidRadius:1}),/inside/);
 }
 const map=MAP_PRESETS.standard,h=placeIndividualAsteroid(map,newTerrainZone('individual-asteroid',[]),{asteroidCentre:{q:8,r:8}});
 for(const bad of [{modelId:'asteroid-11'},{asteroidRotation:360},{asteroidRadius:5},{asteroidCentre:null},{modelId:undefined}])assert.throws(()=>validateTerrainHazards([{...h,...bad}]),/placement/);
});
test('model plan separates individual rocks from unchanged legacy fields and honours rotation, centre, size and removal',()=>{
 const map=MAP_PRESETS.standard,field={id:'field',type:'asteroid',hexes:[{q:2,r:2}]},h=placeIndividualAsteroid(map,newTerrainZone('individual-asteroid',[]),{asteroidCentre:{q:8,r:8},asteroidRotation:90});
 const larger=placeIndividualAsteroid(map,h,{asteroidRadius:2,asteroidCentre:{q:10,r:10},modelId:'asteroid-08'});
 const small=terrainModelPlan(map,[field,h]),big=terrainModelPlan(map,[field,larger]);
 assert.deepEqual(small.asteroids,big.asteroids);assert.equal(small.rocks[0].rotation,Math.PI/2);assert.equal(big.rocks[0].model.scene,7);
 assert.equal(big.rocks[0].x,hexWorld(10,10).x);assert.equal(big.rocks[0].z,hexWorld(10,10).z);assert.ok(big.rocks[0].radius>small.rocks[0].radius);
 assert.equal(terrainModelPlan(map,[field]).rocks.length,0);
 assert.equal(terrainDisplayObjects([larger])[0].label,'Asteroid 08');
 assert.deepEqual(asteroidFootprint({...larger,asteroidRotation:270}),larger.hexes);
});

import {planetModelChoices} from '../shared/terrain-models.mjs';
import {createHash} from 'node:crypto';
test('four retained original 2K planet models have valid manifest checksums and original animation channels; standard assets remain available',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/models/terrain/high/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.models.length,4);
 assert.deepEqual(manifest.retiredModels.map(m=>m.id).sort(),['planet-continental','planet-frozen']);
 for(const model of Object.values(PLANET_MODELS).filter(m=>!['planet-continental','planet-frozen'].includes(m.id))){
  const [high,standard]=planetModelChoices(model);
  assert.equal(high.url,'/models/terrain/high/'+model.id+'.glb.gz');
  assert.equal(high.quality,'high');assert.equal(standard.url,model.url);
  assert.deepEqual(planetModelChoices(model,'standard'),[standard]);
  const row=manifest.models.find(m=>m.id===model.id);assert.ok(row,model.id);
  const packed=readFileSync(new URL('../public'+high.url,import.meta.url));
  assert.equal(packed.length,row.gzip_bytes);assert.equal(createHash('sha256').update(packed).digest('hex'),row.sha256);
  const glb=gunzipSync(packed),json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString('utf8'));
  assert.equal(json.animations.reduce((n,a)=>n+a.channels.length,0),row.animation_channels);
  assert.ok(row.textures.some(t=>t.width===2048&&t.height===2048));assert.ok(packed.length<25*1024*1024);
  assert.ok(readFileSync(new URL('../public'+standard.url,import.meta.url)).length>0);
 }
});
test('highest asset tier and Earth assets retain the original bytes within the Cloudflare asset limit',()=>{
 const [earth,fourK,high,standard]=planetModelChoices(PLANET_MODELS['planet-continental'],'ultra');
 assert.equal(earth.quality,'ultra');assert.equal(earth.layers.length,1);assert.equal(fourK.quality,'4k');assert.deepEqual([high,standard],planetModelChoices(PLANET_MODELS['planet-continental'],'high'));
 assert.deepEqual(planetModelChoices(PLANET_MODELS['planet-lava'],'ultra'),planetModelChoices(PLANET_MODELS['planet-lava'],'high'));
 for(const [url,bytes,hash,meshes] of [[earth.url,5043372,'79bac3405d29afff92c7c714030f23bdceb24063a7fec38142e5aecd1151963c',1],[earth.layers[0].url,25093500,'745b190cf568954f94fbbab6225c9280e49943cdcc6e32b5a84d1307cad0f24e',3]]){
  const data=readFileSync(new URL('../public'+url,import.meta.url));
  assert.equal(data.length,bytes);assert.ok(bytes<25*1024*1024);assert.equal(createHash('sha256').update(data).digest('hex'),hash);
  assert.equal(data.toString('ascii',0,4),'glTF');const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
  assert.equal(json.meshes.length,meshes);assert.equal(json.animations[0].channels.length,2);assert.ok(json.asset.extras.license.includes('CC-BY-4.0'));
 }
});

test('replacement planet quality tiers reference only the new models; 8K Theia uses its native 4K',()=>{
 for(const [id,prefix,available] of [['planet-continental','earth',[8,4,2,1]],['planet-frozen','theia_prime_g',[4,2,1]]]){
  for(const [quality,max] of [['ultra',8],['4k',4],['high',2],['standard',1]]){
   const choices=planetModelChoices(PLANET_MODELS[id],quality);
   assert.deepEqual(choices.map(c=>c.resolution),available.filter(k=>k<=max));
   assert.ok(choices.every(c=>c.format==='glb'&&c.renderProfile===(prefix==='earth'?'earth':'theia')));
   for(const c of choices.filter(c=>c.resolution!==8))assert.equal(c.url,'/models/terrain/high/'+prefix+'_'+c.resolution+'k.glb');
  }
 }
});
test('six prepared planet GLBs must exist, match their verified hashes and contain no moon meshes',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/models/terrain/high/planet-tiers-manifest.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(manifest).length,6);
 for(const [name,row] of Object.entries(manifest)){
  const data=readFileSync(new URL('../public/models/terrain/high/'+name,import.meta.url));
  assert.equal(data.length,row.bytes);assert.ok(data.length<25*1024*1024);assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256);
  const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
  assert.equal(json.meshes.length,name.startsWith('earth_')?4:1);assert.equal(json.animations[0].channels.length,name.startsWith('earth_')?4:1);
  assert.ok(json.asset.extras.license.includes('CC-BY-4.0'));
 }
});

import {debrisClusters,debrisPieceBudget,debrisModelPlan,DEBRIS_BOARD_LIMIT,DEBRIS_SCENES} from '../shared/terrain-debris.mjs';
test('debris groups axial neighbours, deduplicates overlapping fields, and excludes off-board hexes',()=>{
 const map=MAP_PRESETS.standard,a={type:'debris',hexes:[{q:3,r:4},{q:4,r:3},{q:4,r:4},{q:8,r:8},{q:999,r:999}]},b={type:'debris',hexes:[{q:3,r:4}]};
 assert.deepEqual(debrisClusters(map,[a,b]).map(c=>c.length),[3,1]);
 const pieces=debrisModelPlan(map,[a,b]);
 assert.equal(pieces.length,debrisPieceBudget(3)+debrisPieceBudget(1));
 assert.deepEqual(pieces,debrisModelPlan(map,[b,{...a,hexes:[...a.hexes].reverse()}]));
 assert.ok(pieces.every(p=>p.scene>=0&&p.scene<DEBRIS_SCENES&&Number.isFinite(p.x)&&Number.isFinite(p.z)));
 assert.equal(debrisModelPlan(map,[]).length,0);
});
test('debris density falls with connected footprint and is bounded',()=>{
 assert.equal(debrisPieceBudget(1),8);assert.ok(debrisPieceBudget(4)<4*debrisPieceBudget(1));assert.equal(debrisPieceBudget(10000),48);
 const map=MAP_PRESETS.standard,hexes=[];
 for(let q=0;q<map.columns;q+=2)for(let r=0;r<map.rows;r+=2)if(boardContains(map,{q,r}))hexes.push({q,r});
 assert.ok(debrisModelPlan(map,[{type:'debris',hexes}]).length<=DEBRIS_BOARD_LIMIT);
});

test('superseded terrain bytes are absent while historical manifests retain their receipts',()=>{
 const original=JSON.parse(readFileSync(new URL('../public/models/terrain/manifest.json',import.meta.url),'utf8'));
 const high=JSON.parse(readFileSync(new URL('../public/models/terrain/high/manifest.json',import.meta.url),'utf8'));
 assert.equal(original.retiredAssets.length,3);assert.equal(high.retiredModels.length,2);
 for(const path of ["public/models/terrain/asteroid-field.glb.gz","public/models/terrain/planet-continental.glb.gz","public/models/terrain/planet-frozen.glb.gz","public/models/terrain/high/planet-continental.glb.gz","public/models/terrain/high/planet-frozen.glb.gz"])assert.equal(existsSync(new URL('../'+path,import.meta.url)),false,path);
 for(const row of original.assets)assert.ok(existsSync(new URL('../'+row.path,import.meta.url)),row.path);
});

test('Luna is moon-only and uses the authoritative painted footprint, including legacy compatibility',()=>{
 const map=MAP_PRESETS.standard,moon={...newTerrainZone('moon',[],map),modelId:'planet-moon',hexes:[{q:8,r:8}]};
 const validated=battlefieldSettings('normal-space','standard',[moon]).terrainHazards;
 assert.deepEqual(validated,[moon]);
 const [one]=terrainModelPlan(map,validated).planets;
 assert.equal(one.model.id,'planet-moon');assert.equal(one.radius,9);
 assert.match(terrainPhysicalObjects(validated)[0].label,/Luna/);
 const larger={...moon,hexes:[...moon.hexes,{q:9,r:8},{q:9,r:7},{q:8,r:7},{q:7,r:8},{q:7,r:9},{q:8,r:9}]};
 const [seven]=terrainModelPlan(map,battlefieldSettings('normal-space','standard',[larger]).terrainHazards).planets;
 assert.ok(seven.radius>one.radius);assert.ok(Math.abs(seven.x-one.x)<1e-8&&Math.abs(seven.z-one.z)<1e-8);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[{...newTerrainZone('planet',[],map),modelId:'planet-moon'}]),/model/);
 assert.ok(!Object.hasOwn(PLANET_MODELS,'planet-moon'));
 assert.deepEqual(terrainModelPlan(map,[]).planets,[]);
});
test('all four Luna GLBs exist, match import receipts, retain one lunar mesh and local spin',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/models/terrain/high/luna-manifest.json',import.meta.url),'utf8'));
 const moon=terrainModelPlan(MAP_PRESETS.standard,[{...newTerrainZone('moon',[]),modelId:'planet-moon',hexes:[{q:8,r:8}]}]).planets[0].model;
 assert.deepEqual(Object.keys(manifest),['luna_1k.glb','luna_2k.glb','luna_4k.glb','luna_8k.glb']);
 for(const [quality,rank] of [['standard',1],['high',2],['4k',4],['ultra',8]]){
  const choices=planetModelChoices(moon,quality);
  assert.deepEqual(choices.map(c=>c.resolution),[8,4,2,1].filter(k=>k<=rank));
  const choice=choices[0],receipt=manifest['luna_'+rank+'k.glb'],data=readFileSync(new URL('../public'+choice.url,import.meta.url));
  assert.equal(data.length,receipt.bytes);assert.ok(data.length<25*1024*1024);assert.equal(createHash('sha256').update(data).digest('hex'),receipt.sha256);
  assert.equal(data.toString('ascii',0,4),'glTF');assert.equal(data.readUInt32LE(8),data.length);
  const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
  assert.equal(json.meshes.length,1);assert.equal(json.nodes.length,1);assert.equal(json.materials[0].name,'moon_1');assert.equal(json.images.length,1);
  assert.equal(json.nodes[0].translation,undefined);
  assert.deepEqual(json.animations[0].channels.map(c=>c.target),[{node:0,path:'rotation'}]);
  assert.equal(json.accessors[json.meshes[0].primitives[0].attributes.POSITION].count,2143);
  assert.deepEqual(receipt.texture,[rank*1024,rank*512]);
 }
});
