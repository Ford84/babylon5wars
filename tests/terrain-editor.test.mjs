import test from 'node:test';import assert from 'node:assert/strict';
import {MAP_PRESETS,boardHexes,boardContains,boardHexAt} from '../shared/battle-setup.mjs';
import {battlefieldType,battlefieldSettings,isGlobalStorm,paintTerrainHexes,hexKey,planetaryEdgeHexes,newTerrainZone,placeMoonInstance} from '../shared/terrain-editor.mjs';
test('all map types use existing storage and round trip',()=>{for(const type of ['normal-space','hyperspace','nebula','electromagnetic-storm','black-hole','black-hole-close']){const x=battlefieldSettings(type,'standard');assert.equal(battlefieldType({map_environment:x.mapEnvironment,terrain_type:x.terrainType,terrain_hazards:x.terrainHazards}),type);}});
test('global storms cover each legal cell exactly once including largest rectangular board',()=>{for(const [preset,map] of Object.entries(MAP_PRESETS)){const x=battlefieldSettings('electromagnetic-storm',preset),cells=x.terrainHazards.flatMap(h=>h.hexes);assert.equal(cells.length,map.columns*map.rows);assert.equal(new Set(cells.map(hexKey)).size,cells.length);assert.ok(x.terrainHazards.every(h=>isGlobalStorm(h)&&h.hexes.length<=10000));assert.ok(cells.every(p=>boardContains(map,p)));}});
test('changing battlefield types preserves local hazards and rejects double storms',()=>{const h={id:'rocks',type:'asteroid',hexes:[{q:3,r:4}]};assert.deepEqual(battlefieldSettings('nebula','standard',[h]).terrainHazards,[h]);assert.throws(()=>battlefieldSettings('electromagnetic-storm','standard',[{...h,type:'electromagnetic-storm'}]),/local storm/);assert.throws(()=>battlefieldSettings('normal-space','standard',[{...h,id:'battlefield-storm:1'}]),/reserved/);});
test('brush is clipped to the actual board and erasing removes only matching cells',()=>{for(const map of Object.values(MAP_PRESETS)){const p=boardHexAt(map,0,0),cells=paintTerrainHexes(map,[],p,2);assert.ok(cells.every(x=>boardContains(map,x)));assert.equal(new Set(cells.map(hexKey)).size,cells.length);assert.equal(paintTerrainHexes(map,cells,p,0,true).length,cells.length-1);assert.deepEqual(paintTerrainHexes(map,cells,p,2,true),[]);}});
test('planet edges have the correct lengths, orientation and valid curved footprints',()=>{for(const map of Object.values(MAP_PRESETS))for(const edge of ['top','bottom','left','right']){const flat=planetaryEdgeHexes(map,edge),curve=planetaryEdgeHexes(map,edge,2);assert.equal(flat.length,['top','bottom'].includes(edge)?map.rows:map.columns);assert.ok(curve.length>flat.length);assert.ok(curve.every(p=>boardContains(map,p)));assert.equal(new Set(curve.map(hexKey)).size,curve.length);assert.ok(flat.every(p=>curve.some(x=>hexKey(x)===hexKey(p))));if(edge==='top')assert.ok(flat.every(p=>p.q===map.columns-1));if(edge==='bottom')assert.ok(flat.every(p=>p.q===0));}});
test('new zone defaults preserve validated types and reject invalid coordinates',()=>{const z=newTerrainZone('gravity',[]);assert.equal(z.strength,1);assert.equal(z.edge,0);assert.throws(()=>battlefieldSettings('normal-space','standard',[{...z,hexes:[{q:999,r:0}]}]),/inside/);});

test('linked atmosphere and gravity validate an existing physical parent and cannot attach unrelated hazards',()=>{
 const p=newTerrainZone('planet',[],MAP_PRESETS.standard),g={id:'linked',type:'gravity',bodyId:p.id,strength:1,hexes:[{q:3,r:4}]};
 assert.equal(battlefieldSettings('normal-space','standard',[p,g]).terrainHazards[1].bodyId,p.id);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[g]),/existing planet or moon/);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[p,{...g,type:'asteroid'}]),/linkage/);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[p,{...g,strength:0}]),/gravity source/);
});

