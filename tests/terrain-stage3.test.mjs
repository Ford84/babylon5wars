import {registerTirrithStation} from '../shared/tirrith-system.mjs';
import freedomHull from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {solidTerrainAt,terrainBlockingHexes,resolveSurfaceEntry,crashSurvival,resolveDebrisImpact,debrisExpansionCells,startPlanetaryDebris,expandPlanetaryDebris,detectPlanetEdge} from '../shared/terrain-physical.mjs';
import {planetaryEdgeHexes} from '../shared/terrain-editor.mjs';
import {lineOfSight} from '../shared/weapon-targeting.mjs';
test('solid surfaces and asteroids obstruct LOS, but gas giants and atmosphere do not',()=>{const scenario={terrainHazards:[{type:'asteroid',hexes:[{q:4,r:4}]},{type:'planet',modelId:'planet-gas-giant',hexes:[{q:5,r:4}]},{type:'atmosphere',hexes:[{q:6,r:4}]}],planetCracker:{objects:[{kind:'moon',hexes:[{q:7,r:4}]}]}};assert.deepEqual(terrainBlockingHexes(scenario),[{q:4,r:4},{q:7,r:4}]);assert.equal(lineOfSight({shooter:{q:3,r:4},target:{q:8,r:4},blockingHexes:terrainBlockingHexes(scenario)}).clear,false);assert.equal(solidTerrainAt(scenario,{q:5,r:4}),null);assert.equal(solidTerrainAt(scenario,{q:7,r:4}).kind,'moon');});
test('landing requires available thrust and atmospheric capability; gravity collisions crash',()=>{assert.equal(resolveSurfaceEntry({smallCraft:true,speed:5,unspentThrust:5}).landed,true);assert.equal(resolveSurfaceEntry({smallCraft:true,speed:5,unspentThrust:4}).crashed,true);assert.equal(resolveSurfaceEntry({smallCraft:true,speed:1,unspentThrust:6,atmosphere:true}).crashed,true);assert.equal(resolveSurfaceEntry({smallCraft:true,speed:1,unspentThrust:6,forced:true}).crashed,true);assert.equal(resolveSurfaceEntry({speed:0}).crashed,true);assert.equal(crashSurvival(8,80),45);assert.equal(crashSurvival(30,100),0);});
test('debris checks reproduce rulebook impact examples and small craft divisor',()=>{assert.equal(resolveDebrisImpact({strength:2,defence:14,speed:8,roll:4,damageRoll:5}).chance,9);assert.equal(resolveDebrisImpact({strength:2,defence:15,speed:8,roll:4,damageRoll:5}).damage,19);assert.equal(resolveDebrisImpact({strength:2,defence:10,speed:8,roll:5,damageRoll:6,smallCraft:true}).hit,false);});
test('planet destruction expands three rows per turn on every map shape',()=>{for(const map of Object.values(MAP_PRESETS))for(const edge of ['top','bottom','left','right']){const footprint=planetaryEdgeHexes(map,edge,0);assert.equal(detectPlanetEdge(map,footprint),edge);const source={kind:'planet',edge},a=debrisExpansionCells(map,source,0),b=debrisExpansionCells(map,source,1);assert.equal(a.strength,20);assert.equal(b.strength,19);assert.equal(b.hexes.length,a.hexes.length*3);assert.ok(b.hexes.every(p=>boardContains(map,p)));}});
test('moon ring expands one row and initial strength equals diameter',()=>{const source={kind:'moon',hexes:[{q:8,r:8},{q:9,r:8},{q:9,r:7},{q:8,r:7},{q:7,r:8},{q:7,r:9},{q:8,r:9}]},map=MAP_PRESETS.standard;assert.equal(debrisExpansionCells(map,source,0).strength,3);assert.equal(debrisExpansionCells(map,source,1).hexes.length,12);assert.equal(debrisExpansionCells(map,source,3).hexes.length,0);});
test('planetary debris starts on destruction and advances idempotently',()=>{const s={mapPreset:'standard',turn:2,phase:'fire_resolution',scenario:{terrainHazards:[]},journal:[]},o={id:'planet',kind:'planet',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'left',0)};startPlanetaryDebris(s,o,[]);assert.equal(s.scenario.terrainHazards[0].strength,20);expandPlanetaryDebris(s,2);assert.equal(s.scenario.terrainHazards.length,1);s.turn=3;expandPlanetaryDebris(s);assert.equal(s.scenario.terrainHazards[1].strength,19);expandPlanetaryDebris(s);assert.equal(s.scenario.terrainHazards.length,2);});

