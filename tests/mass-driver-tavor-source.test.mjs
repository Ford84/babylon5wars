import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTavorDraft,TAVOR_ID,TAVOR_SOURCE} from '../shared/mass-driver-tavor-source.mjs';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,damageSystemCandidates,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {massDriverResearchMount} from '../shared/specialist-warfare.mjs';
import {fixedSystemPower} from '../shared/advanced-ship-state.mjs';
test('Tavor v3 source geometry, printed stats and approved Mass Driver arcs are independent',()=>{
 const h=buildTavorDraft(),systems=h.scs.systems;
 assert.equal(h.source.sha256,TAVOR_SOURCE.sha256);assert.equal(h.combatPoints,700);assert.equal(h.serviceYear,2005);assert.equal(h.initiativeBonus,-4);assert.equal(h.jumpDelay,null);
 assert.equal(systems.length,25);assert.equal(systems.reduce((n,s)=>n+s.boxes,0),399);
 const cells=systems.flatMap(s=>s.damageBoxes);assert.equal(new Set(cells.map(b=>b.rect.join(','))).size,399);
 assert.ok(cells.every(b=>b.rect[0]>=0&&b.rect[1]>=0&&b.rect[2]<=612&&b.rect[3]<=792));
 assert.equal(h.weaponMounts.length,7);assert.deepEqual(h.weaponMounts.map(m=>m.mountNumber),[1,2,3,4,5,6,7]);
 assert.deepEqual(h.weaponMounts.map(m=>[m.arc.start,m.arc.end]),[[300,60],[300,60],[270,90],[270,90],[180,0],[0,180],[120,240]]);
 assert.ok(h.weaponMounts.slice(0,2).every(m=>m.damageBoxes===18&&m.armour===2&&m.arc.source.includes('adjudication')));
 assert.ok(h.weaponMounts.slice(2).every(m=>m.arc.source.includes('Original Tavor')));
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(hullProfile(TAVOR_ID),null);
 assert.equal(massDriverResearchMount(h,h.weaponMounts[0]),false);
 assert.equal(fixedSystemPower(h).mass_driver_1,9);assert.equal(fixedSystemPower(h).mass_driver_2,9);assert.equal(fixedSystemPower(h).sensors,3);
});
test('actual Tavor hit-chart routing and tracks work through the existing scoped damage resolver',()=>{
 const h={...buildTavorDraft(),id:'custom-test:mass-driver-tavor-source'};
 setClientBattleHulls([h]);
 try{
  const state=initialVorchanDamage(h.id);assert.equal(Object.keys(state.tracks).length,25);
  for(const chart of Object.values(h.hitCharts))assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)),Array.from({length:20},(_,i)=>i+1));
  assert.deepEqual(damageSystemCandidates('mass_driver','forward',h.id),['mass_driver_1','mass_driver_2']);
  assert.deepEqual(damageSystemCandidates('mass_driver','port',h.id),['mass_driver_1']);
  assert.deepEqual(damageSystemCandidates('mass_driver','starboard',h.id),['mass_driver_2']);
  assert.deepEqual(vorchanHitToken({libraryId:h.id,incoming:'aft',locationRoll:11}).candidates,['light_particle_7']);
  const source={q:2,r:5,facing:1};
  assert.equal(physicalMountArc({shooter:source,target:{q:5,r:5},arc:h.weaponMounts[0].arc}).allowed,true);
  assert.equal(physicalMountArc({shooter:source,target:{q:0,r:5},arc:h.weaponMounts[0].arc}).allowed,false);
 }finally{setClientBattleHulls([]);}
});