test('local nebula and storm are paintable scenario zones without changing the battlefield environment',()=>{
 const map=MAP_PRESETS.standard,cell=boardHexAt(map,5,5),n=newTerrainZone('nebula',[],map),s=newTerrainZone('electromagnetic-storm',[n],map);
 n.hexes=paintTerrainHexes(map,n.hexes,cell,1);s.hexes=paintTerrainHexes(map,s.hexes,cell,0);s.turns=[2,4];
 const result=battlefieldSettings('normal-space','standard',[n,s]);
 assert.equal(result.mapEnvironment,'normal-space');assert.equal(result.terrainType,'clear-space');assert.deepEqual(result.terrainHazards,[n,s]);
 assert.equal(battlefieldSettings('nebula','standard',[n]).terrainType,'nebula');
});

import {blackHoleField,blackHoleSource,BLACK_HOLE_FIELD_ID} from '../shared/black-hole-battlefield.mjs';
import {validateMapHazards} from '../shared/terrain-editor.mjs';
test('black hole map creates exactly one complete specific gravity field for every board preset',()=>{
 for(const [preset,map] of Object.entries(MAP_PRESETS)){
  const settings=battlefieldSettings('black-hole',preset,[],{blackHoleStrength:4}),h=blackHoleField(settings.terrainHazards);
  assert.equal(settings.mapEnvironment,'normal-space');assert.equal(settings.terrainType,'clear-space');assert.equal(settings.terrainHazards.length,1);
  assert.equal(h.id,BLACK_HOLE_FIELD_ID);assert.equal(h.type,'gravity');assert.equal(h.physicalSource,true);assert.equal(h.strength,4);assert.deepEqual(h.source,blackHoleSource(map));
  assert.deepEqual(h.hexes,[...boardHexes(map)]);assert.equal(h.hexes.length,map.columns*map.rows);
  assert.deepEqual(validateMapHazards(preset,settings.terrainHazards),settings.terrainHazards);
 }
});
test('black hole generation validates strength, reserved ids and complete coverage',()=>{
 const [h]=battlefieldSettings('black-hole','standard').terrainHazards;assert.equal(h.strength,1);
 assert.throws(()=>battlefieldSettings('black-hole','standard',[],{blackHoleStrength:0}),/strength/);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[h]),/reserved/);
 assert.throws(()=>validateMapHazards('standard',[{...h,hexes:h.hexes.slice(1)}]),/complete gravity field/);
 assert.throws(()=>validateMapHazards('standard',[{...h,physicalSource:false}]),/physical source/);
 assert.throws(()=>battlefieldSettings('black-hole','standard',[{id:'g',type:'gravity',edge:1,strength:1,hexes:[{q:3,r:4}]}]),/additional gravity/);
 assert.throws(()=>battlefieldSettings('black-hole','standard',[{id:'a',type:'asteroid',hexes:[h.source]}]),/occupying/);
 const other={id:'dust',type:'dust',hexes:[{q:3,r:4}]};assert.deepEqual(battlefieldSettings('black-hole','standard',[other]).terrainHazards[0],other);
 assert.deepEqual(battlefieldSettings('normal-space','standard',[other]).terrainHazards,[other]);
});

import {TERRAIN_LABELS,terrainFeatureRules} from '../shared/terrain-editor.mjs';
import {readFileSync} from 'node:fs';
test('every selectable terrain feature has an implemented gameplay rules summary',()=>{
 for(const type of [...Object.keys(TERRAIN_LABELS),'individual-asteroid']){
  const zone=newTerrainZone(type,[]);
  const rules=terrainFeatureRules(zone);
  assert.ok(rules.length>=2,type);assert.ok(rules.every(x=>typeof x==='string'&&x.length>20),type);
  assert.doesNotMatch(rules.join(' '),/No gameplay rules summary/);
 }
 assert.deepEqual(terrainFeatureRules(null),[]);
});
test('rules distinguish visual-only zones, gas giants, black holes and individual asteroid placement',()=>{
 const n=newTerrainZone('nebula',[]),p=newTerrainZone('planet',[]),g=newTerrainZone('gravity',[]);
 assert.match(terrainFeatureRules(n).join(' '),/visual only/);
 assert.match(terrainFeatureRules(n,'nebula').join(' '),/already applies/);
 assert.match(terrainFeatureRules(p).join(' '),/surface hexes block line of sight/);
 assert.match(terrainFeatureRules({...p,modelId:'planet-gas-giant'}).join(' '),/no solid surface/);
 assert.match(terrainFeatureRules(newTerrainZone('black-hole',[])).join(' '),/no crew survival roll/);
 assert.match(terrainFeatureRules(newTerrainZone('individual-asteroid',[])).join(' '),/rotation is visual only/);
 assert.doesNotMatch(terrainFeatureRules(g).join(' '),/physical source hex destroys/);
 assert.match(terrainFeatureRules({...g,source:{q:3,r:4},physicalSource:true}).join(' '),/physical source hex destroys/);
});
test('selected terrain rules precede the placement controls inside the feature fieldset',()=>{
 const source=readFileSync(new URL('../src/TerrainHazardSetup.jsx',import.meta.url),'utf8');
 const box=source.indexOf('{zone&&<fieldset><legend>'),rules=source.indexOf('className="terrain-feature-rules"',box);
 assert.ok(box>=0&&rules>box);
 assert.ok(rules<source.indexOf('Planetary Appearance',box));
 assert.ok(rules<source.indexOf('Placement Tool',box));
 assert.match(source.slice(rules,source.indexOf('Planetary Appearance',box)),/terrainFeatureRules\(zone,type\)/);
});

