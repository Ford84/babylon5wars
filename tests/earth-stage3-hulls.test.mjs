import test from 'node:test';import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {magazineTracks,validMagazineTracks,magazineTrackMarkers} from '../shared/missile-magazine-tracks.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
const specs=[['earth-artemis-v2-2e-sf',625,12,330,0],['earth-tethys-v2-2e-sf',375,8,177,0],['earth-hermes-v2-2e-sf',420,8,335,6],['earth-olympus-v3-2e-sf',600,10,341,0]];
test('all four canonical imports are enabled with exact source track totals and directional thrusters',()=>{
 for(const [id,points,mounts,boxes,fighters] of specs){
  const h=hullProfile(id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);
  assert.equal(h.combatPoints,points);assert.equal(h.weaponMounts.length,mounts);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),boxes);assert.equal(h.hangar.fighters,fighters);
  assert.deepEqual(thrusterGroups(id).port,['port_thrust']);assert.deepEqual(thrusterGroups(id).starboard,['starboard_thrust']);
  assert.equal(h.weaponMounts.filter(m=>m.weaponId==='interceptor-mk-i').length,2);
 }
});
test('Hermes and Olympus initialise two independent twenty-round magazines',()=>{
 for(const id of [specs[2][0],specs[3][0]]){
  const h=hullProfile(id);assert.equal(validMagazineTracks(h),true);
  const l=initialiseBallisticLaunchers(h);assert.equal(Object.keys(l).length,2);
  for(const t of magazineTracks(h))assert.equal(l[t.mountId].stored,20);
  assert.deepEqual(magazineTrackMarkers(h,{ballisticLaunchers:l}),[]);
 }
 const h=hullProfile(specs[2][0]);const p=fighterPurchase(h,{'earth-starfury-v3-2e-sf':1});assert.equal(p.count,6);
});
test('Olympus port natural 20 resolves to C&C without choosing a side chart',()=>{
 const id=specs[3][0];assert.deepEqual(vorchanHitToken({incoming:'port',locationRoll:20,libraryId:id}),{requiresChoice:false,section:'primary',token:'command',candidates:['command']});
 assert.equal(vorchanHitToken({incoming:'starboard',locationRoll:20,libraryId:id}).choiceType,'hitChart');
 assert.equal(vorchanHitToken({incoming:'port',locationRoll:19,libraryId:id}).choiceType,'hitChart');
});
