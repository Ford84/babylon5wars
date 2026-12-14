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

import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {vorchanTargetingPreview} from '../shared/weapon-targeting.mjs';
import {MASS_DRIVER_SOURCE} from '../shared/specialist-warfare.mjs';
const original=hullProfile('centauri-vorchan-v3-2e-sf')??hullProfile('centauri-vorchan');
const mount={...original.weaponMounts[0],weaponId:'mass-driver',arc:{verified:true,start:330,end:30,coverageDegrees:60}};
const sourceHull={...original,id:'custom-test:mass-driver-fixture',weaponMounts:[mount],weapons:[shipWeapon('mass-driver',1)]};
const unverified={...sourceHull,id:'custom-test:mass-driver-no-arc',weaponMounts:[{...mount,arc:null}]};
setClientBattleHulls([h,sourceHull,unverified]);
const a={...shooter,id:'a',owner_id:'p1',libraryId:sourceHull.id,hullClass:sourceHull.class,public_state:{libraryId:sourceHull.id},private_state:{trial:{libraryId:sourceHull.id}}};
const b={...target,id:'b',owner_id:'p2',hullClass:h.class,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:{damage:initialVorchanDamage(h.id)}}}};
test('executable card matches original Tavor weapon data, eight damage dice and four-turn arming',()=>{
 const w=weaponRecord('mass-driver');for(const k of ['id','class','damage','powerRequired','rangePenaltyPerHex','rangeHexesPerStep','fireControl','armingTurns','intercept','modes'])assert.deepEqual(w[k],MASS_DRIVER_SOURCE[k]);
 let count=0;const d=shipDamageDice(w,{mode:'Standard'},n=>{assert.equal(n,10);count++;return 10;});assert.equal(count,8);assert.deepEqual(d.damageDice,dice);
});
test('source mount admission checks actual physical arc, stationary targets and launching speed',()=>{
 const args={shooter:a,target:b,mount,verifiedTerrain:true};
 assert.equal(massDriverFireAdmission(args).allowed,true);
 assert.equal(massDriverFireAdmission({...args,shooter:{...a,speed:1}}).allowed,false);
 assert.equal(massDriverFireAdmission({...args,target:{...b,speed:1}}).allowed,false);
 assert.equal(massDriverFireAdmission({...args,target:{...b,q:8,r:5}}).allowed,false);
 assert.equal(massDriverFireAdmission({...args,shooter:{...a,libraryId:unverified.id,public_state:{libraryId:unverified.id},private_state:{trial:{libraryId:unverified.id}}}}).allowed,false);
 assert.equal(massDriverFireAdmission({...args,target:{...a,id:'other',owner_id:'p2',q:2}}).allowed,false);
 const p=vorchanTargetingPreview({shooter:a,target:b,mountId:mount.id,mode:'Standard',verifiedTerrain:true});
 assert.equal(p.breakdown.fireControl,2);assert.equal(p.readyForHitRoll,true);
 assert.ok(vorchanTargetingPreview({shooter:{...a,speed:1},target:b,mountId:mount.id,mode:'Standard'}).blockers.some(x=>x.includes('speed zero')));
});
test('ordinary tier replay uses Mass Driver structure adapter with no location dice',()=>{
 const state=initialVorchanDamage(h.id),st=h.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(h,st);state.tracks[st.id].marked=cap-4;
 const shot={id:'mass-test',shipId:a.id,targetId:b.id,mountId:mount.id,gun:1,mode:'Standard',hit:true,roll:1,order:1,blockers:[]};
 const replay=adjudicateVorchanShipTier({ships:[a,b],attacks:[shot],rollJournal:[{attackId:shot.id,damageDice:dice,roll:1,hit:true}],initialDamage:{[a.id]:initialVorchanDamage(sourceHull.id),[b.id]:state},turn:1});
 assert.equal(replay.pending.length,0);assert.equal(replay.outcomes[0].massDriver,true);assert.equal(replay.outcomes[0].applied,4);assert.equal(replay.outcomes[0].discarded,136);
 assert.equal(replay.states[b.id].tracks[st.id].marked,cap);assert.deepEqual(replay.states[b.id].tracks.primary_structure,state.tracks.primary_structure);
});
