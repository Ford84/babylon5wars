import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {DAVEROUS_ID,WORTHUS_ID,LEGION_A_ID,LEGION_B_ID} from '../shared/centauri-stage6-source.mjs';
import {validateStarbaseLayout,systemDamageCapacity,destroyBaseSection} from '../shared/starbase-rules.mjs';
import {validateSatelliteDeployment,satellitePivotLimit} from '../shared/orbital-satellite.mjs';
import {typographyReview} from '../scripts/historical-scs-typography.mjs';
const damage=h=>({tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:0}]))});
test('three reviewed registrations retain source geometry, activation fingerprints and typography',async()=>{
 for(const [id,boxes,cp,mounts] of [[DAVEROUS_ID,476,850,14],[LEGION_A_ID,54,175,4],[LEGION_B_ID,52,125,3]]){
  const h=getBuiltinShip(id);assert.ok(h?.selectable&&h.automaticCombatReady);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),boxes);assert.equal(h.combatPoints,cp);assert.equal(h.weaponMounts.length,mounts);assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(s=>s.id===id)),[]);assert.equal(typographyReview(id).sourceSha256,h.source.sha256);
 }
 assert.equal(getBuiltinShip(WORTHUS_ID),null);
});
test('Daverous uses registered base rules and weighted structure, not a mobile ship',()=>{
 const h=getBuiltinShip(DAVEROUS_ID);assert.equal(validateStarbaseLayout(h),true);assert.equal(h.scs.systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),701);assert.equal(h.shuttles,4);const d=destroyBaseSection(h,damage(h),'forward');assert.equal(d.tracks.forward_structure.marked,80);assert.equal(d.shipDestroyed,false);
});
test('registered Legion variants obey stationary and damaged pivot limits',()=>{
 for(const id of [LEGION_A_ID,LEGION_B_ID]){const h=getBuiltinShip(id);assert.equal(h.unmanned,true);assert.throws(()=>validateSatelliteDeployment(h,1,'open-space'));assert.doesNotThrow(()=>validateSatelliteDeployment(h,0,'planetary'));const d=damage(h),t={libraryId:id,condition:{damage:d}};assert.equal(satellitePivotLimit(h,t,1),3);d.tracks.pivot_thruster.marked=3;assert.equal(satellitePivotLimit(h,t,1),1);}
});
