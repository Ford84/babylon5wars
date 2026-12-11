import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANET_KILLER_ID,PLANET_KILLER_SOURCE,PLANET_CRACKER_ID} from '../shared/planet-cracker-beam.mjs';
import {initialisePlanetCrackerScenario,planetCrackerOptions,planetCrackerAvailable,planetCrackerDeclaration,preparePlanetCrackerTier,settlePlanetCrackerTier,planetCrackerPublicObjects,validatePlanetCrackerScenario} from '../shared/planet-cracker-battle.mjs';
// Deliberately not registered: exact source identity with minimal track fixture;
// no invented hull statistics or production registration bypass.
const hull={id:PLANET_KILLER_ID,source:{sha256:PLANET_KILLER_SOURCE},faction:'Vorlon Empire',class:'enormous',weaponMounts:[{id:'beam',weaponId:PLANET_CRACKER_ID}],scs:{systems:[{id:'beam',kind:'weapon',section:'forward',boxes:10},{id:'command',kind:'command',section:'primary',boxes:5}]}};
const deps={profile:id=>id===hull.id?hull:{id},live:x=>!x.withdrawn&&!x.private_state.trial.condition.damage.shipDestroyed,fighterBoxes:()=>15,shuttleBoxes:()=>10};
const ship=(id,q,r,owner_id='p1',killer=false,facing=1)=>({id,q,r,owner_id,facing,private_state:{trial:{libraryId:killer?hull.id:'ordinary',condition:{damage:{tracks:{beam:{marked:0},command:{marked:0}},destroyedSections:[],shipDestroyed:false}}}}});
const pk=()=>ship('pk',5,10,'p1',true);
const state=()=>({turn:1,status:'active',phase:'fire_commit',mapPreset:'standard',mapEnvironment:'normal-space',operations:true,locks:{},unitPhaseLocks:{},declarations:[],journal:[],ships:[pk(),ship('enemy',7,10,'p2'),ship('ally',8,10),ship('outside',10,10,'p2')],fighterFlights:[{id:'flight',q:6,r:10,status:'deployed',fighters:[{damage:0}]},{id:'aboard',carrierId:'enemy',status:'aboard',fighters:[{damage:1}]}],shuttles:[{id:'shuttle',q:9,r:10,status:'deployed',damage:0},{id:'captured',status:'captured',capturedBy:'ally'}],recoveryObjects:[{id:'pod',q:7,r:10,status:'adrift'},{id:'recovered',recoveredBy:'enemy',status:'recovered'}],scenario:{terrainType:'clear-space',terrainHazards:[{id:'planet-gravity',type:'gravity'},{id:'star-gravity',type:'gravity'},{id:'dust',type:'dust'}],planetCracker:{readyTurn:1,objects:[{id:'planet',kind:'planet',label:'Planet',hexes:[{q:8,r:10},{q:8,r:11}],hazardIds:['planet-gravity']},{id:'star',kind:'star',label:'Star',hexes:[{q:9,r:10}],hazardIds:['star-gravity']},{id:'moon',kind:'moon',label:'Moon',hexes:[{q:10,r:10}]}]}}});
const setup=()=>{const s=state();initialisePlanetCrackerScenario(s,deps);return s;};
const fire={type:'fire',fire:{shots:[],planetCracker:true}};
const declare=(s,x=s.ships[0])=>{s.declarations.push({playerId:x.owner_id,fire:planetCrackerDeclaration(s,x.owner_id,x,fire,deps)});};
test('scenario setup validates exact hull, explicit admission, map, unique objects and hazard ownership',()=>{
 const s=setup();assert.deepEqual(s.planetCrackerFired,{});
 assert.equal(planetCrackerPublicObjects(s).length,3);
 const absent=state();delete absent.scenario.planetCracker;assert.throws(()=>initialisePlanetCrackerScenario(absent,deps),/explicit scenario/);
 const noHull=state();noHull.ships.shift();assert.throws(()=>initialisePlanetCrackerScenario(noHull,deps),/reviewed Planet-Killer/);
 const nebula=state();nebula.scenario.terrainType='nebula';assert.throws(()=>initialisePlanetCrackerScenario(nebula,deps),/normal-space/);
 const ctx={mapPreset:s.mapPreset,terrainHazards:s.scenario.terrainHazards,shipIds:['pk']};
 assert.throws(()=>validatePlanetCrackerScenario({readyTurn:0},ctx),/Invalid Planet-Cracker scenario/);
 assert.throws(()=>validatePlanetCrackerScenario({objects:[{id:'pk',kind:'planet',label:'P',hexes:[{q:5,r:5}]}]},ctx),/duplicate/);
 assert.throws(()=>validatePlanetCrackerScenario({objects:[{id:'p',kind:'planet',label:'P',hexes:[{q:9999,r:9999}]}]},ctx),/hexes/);
 const shared=structuredClone(s.scenario.planetCracker);shared.objects[1].hazardIds=['planet-gravity'];assert.throws(()=>validatePlanetCrackerScenario(shared,ctx),/hazard linkage/);
});
test('only owner may commit, no client target or coordinates, no ordinary shot, no reveal or expenditure on declaration',()=>{
 const s=setup(),x=s.ships[0];
 assert.equal(planetCrackerAvailable(s,x,deps),true);assert.equal(planetCrackerOptions(s,'p1',deps).length,1);assert.deepEqual(planetCrackerOptions(s,'p2',deps),[]);
 assert.throws(()=>planetCrackerDeclaration(s,'p2',x,fire,deps),/unavailable/);
 assert.throws(()=>planetCrackerDeclaration(s,'p1',x,{...fire,fire:{...fire.fire,targetId:'enemy'}},deps),/only a fire or hold/);
 assert.throws(()=>planetCrackerDeclaration(s,'p1',s.ships[2],fire,deps),/reviewed scenario hull/);
 assert.throws(()=>planetCrackerDeclaration(s,'p1',x,{...fire,fire:{shots:[{}],planetCracker:true}},deps));
 assert.deepEqual(planetCrackerDeclaration(s,'p1',x,{type:'fire',fire:{shots:[]}},deps),{shots:[]});
 declare(s);assert.equal(s.journal.length,0);assert.equal(s.ships[1].private_state.trial.condition.damage.shipDestroyed,false);assert.deepEqual(s.planetCrackerFired,{});
 s.unitPhaseLocks.pk=true;assert.throws(()=>planetCrackerDeclaration(s,'p1',x,fire,deps),/unavailable/);
});
test('ship-tier snapshot and persistence: friendly and hostile ships, embarked craft, recovered objects, linked hazards removed once; stellar bodies survive',()=>{
 let s=setup();declare(s);s.phase='fire_resolution';preparePlanetCrackerTier(s,deps);
 assert.equal(s.planetCrackerTier.events[0].type,'planet_cracker_fired');assert.equal(s.ships[1].planetCrackerRemoved,undefined);
 // Serialize mid-tier like the Worker; simultaneous return fire destroys C&C
 // after the shot snapshot, so it cannot cancel a committed firing.
 s=JSON.parse(JSON.stringify(s));s.ships[0].private_state.trial.condition.damage.tracks.command.marked=5;settlePlanetCrackerTier(s,deps);
 assert.deepEqual(s.ships.filter(x=>x.planetCrackerRemoved).map(x=>x.id),['enemy','ally']);
 assert.ok(s.ships.slice(1,3).every(x=>x.escapeResolved&&x.private_state.trial.condition.damage.shipDestroyed));
 assert.ok(s.fighterFlights.every(x=>x.planetCrackerRemoved&&x.status==='destroyed'&&x.fighters.every(y=>y.destroyed&&y.damage===15)));
 assert.ok(s.shuttles.every(x=>x.planetCrackerRemoved&&x.status==='destroyed'&&x.damage===10));
 assert.ok(s.recoveryObjects.every(x=>x.status==='lost'));
 assert.deepEqual(planetCrackerPublicObjects(s).map(x=>x.id),['star','moon']);
 assert.deepEqual(s.scenario.terrainHazards.map(x=>x.id),['star-gravity','dust']);
 assert.equal(s.planetCrackerFired.pk,1);assert.equal(s.journal.filter(x=>x.type==='planet_cracker_fired').length,1);assert.equal(s.journal.filter(x=>x.type==='planet_cracker_terrain_removed').length,1);
 const count=s.journal.length;settlePlanetCrackerTier(s,deps);assert.equal(s.journal.length,count);
 s.turn=1001;s.phase='fire_commit';s.ships[0].private_state.trial.condition.damage.tracks.command.marked=0;s.unitPhaseLocks={};
 assert.equal(planetCrackerOptions(s,'p1',deps)[0].reason,'already-fired');assert.throws(()=>declare(s),/already-fired/);
});
test('earlier ballistic loss cancels without spending; readiness can recover on later turn',()=>{
 const s=setup();declare(s);s.ships[0].private_state.trial.condition.damage.tracks.command.marked=5;s.phase='fire_resolution';
 preparePlanetCrackerTier(s,deps);settlePlanetCrackerTier(s,deps);assert.equal(s.journal[0].type,'planet_cracker_cancelled');assert.deepEqual(s.planetCrackerFired,{});assert.equal(s.ships[1].planetCrackerRemoved,undefined);
 s.turn=2;s.phase='fire_commit';s.ships[0].private_state.trial.condition.damage.tracks.command.marked=0;assert.equal(planetCrackerAvailable(s,s.ships[0],deps),true);
});
test('opposing beams use one shared snapshot and may destroy each other',()=>{
 const s=state();s.ships=[pk(),ship('second',9,10,'p2',true,4)];initialisePlanetCrackerScenario(s,deps);declare(s,s.ships[0]);declare(s,s.ships[1]);s.phase='fire_resolution';
 preparePlanetCrackerTier(s,deps);settlePlanetCrackerTier(s,deps);assert.ok(s.ships.every(x=>x.planetCrackerRemoved));assert.deepEqual(s.planetCrackerFired,{pk:1,second:1});assert.equal(s.journal.filter(x=>x.type==='planet_cracker_fired').length,2);
});