import {surfaceLaunchOptions,launchSurfaceCraft} from '../shared/terrain-surface.mjs';
import {applyTerrainShipDamage} from '../shared/terrain-hazard-damage.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>members.map((m,i)=>({id:'s'+i,owner_id:m.user_id,label:'Ship '+i,q:3+i,r:10-i,facing:3*i,speed:4,private_state:{trial:{...newVorchanTrialState('s'+i,m.user_id,3+i,10-i,3*i),speed:4}}}));
test('raking asteroid damage is split into ten point volleys',()=>{const s=createBattle(rows(),members),ship=s.ships[0],result=applyTerrainShipDamage({ship,damage:13,incoming:'forward',die:()=>1,mode:'raking'});assert.deepEqual(result.volleys.map(x=>x.damage),[10,3]);assert.ok(result.trace.length);});
test('a multihex movement stops at the first planetary surface and records the crash',()=>{let battle=createBattle(rows(),members,'standard',{combatFlow:'automatic'});const act=(player,command,die=()=>5)=>battle=executeBattle(battle,player,command,die);for(const player of ['p1','p2'])act(player,{type:'power'});act('p1',{type:'initiative'},()=>3);act('p2',{type:'initiative'},()=>1);for(const player of ['p1','p2'])act(player,{type:'ew',offensive:{}});const owner=battle.moveOrder[0],ship=battle.ships.find(x=>x.owner_id===owner),destination=advanceHex(ship,ship.private_state.trial.movement.state.motionFacing);battle.scenario.terrainHazards=[{id:'surface',type:'moon',hexes:[destination]}];act(owner,{type:'move',action:{type:'advance',hexes:4}});const moved=battle.ships.find(x=>x.id===ship.id);assert.equal(moved.q,destination.q);assert.equal(moved.r,destination.r);assert.equal(moved.private_state.trial.condition.damage.shipDestroyed,true);assert.ok(battle.journal.some(e=>e.type==='terrain_surface_crash'&&e.shipId===ship.id));});
test('surface launch is an owner-controlled hangar operation',()=>{const craft={id:'c',kind:'shuttle',owner_id:'p1',status:'deployed',terrainLanded:{objectId:'moon',turn:1},q:2,r:3,speed:0,facing:2};const s={shuttles:[craft],journal:[],turn:2,phase:'hangar'};assert.equal(surfaceLaunchOptions(s,'p1').length,1);assert.throws(()=>launchSurfaceCraft(s,'p2',['c']),/own landed craft/);launchSurfaceCraft(s,'p1',['c']);assert.equal(craft.terrainLanded,undefined);assert.equal(craft.speed,0);assert.equal(s.journal[0].type,'terrain_surface_launch');});

import {newTerrainZone,battlefieldSettings} from '../shared/terrain-editor.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {terrainUnitProfile} from '../shared/terrain-unit-profile.mjs';
import {environmentalResistance,resolveDustPass,resolveAsteroidImpact} from '../shared/terrain-hazards.mjs';
test('FO5 registered fighter capability remains authoritative and asteroid resistance applies before raking',()=>{const profile=terrainUnitProfile({kind:'fighter-flight',flightType:'vorlon-heavy-fighter-v2-2e-sf'});assert.equal(environmentalResistance(profile),true);assert.equal(resolveDustPass({speed:11,profile}).damage,4);assert.deepEqual(resolveAsteroidImpact({speed:8,roll:4,profile}),{effectiveSpeed:6,damage:24,armourApplies:true,mode:'raking'});});
test('canonical edge planets and debris are admitted by FO6 scenario validation without enabling hyperspace trials',()=>{const p=newTerrainZone('planet',[],MAP_PRESETS.standard),d={...newTerrainZone('debris',[p]),hexes:[{q:3,r:4}]};const settings=battlefieldSettings('normal-space','standard',[p,d]);const result=validateScenarioHazards(settings.terrainHazards,{mapPreset:'standard',environment:'normal-space',terrainType:'clear-space'});assert.equal(result.experimental,false);assert.deepEqual(result.hazards,[p,d]);assert.throws(()=>validateScenarioHazards([{...p,hexes:[{q:3,r:4}]},d],{mapPreset:'standard'}),/footprint/);});