import {PLANET_MODELS,PLANETOID_MODELS,planetModelChoices,CONTINENTAL_DISTANCES,placeContinentalPlanet,continentalPlacement,isPlanetAtmosphere,terrainModelPlan,sameFootprint} from '../shared/terrain-models.mjs';
test('moon / planetoid appearance choices exclude Earth while planetary and saved Earth placements stay valid',()=>{
 assert.ok(PLANET_MODELS['planet-continental']);
 assert.equal(newTerrainZone('planet',[]).modelId,'planet-continental');
 assert.equal(newTerrainZone('moon',[]).modelId,'planet-barren');
 assert.ok(!Object.hasOwn(PLANETOID_MODELS,'planet-continental'));
 assert.deepEqual(Object.keys(PLANETOID_MODELS),[...Object.keys(PLANET_MODELS).filter(id=>id!=='planet-continental'),'planet-moon']);
 for(const quality of ['standard','high','4k','ultra']){
  assert.ok(planetModelChoices(PLANET_MODELS['planet-continental'],quality).some(asset=>asset.renderProfile==='earth'));
  for(const model of Object.values(PLANETOID_MODELS))assert.ok(planetModelChoices(model,quality).every(asset=>asset.renderProfile!=='earth'));
 }
 const legacy={...newTerrainZone('moon',[]),modelId:'planet-continental',hexes:[{q:3,r:4}]};
 assert.deepEqual(battlefieldSettings('normal-space','standard',[legacy]).terrainHazards,[legacy]);
 assert.equal(terrainModelPlan(MAP_PRESETS.standard,[legacy]).planets[0].model.id,'planet-continental');
 const source=readFileSync(new URL('../src/TerrainHazardSetup.jsx',import.meta.url),'utf8');
 assert.match(source,/zone\?\.type==='moon'\?PLANETOID_MODELS:zone\?\.type==='planet'&&isBlackHole\(zone\)\?EDGE_BODY_MODELS:PLANET_MODELS/);
 assert.match(source,/Object\.values\(appearanceModels\)\.map/);
 assert.match(source,/Legacy Appearance \(Choose A Replacement\)/);
});
import {solidTerrainAt,terrainBlockingHexes} from '../shared/terrain-physical.mjs';
test('three continental distances generate matching surface and atmospheric footprints on every board and edge',()=>{
 for(const [preset,map] of Object.entries(MAP_PRESETS))for(const edge of ['top','bottom','left','right']){
  const base={...newTerrainZone('planet',[],map),boardEdge:edge},counts=[],geometries=[];
  for(const planetDistance of Object.keys(CONTINENTAL_DISTANCES)){
   const p=placeContinentalPlanet(map,base,{planetDistance}),hazards=battlefieldSettings('normal-space',preset,[p]).terrainHazards,air=hazards.find(isPlanetAtmosphere),geometry=continentalPlacement(map,p),plan=terrainModelPlan(map,hazards).planets.find(o=>o.id===p.id);
   assert.ok(air?.hexes.length,preset+' '+edge+' '+planetDistance);assert.equal(air.bodyId,p.id);assert.equal(air.thickness,1);
   assert.deepEqual(validateMapHazards(preset,hazards),hazards);
   assert.equal(plan.radius,geometry.radius);assert.equal(plan.atmosphereRadius,geometry.atmosphereRadius);
   assert.equal(geometry.atmosphere.length,air.hexes.length);
   assert.equal(terrainBlockingHexes({terrainHazards:hazards}).length,p.hexes.length);
   assert.ok(air.hexes.every(c=>!solidTerrainAt({terrainHazards:hazards},c)));
   if(planetDistance==='close'){assert.ok(p.hexes.length>0);assert.equal(solidTerrainAt({terrainHazards:hazards},p.hexes[0]).id,p.id);}
   else assert.equal(p.hexes.length,0);
   counts.push(air.hexes.length);geometries.push([plan.radius,plan.atmosphereRadius]);
  }
  assert.ok(counts[0]<counts[1]&&counts[1]<counts[2],preset+' '+edge+' '+counts);
  assert.deepEqual(geometries[0],geometries[1]);assert.deepEqual(geometries[1],geometries[2]);
 }
});
test('generated atmosphere cannot be forged, is recomputed on resize or distance change and is absent when the planet is removed',()=>{
 const p=placeContinentalPlanet(MAP_PRESETS.standard,newTerrainZone('planet',[]),{planetDistance:'distant'});
 const saved=battlefieldSettings('normal-space','standard',[p]).terrainHazards,air=saved.find(isPlanetAtmosphere);
 assert.throws(()=>validateMapHazards('standard',[p]),/Atmosphere must match/);
 assert.throws(()=>validateMapHazards('standard',[p,{...air,thickness:2}]),/Atmosphere must match/);
 assert.throws(()=>battlefieldSettings('normal-space','standard',saved),/reserved/);
 const updated=battlefieldSettings('normal-space','outer-rect',[{...p,planetDistance:'close',boardEdge:'top'}]).terrainHazards;
 assert.ok(updated[0].hexes.length);assert.ok(updated.find(isPlanetAtmosphere).hexes.every(x=>boardContains(MAP_PRESETS['outer-rect'],x)));
 assert.deepEqual(battlefieldSettings('normal-space','standard',[]).terrainHazards,[]);
 const legacy=newTerrainZone('planet',[]),oldAir={id:'old-air',type:'atmosphere',bodyId:legacy.id,thickness:2,hexes:[{q:2,r:8}]};
 assert.deepEqual(battlefieldSettings('normal-space','standard',[legacy,oldAir]).terrainHazards,[legacy,oldAir]);
 const converted=battlefieldSettings('normal-space','standard',[{...legacy,planetDistance:'distant'},oldAir]).terrainHazards;
 assert.equal(converted.filter(h=>h.type==='atmosphere').length,1);assert.ok(converted.some(isPlanetAtmosphere));
});