test('unlinked asteroid field loses only hit cells, empty hazards disappear, linked stellar fields remain',()=>{
 const s=state();s.scenario.terrainHazards.push({id:'asteroids',type:'asteroid',hexes:[{q:6,r:10},{q:7,r:11},{q:11,r:10}]},{id:'single',type:'asteroid',hexes:[{q:8,r:10}]},{id:'stellar-obstacles',type:'asteroid',hexes:[{q:9,r:10}]});
 s.scenario.planetCracker.objects[1].hazardIds.push('stellar-obstacles');
 initialisePlanetCrackerScenario(s,deps);declare(s);s.phase='fire_resolution';preparePlanetCrackerTier(s,deps);settlePlanetCrackerTier(s,deps);
 assert.deepEqual(s.scenario.terrainHazards.find(h=>h.id==='asteroids').hexes,[{q:7,r:11},{q:11,r:10}]);
 assert.ok(!s.scenario.terrainHazards.some(h=>h.id==='single'));
 assert.ok(s.scenario.terrainHazards.some(h=>h.id==='stellar-obstacles'));
 const e=s.journal.find(e=>e.type==='planet_cracker_terrain_removed');assert.deepEqual(e.removedHazardIds,['planet-gravity','single']);assert.deepEqual(e.removedTerrainHexes,[{hazardId:'asteroids',hexes:[{q:6,r:10}]},{hazardId:'single',hexes:[{q:8,r:10}]}]);
});