import {resolveGravityAtTurnEnd} from '../shared/terrain-hazard-events.mjs';
import {battleView} from '../shared/automated-battle.mjs';
import {terrainDisplayObjects,terrainModelPlan} from '../shared/terrain-models.mjs';
test('a linked planetary gravity zone pulls a real ship towards its selected board edge, preserving FO environmental policy',()=>{
 const planet=newTerrainZone('planet',[],MAP_PRESETS.standard),initial=rows(),start={q:initial[0].q,r:initial[0].r},field={id:'planet-gravity',type:'gravity',bodyId:planet.id,strength:1,hexes:[start]};
 const settings=battlefieldSettings('normal-space','standard',[planet,field]);
 const s=createBattle(initial,members,'standard',{scenario:{terrainType:settings.terrainType,terrainHazards:settings.terrainHazards}});
 resolveGravityAtTurnEnd(s,()=>5);const ship=s.ships.find(x=>x.id==='s0');
 assert.equal(ship.q,start.q-1);assert.ok(s.journal.some(e=>e.type==='terrain_gravity_moved'&&e.bodyId===planet.id&&e.boardEdge==='bottom'));
 const view=battleView(s,'p1');
 assert.equal(terrainModelPlan(MAP_PRESETS.standard,view.scenario.terrainHazards).planets.length,1);
 assert.ok(terrainDisplayObjects(view.scenario.terrainHazards).some(o=>o.id==='terrain-zone:planet-gravity'));
});

import {resolveTerrainSurface} from '../shared/terrain-surface.mjs';
import {terrainPhysicalObjects,BLACK_HOLE_MODEL} from '../shared/terrain-models.mjs';
test('black hole uses canonical edge placement and stellar classification',()=>{
 const map=MAP_PRESETS.standard,body=newTerrainZone('black-hole',[],map),g={id:'g',type:'gravity',bodyId:body.id,strength:3,hexes:[{q:3,r:4}]};
 const h=battlefieldSettings('normal-space','standard',[body,g]).terrainHazards;
 assert.equal(terrainPhysicalObjects(h)[0].kind,'black-hole');assert.equal(terrainModelPlan(map,h).planets[0].model.id,BLACK_HOLE_MODEL.id);
 assert.throws(()=>battlefieldSettings('normal-space','standard',[body,{...g,type:'atmosphere',thickness:1}]),/no planetary atmosphere/);
});
test('physical gravity source and black hole edge entry destroy without a survival roll',()=>{
 const cell={q:3,r:4},body=newTerrainZone('black-hole',[],MAP_PRESETS.standard);
 for(const hazard of [{id:'g',type:'gravity',physicalSource:true,source:cell,hexes:[cell],strength:2},{...body,hexes:[cell]}]){
 const s={scenario:{terrainHazards:[hazard]},turn:1,phase:'movement',journal:[]},ship={id:'s',...cell,speed:2,private_state:{trial:{condition:{damage:{}},movement:{state:{remaining:2}}}}};
 assert.ok(solidTerrainAt(s.scenario,cell));assert.ok(terrainBlockingHexes(s.scenario).some(p=>p.q===cell.q&&p.r===cell.r));
 const result=resolveTerrainSurface(s,ship,()=>{throw Error('singularity cannot roll survival');});assert.equal(result.survival,0);assert.equal(ship.private_state.trial.condition.damage.shipDestroyed,true);assert.equal(ship.private_state.trial.movement.state.remaining,0);
 }
});