test('close black hole field covers each board once and is never a lethal in-board source',()=>{
 for(const [preset,map] of Object.entries(MAP_PRESETS)){
  const settings=battlefieldSettings('black-hole-close',preset,[],{blackHoleStrength:4}),h=blackHoleField(settings.terrainHazards);
  assert.equal(h.id,'battlefield-black-hole:close-gravity');assert.equal(h.strength,4);assert.equal(h.hexes.length,map.rows*map.columns);assert.equal(h.source,undefined);assert.equal(h.physicalSource,undefined);
  assert.equal(battlefieldType({terrain_hazards:[h]}),'black-hole-close');
  assert.throws(()=>battlefieldSettings('black-hole-close',preset,[],{blackHoleStrength:0}),/strength/);
 }
});

test('all three selectable hyperspace features have specific gameplay rules summaries',()=>{
 const examples=[
  ['hyperspace-whirlpool',/50 hexes/,/1D20/,/subtracts 4/],
  ['hyperspace-waveform',/waveform speed/,/armour applies/,/next smaller size/],
  ['hyperspace-rapids',/10%/,/At turn end/,/default 2/]
 ];
 for(const [type,...patterns] of examples){
  const rules=terrainFeatureRules({type},'hyperspace');
  assert.ok(rules.length>=3,type);
  assert.doesNotMatch(rules.join(' '),/No gameplay rules summary/);
  for(const pattern of patterns)assert.match(rules.join(' '),pattern);
 }
});
test('selected hyperspace terrain uses the existing rules box before placement controls',()=>{
 const source=readFileSync(new URL('../src/HyperspaceHazardSetup.jsx',import.meta.url),'utf8');
 const box=source.indexOf('{zone&&<fieldset><legend>'),rules=source.indexOf('className="terrain-feature-rules"',box);
 assert.ok(box>=0&&rules>box);
 assert.ok(rules<source.indexOf('Click a hex to set the singularity centre',box));
 assert.match(source.slice(rules,source.indexOf('Click a hex to set the singularity centre',box)),/terrainFeatureRules\(zone,'hyperspace'\)/);
});