import {terrainModelPlan,terrainDisplayObjects} from '../shared/terrain-models.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
test('destroying a model-backed moon removes its attached atmosphere and gravity, not independent terrain',()=>{
 const s=state(),body={id:'rendered-moon',type:'moon',modelId:'planet-barren',hexes:[{q:8,r:10}]},air={id:'linked-air',type:'atmosphere',bodyId:body.id,thickness:1,hexes:[{q:8,r:11}]},gravity={id:'linked-pull',type:'gravity',bodyId:body.id,strength:1,hexes:[{q:8,r:11}]};
 s.scenario.terrainHazards.push(body,air,gravity);initialisePlanetCrackerScenario(s,deps);
 assert.deepEqual(s.scenario.planetCracker.objects.find(o=>o.id==='terrain-object:'+body.id).hazardIds,[body.id,air.id,gravity.id]);
 assert.equal(terrainModelPlan(MAP_PRESETS.standard,s.scenario.terrainHazards).planets.length,1);
 declare(s);s.phase='fire_resolution';preparePlanetCrackerTier(s,deps);settlePlanetCrackerTier(s,deps);
 assert.ok(!s.scenario.terrainHazards.some(h=>[body.id,air.id,gravity.id].includes(h.id)));
 assert.ok(s.scenario.terrainHazards.some(h=>h.id==='dust'));assert.equal(terrainModelPlan(MAP_PRESETS.standard,s.scenario.terrainHazards).planets.length,0);
 assert.ok(terrainDisplayObjects(s.scenario.terrainHazards).some(o=>o.terrainKind==='debris'));
 assert.ok(s.terrainDebrisSources.some(x=>x.id==='terrain-object:'+body.id));
});
