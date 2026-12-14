import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';import {shipWeapon} from '../shared/weapon-catalog.mjs';import {initialVorchanDamage} from '../shared/vorchan-damage.mjs';import {systemDamageCapacity} from '../shared/starbase-rules.mjs';import {resolveMassDriverHit,massDriverFireAdmission,massDriverInterception} from '../shared/mass-driver-combat.mjs';import {conventionalInterception} from '../shared/interception-policy.mjs';
const raw=JSON.parse(readFileSync('ship-imports-pending/narn-jadul-v2-2e-sf/ship.json','utf8')),h={...raw,id:'custom-test:mass-driver-jadul',weapons:raw.weapons.map(w=>shipWeapon(w.id,w.mounts))};setClientBattleHulls([h]);
const shooter={id:'tavor',q:5,r:5,facing:4,speed:0},target={id:'base',q:2,r:5,facing:1,speed:0,libraryId:h.id},dice=Array(8).fill(10);
test('direct Mass Driver hit uses weighted physical structure, bypasses armour, discards excess, and preserves other tracks',()=>{
 const state=initialVorchanDamage(h.id),system=h.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(h,system);state.tracks[system.id].marked=cap-4;
 const r=resolveMassDriverHit({shooter,target,state,dice,turn:1});assert.equal(r.requiresChoice,false);assert.equal(r.damage,140);assert.equal(r.applied,4);assert.equal(r.discarded,136);assert.equal(r.state.tracks[system.id].marked,cap);assert.equal(r.trace.length,1);assert.deepEqual(r.state.tracks.primary_structure,state.tracks.primary_structure);assert.ok(r.state.destroyedSections.includes('forward'));assert.equal(state.tracks[system.id].marked,cap-4);
 const again=resolveMassDriverHit({shooter,target,state:r.state,dice,turn:1,ledger:r.ledger});assert.equal(again.applied,0);assert.equal(again.discarded,140);assert.deepEqual(again.state.tracks,r.state.tracks);
});
test('Mass Driver rejects moving shooter and refuses unregistered mount; no automatic arc or ordinary ship target',()=>{
 assert.throws(()=>resolveMassDriverHit({shooter:{...shooter,speed:1},target,state:initialVorchanDamage(h.id),dice,turn:1}),/speed zero/);
 assert.equal(massDriverFireAdmission({shooter,target,mount:{id:'unverified'},verifiedTerrain:true}).allowed,false);
 const vorchan=hullProfile('centauri-vorchan');if(vorchan)assert.equal(massDriverFireAdmission({shooter,target:{...target,libraryId:vorchan.id},mount:{id:'unverified'}}).allowed,false);
});
test('Mass Driver interception has no degradation; other attacks retain normal stacking and sentinel suppression',()=>{
 const guns=[{gunId:'a',base:-2},{gunId:'b',base:-2},{gunId:'c',base:-2}];assert.equal(conventionalInterception(guns).total,-3);const r=massDriverInterception(guns);assert.equal(r.total,-6);assert.deepEqual(r.contributions.map(c=>c.stackingPenalty),[0,0,0]);assert.equal(massDriverInterception([{gunId:'a',base:-3,nonStackingGroup:'sentinel'},{gunId:'b',base:-2,nonStackingGroup:'sentinel'}]).total,-3);
});
