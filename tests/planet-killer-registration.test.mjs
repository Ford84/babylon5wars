import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES,IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {registryProblems,EXPECTED_PLAYABLE_IDS} from '../shared/ship-activation-registry.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {reviewedPlanetKillerProfile,planetKillerSpecialMount} from '../shared/planet-killer-source-layout.mjs';
import {reviewedMobileEnormousHull} from '../shared/mobile-enormous-hull.mjs';
import {reviewedVorlonCapacitorProfile,createVorlonPower} from '../shared/vorlon-power.mjs';
import {systemDamageCapacity} from '../shared/starbase-rules.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {validateFleet,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {listBuiltinShips,getBuiltinShip} from '../shared/ship-catalog.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {movementOptions,hasMovementOptions} from '../shared/movement-options.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {combinedTowingHull} from '../shared/battle-tractors.mjs';
import {SCENARIO_RULES} from '../shared/battle-phase-data.mjs';
import {planetCrackerReadiness} from '../shared/planet-cracker-beam.mjs';
const id='vorlon-planet-killer-v2-2e-sf';
test('registered source-reviewed Planet-Killer is selectable for zero points and has no ordinary arming',async()=>{
 const h=hullProfile(id),source=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);
 assert.ok(h&&source); assert.equal(h.selectable,true); assert.equal(h.automaticCombatReady,true);assert.equal(h.combatPoints,0);assert.equal(h.source.printedPointValue,'N/A');assert.equal(h.scenarioOnly,true);assert.ok(EXPECTED_PLAYABLE_IDS.includes(id));assert.equal(h.modelUrl,'/models/ships/vorlon-planet-killer.glb.gz');
 assert.deepEqual(await verifyActivation(source),[]);assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);
 assert.ok(reviewedPlanetKillerProfile(h)&&reviewedMobileEnormousHull(h)&&reviewedVorlonCapacitorProfile(h)&&planetKillerSpecialMount(h,h.weaponMounts[0]));
 assert.equal(reviewedPlanetKillerProfile({...h,combatPoints:null}),false);assert.equal(reviewedPlanetKillerProfile({...h,combatPoints:1}),false);assert.equal(reviewedPlanetKillerProfile({...h,scenarioOnly:false}),false);assert.equal(reviewedPlanetKillerProfile({...h,source:{...h.source,sha256:'0'.repeat(64)}}),false);
 assert.equal(h.scs.systems.filter(s=>s.kind==='structure').reduce((n,s)=>n+systemDamageCapacity(h,s),0),1128);assert.equal(createVorlonPower(h,{power_capacitor:100}).capacitors.power_capacitor.rechargeRate,10);
 assert.equal(WEAPON_CATALOG['planet-cracker-beam'],undefined);assert.deepEqual(initialWeaponHistory(1,id),{});assert.equal(h.weapons[0].powerRequired,0);
 const damage={tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:0}]))};assert.equal(planetCrackerReadiness({hull:h,damage,turn:1}).ready,true);damage.tracks.command.marked=28;assert.equal(planetCrackerReadiness({hull:h,damage,turn:1}).reason,'command-destroyed');
});

test('ordinary fleet construction accepts the real hull at zero points, special battle admission remains explicit',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}],opponent='centauri-primus-v3-2e-sf';
 const entry={ownerId:'p1',catalogId:id,q:4,r:4,facing:1,speed:0,fighterFlights:{}};
 const published=listBuiltinShips().find(x=>x.id===id);
 assert.equal(published.selectable,true);assert.equal(published.combatPoints,0);assert.equal(fleetEntryPoints(entry),0);
 const entries=validateFleet([entry,{ownerId:'p2',catalogId:opponent,q:7,r:4,facing:4,speed:0,fighterFlights:{}}],players,'standard','free');
 assert.equal(entries.length,2);
 const rows=entries.map((x,i)=>({id:i?'enemy':'subject',owner_id:x.ownerId,label:getBuiltinShip(x.catalogId).name,q:x.q,r:x.r,facing:x.facing,speed:x.speed,private_state:{trial:{libraryId:x.catalogId,shipDataRevision:getBuiltinShip(x.catalogId).dataRevision,fighterFlights:x.fighterFlights}}}));
 assert.throws(()=>initialiseBattle(rows,players,'standard',{operations:true,scenario:SCENARIO_RULES}),/explicit scenario/);
});

test('registered Planet-Killer enters movement through ordinary battle commands, and cannot pivot or roll',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}],entries=validateFleet([{ownerId:'p1',catalogId:id,q:5,r:10,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',q:13,r:10,facing:4,speed:0,fighterFlights:{}}],players,'standard','free');
 const rows=entries.map((e,i)=>{const h=hullProfile(e.catalogId);return {id:i?'enemy':'pk',owner_id:e.ownerId,label:h.name,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:e.fighterFlights}}};});
 let s=createBattle(rows,players,'standard',{operations:true,scenario:{...SCENARIO_RULES,planetCracker:{readyTurn:1,objects:[]}}});
 const die=(n,ctx)=>n===20?(ctx?.actorId==='p2'?19:2):1;
 for(let i=0;i<40&&s.phase!=='movement'&&s.phase!=='fire_commit';i++){
  const actor=requiredActors(s)[0];assert.ok(actor,s.phase);
  const view=battleView(s,actor);let cmd;
  runPassiveActions({...s,passivePlayerId:actor},die,{requiredActors:x=>cmd?[]:requiredActors(x),attackShips:x=>x.ships,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{cmd=action;return {...x,journal:[]};}});
  assert.ok(cmd,s.phase);s=executeBattle(s,actor,cmd,die);
 }
 assert.equal(s.phase,'movement');
 const ship=s.ships.find(x=>x.id==='pk'),h=hullProfile(id);
 assert.equal(h.rollCost,null);assert.equal(h.pivotCost,null);
 const opts=movementOptions(ship,s.turn,s.mapPreset,null,{compactAllocations:true});assert.ok(opts.length);assert.ok(hasMovementOptions(ship,s.turn,s.mapPreset));assert.ok(opts.flatMap(o=>o.choices).every(c=>!/pivot|roll/.test(c.action.type)));
 const acceleration=opts.find(o=>o.choices[0].action.type==='speed'&&o.choices[0].action.change===1);assert.ok(acceleration?.compact,'Six main thrusters use compact preview');assert.equal(acceleration.thrusterIds.length,6);
 const action=acceleration.choices[0].action,manual={...action,thrusters:Object.fromEntries(acceleration.thrusterIds.map(id=>[id,3]))};
 assert.equal(applyVorchanStage({ship,privateState:ship.private_state,action:manual,turn:s.turn}).nextShip.speed,1);
 for(const type of ['roll-start','roll-halt','agile-roll','pivot-start','pivot-halt','agile-pivot']){
  assert.throws(()=>applyVorchanStage({ship,privateState:ship.private_state,action:{type,thrusters:{}},turn:s.turn}),/Hull cannot (pivot|roll)/);
 }
 const enemy=hullProfile('centauri-vorchan-v3-2e-sf');assert.equal(combinedTowingHull(enemy,h).rollCost,null);assert.equal(combinedTowingHull(h,enemy).rollCost,null);
});