import {blackHoleField,blackHoleSource} from '../shared/black-hole-battlefield.mjs';
import {gravityDistance} from '../shared/terrain-gravity-flow.mjs';
import {resolveGravityPull} from '../shared/terrain-hazards.mjs';
test('whole-map black hole pulls ships by exactly the selected strength without changing speed or facing',()=>{
 const {terrainHazards}=battlefieldSettings('black-hole','standard',[],{blackHoleStrength:3}),h=blackHoleField(terrainHazards);
 const s=createBattle(rows(),members,'standard',{mapEnvironment:'black-hole',scenario:{terrainHazards}});
 const before=s.ships.map(u=>({id:u.id,range:gravityDistance(u,h.source),facing:u.facing,speed:u.speed}));
 resolveGravityAtTurnEnd(s,()=>{throw Error('unexpected damage roll');});
 for(const old of before){const u=s.ships.find(x=>x.id===old.id);assert.equal(gravityDistance(u,h.source),old.range-3);assert.equal(u.facing,old.facing);assert.equal(u.speed,old.speed);assert.equal(s.journal.filter(e=>e.type==='terrain_gravity_moved'&&e.shipId===u.id).length,1);}
 const fo=terrainUnitProfile({kind:'fighter-flight',flightType:'vorlon-heavy-fighter-v2-2e-sf'});assert.equal(resolveGravityPull({strength:3,profile:fo}).strength,2);assert.equal(resolveGravityPull({strength:1,profile:fo}).strength,0);
});
test('black hole gravity stops at the central physical source and destroys without survival rolls',()=>{
 const s=createBattle(rows(),members,'standard',{mapEnvironment:'black-hole'}),h=blackHoleField(s.scenario.terrainHazards),u=s.ships[0];
 Object.assign(u,advanceHex(h.source,4));
 resolveGravityAtTurnEnd(s,()=>{throw Error('black hole must not roll survival');});
 assert.deepEqual({q:u.q,r:u.r},h.source);assert.equal(u.private_state.trial.condition.damage.shipDestroyed,true);assert.ok(s.journal.some(e=>e.type==='terrain_surface_crash'&&e.shipId===u.id&&e.singularity&&e.crewSurvivalPercent===0));
 assert.deepEqual(terrainBlockingHexes(s.scenario),[h.source]);assert.equal(solidTerrainAt(s.scenario,h.source).kind,'black-hole');
});
test('voluntary movement through the central black hole cannot pass beyond it',()=>{
 const initial=rows(),centre=blackHoleSource(MAP_PRESETS.standard),start=advanceHex(centre,4);
 Object.assign(initial[0],start,{facing:1,speed:4});initial[0].private_state.trial={...newVorchanTrialState(initial[0].id,initial[0].owner_id,start.q,start.r,1),speed:4};
 let s=createBattle(initial,members,'standard',{mapEnvironment:'black-hole',combatFlow:'automatic'});
 const act=(player,command,die=()=>5)=>s=executeBattle(s,player,command,die);
 for(const player of ['p1','p2'])act(player,{type:'power'});
 act('p1',{type:'initiative'},()=>3);act('p2',{type:'initiative'},()=>1);
 for(const player of ['p1','p2'])act(player,{type:'ew',offensive:{}});
 // Complete the other unit's movement if it won the lower initiative.
 const mover=s.moveOrder[0];if(mover!=='p1'){const other=s.ships.find(u=>u.owner_id===mover);act(mover,{type:'move',action:{type:'advance',hexes:other.private_state.trial.movement.state.remaining}});act(mover,{type:'movement-done'});}
 act('p1',{type:'move',action:{type:'advance',hexes:4}});
 const u=s.ships.find(x=>x.id===initial[0].id);
 assert.deepEqual({q:u.q,r:u.r},centre);assert.equal(u.private_state.trial.condition.damage.shipDestroyed,true);assert.ok(s.journal.some(e=>e.type==='terrain_surface_crash'&&e.shipId===u.id&&e.singularity));
});

