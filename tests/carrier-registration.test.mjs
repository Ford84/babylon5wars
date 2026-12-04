import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {thrusterGroups,validateManoeuvreThrusters} from '../shared/manoeuvre-thrusters.mjs';
import {boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {combatFlyerPurchase} from '../shared/flyer-shuttle.mjs';
const expected=[["amar",450,4,13],["balvarin",560,7,18],["balvarix",650,7,18],["decurion",700,7,13]];
const id=s=>'centauri-'+s+'-v2-2e-sf';
test('actual four registered carriers remain valid and disabled, with no substituted model',()=>{
 for(const [slug,points,mounts,rate] of expected){
  const h=getBuiltinShip(id(slug));assert.ok(h,slug);
  assert.equal(h.combatPoints,points);assert.equal(h.weaponMounts.length,mounts);
  assert.equal(h.hangarRate,rate);assert.equal(h.hangar.bays.length,3);
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(h.verification.importerExecuted,true);assert.equal(h.verification.sourceReviewed,false);
  assert.equal(validateShipRecord(h).valid,true);
  assert.equal(hullModel(h.id).format,'token');assert.equal(hullModel(h.id).url,undefined);
  const publicHull=listBuiltinShips().find(x=>x.id===h.id);
  assert.deepEqual(publicHull.hangar,h.hangar);assert.equal(publicHull.selectable,false);
 }
});
test('Balvarin and Balvarix side retros decelerate but cannot supply lateral slide thrust',()=>{
 for(const slug of ['balvarin','balvarix']){
  const libraryId=id(slug),h=getBuiltinShip(libraryId),g=thrusterGroups(libraryId);
  assert.ok(g.forward.includes('port_retro_thrust'));assert.ok(g.forward.includes('starboard_retro_thrust'));
  assert.ok(!g.port.includes('port_retro_thrust'));assert.ok(!g.starboard.includes('starboard_retro_thrust'));
  assert.equal(h.scs.systems.find(s=>s.id==='port_retro_thrust').section,'port');
  assert.deepEqual(h.hitLocationOverrides.port.side_retro_thrust,['port_retro_thrust']);
  const check=(action,allocation)=>validateManoeuvreThrusters({libraryId,action,allocation,cost:2,oldState:{speed:5}});
  assert.equal(check({type:'speed',change:-1},{port_retro_thrust:2}),true);
  assert.throws(()=>check({type:'slide',direction:1},{port_retro_thrust:2}),/not eligible/);
 }
});
test('actual Decurion carries 24 Larisi and two dedicated pods without replacing ordinary shuttles',()=>{
 const h=getBuiltinShip(id('decurion')),b=boardingPurchase(h,{dedicated:2},0,24);
 assert.equal(b.count,2);assert.equal(b.points,80);assert.equal(b.shuttles,0);
 assert.equal(Object.keys(validateFleetHangarAllocation(h,{flights:[]},combatFlyerPurchase(h,24),b)).length,28);
});