test('five Luna placements have unique IDs, footprints and independent linked hazards through save and edit',()=>{
 const map=MAP_PRESETS.standard,first={...newTerrainZone('moon',[],map),modelId:'planet-moon'};
 const centres=[{q:3,r:3},{q:10,r:4},{q:4,r:14},{q:13,r:17},{q:10,r:27}];
 let state={zones:[first],selectedId:first.id};
 for(const [radius,centre] of centres.entries())state=placeMoonInstance(map,state.zones,state.selectedId,centre,radius);
 const moons=state.zones;
 assert.equal(moons.length,5);assert.equal(new Set(moons.map(h=>h.id)).size,5);
 assert.deepEqual(moons.map(h=>h.hexes.length),[1,7,19,37,61]);
 assert.ok(moons.every(h=>h.modelId==='planet-moon'));
 const gravity={id:'moon-gravity',type:'gravity',bodyId:moons[0].id,strength:1,hexes:[centres[0]]};
 const saved=battlefieldSettings('normal-space','standard',[...moons,gravity]).terrainHazards;
 const reopened=JSON.parse(JSON.stringify(saved));
 assert.deepEqual(reopened,[...moons,gravity]);
 const plan=terrainModelPlan(map,reopened).planets;
 assert.equal(plan.length,5);
 for(const [i,body] of plan.entries()){
  assert.equal(body.id,moons[i].id);
  assert.ok(Math.abs(body.radius-(9+12*Math.sqrt(3)*i))<1e-8);
 }
 const edited=reopened.map(h=>h.id===moons[2].id?{...h,hexes:paintTerrainHexes(map,[],centres[2],1)}:h);
 assert.deepEqual(edited.filter(h=>h.id!==moons[2].id),reopened.filter(h=>h.id!==moons[2].id));
 const afterRemove=edited.filter(h=>h.id!==moons[1].id&&h.bodyId!==moons[1].id);
 assert.equal(terrainModelPlan(map,battlefieldSettings('normal-space','standard',afterRemove).terrainHazards).planets.length,4);
 // Even adjacent or overlapping placements remain independent in placement mode.
 const overlap=placeMoonInstance(map,reopened,moons[0].id,centres[0],0);
 assert.equal(overlap.zones.filter(h=>h.type==='moon').length,6);
 assert.deepEqual(overlap.zones.slice(0,reopened.length),reopened);
 assert.notEqual(overlap.selectedId,moons[0].id);
});

test('all selectable planetoid appearances support repeated and mixed placement without changing earlier bodies',()=>{
 const map=MAP_PRESETS.standard,centres=[{q:3,r:3},{q:10,r:4},{q:4,r:14},{q:13,r:17},{q:10,r:27}];
 for(const modelId of Object.keys(PLANETOID_MODELS)){
  const draft={...newTerrainZone('moon',[],map),modelId};
  let state={zones:[draft],selectedId:draft.id};
  for(const [radius,centre] of centres.entries())state=placeMoonInstance(map,state.zones,state.selectedId,centre,radius);
  const saved=battlefieldSettings('normal-space','standard',JSON.parse(JSON.stringify(state.zones))).terrainHazards;
  assert.equal(new Set(saved.map(h=>h.id)).size,5,modelId);
  assert.deepEqual(saved.map(h=>h.hexes.length),[1,7,19,37,61]);
  assert.ok(saved.every(h=>h.modelId===modelId));
  const plan=terrainModelPlan(map,saved).planets;
  assert.equal(plan.length,5);
  for(const [i,body] of plan.entries()){
   assert.ok(Math.abs(body.radius-(9+12*Math.sqrt(3)*i))<1e-8,modelId);
   assert.equal(solidTerrainAt({terrainHazards:saved},centres[i])?.id,modelId==='planet-gas-giant'?undefined:saved[i].id,modelId);
  }
 }
 const draft=newTerrainZone('moon',[],map);
 let state={zones:[draft],selectedId:draft.id};
 const models=Object.keys(PLANETOID_MODELS);
 for(const [i,modelId] of models.entries()){
  const previous=structuredClone(state.zones.filter(h=>h.hexes.length));
  state=placeMoonInstance(map,state.zones,state.selectedId,{q:2+i*2,r:6},0,modelId);
  assert.deepEqual(state.zones.slice(0,previous.length),previous);
 }
 assert.deepEqual(state.zones.map(h=>h.modelId),models);
 const legacy={...draft,modelId:'planet-continental',hexes:[centres[0]]};
 assert.throws(()=>placeMoonInstance(map,[legacy],legacy.id,centres[1]),/selectable/);
 const replacement=placeMoonInstance(map,[legacy],legacy.id,centres[1],0,'planet-moon');
 assert.deepEqual(replacement.zones[0],legacy);assert.equal(replacement.zones[1].modelId,'planet-moon');
});
