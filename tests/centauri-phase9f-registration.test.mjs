import test from 'node:test';
import assert from 'node:assert/strict';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {CESTUS_ID,DUX_ID,LIULI_ID,stage5Candidate} from '../shared/centauri-stage5-source.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {fleetDeploymentLimits,fighterPurchase} from '../shared/fleet-setup.mjs';
import {initialiseCargoHolds} from '../shared/cargo-rules.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {jumpAvailability} from '../shared/jump-operations.mjs';
import {vorchanHitToken,damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
test('canonical reviewed records and both SCS fingerprints, no unsupported conversions activated',async()=>{
 for(const [id,boxes,craft,mounts] of [[CESTUS_ID,258,9,5],[DUX_ID,428,18,8]]){
  const h=getBuiltinShip(id),source=stage5Candidate(id);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.source.sha256,source.source.sha256);assert.equal(h.combatPoints,source.combatPoints);assert.equal(h.serviceYear,source.serviceYear);
  assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),boxes);assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.flat().length,craft);assert.equal(h.weaponMounts.length,mounts);
  assert.deepEqual(h.weaponMounts.map(m=>[m.mountNumber,m.arc.start,m.arc.end]),source.weaponMounts.map(m=>[m.mountNumber,m.arc.start,m.arc.end]));
  assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[]);
 }
 for(const id of [LIULI_ID,CESTUS_ID+'-raider',DUX_ID+'-raider',LIULI_ID+'-raider'])assert.equal(getBuiltinShip(id),null);
});
test('registered Cestus real cargo and reactor tracks, source chart candidates and HCV chart choices',()=>{
 const h=hullProfile(CESTUS_ID),d=newCondition(h.id).damage;
 assert.equal(h.scs.systems.find(s=>s.id==='reactor').boxes,12);assert.equal(initialiseCargoHolds(h,d,{cargo:8}).cargo.units,8);assert.throws(()=>initialiseCargoHolds(h,d,{cargo:9}),/Invalid printed cargo/);
 assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'forward',locationRoll:8}).candidates,['w_02','w_03']);
 assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'port',locationRoll:1}).choices,['forward','aft']);
 assert.deepEqual(damageSystemCandidates('particle_weapon','aft',h.id),['w_04','w_05']);
});
test('registered Dux deployment, actual jump damage, and side chart resolve to its own weapons',()=>{
 const h=hullProfile(DUX_ID),other='centauri-vorchan-v3-2e-sf',members=[{user_id:'p1'}];const check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({ownerId:'p1',catalogId})),members);
 assert.equal(check([DUX_ID,...Array(9).fill(other)]),true);assert.throws(()=>check([DUX_ID,DUX_ID,...Array(8).fill(other)]),/Limited Deployment/);
 assert.equal(h.hangar.fighters,12);assert.equal(h.jumpDelay,20);assert.equal(h.hangarRate,6);
 const t={libraryId:h.id,condition:newCondition(h.id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]}},s={turn:1,jumpPoints:[]},ship={id:'dux',private_state:{trial:t}};
 assert.equal(jumpAvailability(s,ship).ready,true);t.condition.damage.tracks.jump_engine.marked=1;assert.equal(jumpAvailability(s,ship).risk,5);t.condition.damage.tracks.jump_engine.marked=20;assert.ok(jumpAvailability(s,ship).reasons.includes('Jump Engine Destroyed'));
 assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'port',locationRoll:6}).candidates,['w_01']);assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'starboard',locationRoll:6}).candidates,['w_02']);assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'aft',locationRoll:8}).candidates,['jump_engine']);
});
test('actual registered privateers initialise in a normal battle',()=>{
 const row=(id,owner,lib,q,r,facing)=>({id,owner_id:owner,label:hullProfile(lib).name,q,r,facing,speed:0,private_state:{trial:{libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision,fighterFlights:{}}}});
 const s=createBattle([row('a','p1',CESTUS_ID,5,10,1),row('b','p2',DUX_ID,8,10,4)],[{user_id:'p1'},{user_id:'p2'}],'standard');
 assert.equal(s.ships.length,2);for(const x of s.ships){const t=x.private_state.trial;assert.equal(Object.keys(t.condition.damage.tracks).length,hullProfile(t.libraryId).scs.systems.length);}
});

test('Phase 9F and merged Phase 9G coexist in the canonical catalogue with valid activation fingerprints',async()=>{
 const ids=[CESTUS_ID,DUX_ID,'centauri-daverous-v2-2e-wcr','centauri-legion-a-v2-2e-wcr','centauri-legion-b-v2-2e-wcr','centauri-worthus-v2-2e-wcr'];
 for(const id of ids){
  const entries=IMPORTED_SHIP_SOURCES.filter(s=>s.id===id);
  assert.equal(entries.length,1,id+' must have exactly one canonical record');
  const h=getBuiltinShip(id);assert.ok(h?.selectable&&h.automaticCombatReady,id+' must remain playable');
  assert.deepEqual(await verifyActivation(entries[0]),[],id+' must retain its original activation fingerprints');
 }
});
