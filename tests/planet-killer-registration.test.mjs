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