test('close proximity gravity pulls toward the bottom edge without an invented collision',()=>{
 const settings=battlefieldSettings('black-hole-close','standard',[],{blackHoleStrength:3});
 const s=createBattle(rows(),members,'standard',{mapEnvironment:'black-hole-close',scenario:{terrainHazards:settings.terrainHazards}});
 const u=s.ships[0];Object.assign(u,{q:2,r:8});const speed=u.speed,facing=u.facing;
 resolveGravityAtTurnEnd(s,()=>{throw Error('unexpected damage roll');});
 assert.equal(u.q,0);assert.equal(u.speed,speed);assert.equal(u.facing,facing);
 assert.ok(!u.private_state.trial.condition.damage.shipDestroyed);
 assert.equal(solidTerrainAt(s.scenario,{q:u.q,r:u.r}),null);assert.deepEqual(terrainBlockingHexes(s.scenario),[]);
});

import {tirrithMoonHazard} from '../shared/terrain-models.mjs';
import {boardHexAt} from '../shared/battle-setup.mjs';
test('Tirrith lunar limb is a real solid terrain footprint and blocks fire',()=>{
 const map=MAP_PRESETS.tirrith_system,moon=tirrithMoonHazard(map),scenario={terrainHazards:[moon]};
 assert.ok(moon.hexes.length>0);
 assert.ok(moon.hexes.every(h=>boardContains(map,h)));
 assert.deepEqual(terrainBlockingHexes(scenario),moon.hexes);
 assert.equal(solidTerrainAt(scenario,moon.hexes[0]).id,moon.id);
 assert.equal(solidTerrainAt(scenario,boardHexAt(map,11,39)),null);
 assert.equal(tirrithMoonHazard(MAP_PRESETS.standard),null);
 assert.equal(terrainModelPlan(map,[moon]).planets.filter(p=>p.id===moon.id).length,1);
});
test('Tirrith battle rejects deployment on moon and automatically registers its collision surface',()=>{
 const map=MAP_PRESETS.tirrith_system,moon=tirrithMoonHazard(map);
 const fleet=rows().map((row,i)=>({...row,...boardHexAt(map,20+i,39)}));
 const station=registerTirrithStation([],members,'tirrith_system',{ownerId:members[0].user_id},freedomHull)[0];
 fleet.push(station);
 assert.throws(()=>createBattle([{...fleet[0],...moon.hexes[0]},...fleet.slice(1)],members,'tirrith_system',{combatFlow:'automatic',operations:true}),/fixed lunar surface/);
 const battle=createBattle(fleet,members,'tirrith_system',{combatFlow:'automatic',operations:true});
 assert.deepEqual(battle.scenario.terrainHazards.find(h=>h.id===moon.id),moon);
});
test('Tirrith movement encounters the fixed lunar surface on its first occupied hex',()=>{
 const map=MAP_PRESETS.tirrith_system,moon=tirrithMoonHazard(map),scenario={terrainHazards:[moon]};
 const occupied=new Set(moon.hexes.map(h=>h.q+','+h.r));
 let approach;
 for(const h of moon.hexes)for(let facing=0;facing<6;facing++){
  const start=advanceHex(h,(facing+3)%6);
  if(boardContains(map,start)&&!occupied.has(start.q+','+start.r)){approach={start,facing,h};break;}
 }
 assert.ok(approach);
 assert.equal(solidTerrainAt(scenario,approach.start),null);
 assert.equal(solidTerrainAt(scenario,advanceHex(approach.start,approach.facing)).id,moon.id);
 assert.equal(resolveSurfaceEntry({speed:4}).crashed,true);
 assert.equal(resolveSurfaceEntry({speed:4,smallCraft:true,unspentThrust:4}).landed,true);
 assert.equal(resolveSurfaceEntry({speed:4,smallCraft:true,unspentThrust:3}).crashed,true);
});
