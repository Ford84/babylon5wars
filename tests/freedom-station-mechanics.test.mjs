import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isStarbase,baseSections,validateStarbaseLayout,systemDamageCapacity,weightedDamageMarkers,baseBearingSections,basePiercingSections,validateBaseDeployment,rotateStarbase,destroyBaseSection,reconcileBaseReactorDestruction,basePowerNetwork,baseSensorStrength} from '../shared/starbase-rules.mjs';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {initialVorchanDamage,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {generalSystemPower} from '../shared/advanced-ship-state.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports/civilian-freedom-station/ship.json',import.meta.url)));
const h={...raw,id:'custom-test:freedom-station',weapons:raw.weapons.map(w=>shipWeapon(w.id,w.mounts))};
setClientBattleHulls([h]);
const by=id=>h.scs.systems.find(s=>s.id===id);
test('Freedom Station source layout and disabled registration',()=>{
 assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);
 assert.equal(isStarbase(h),true);assert.equal(validateStarbaseLayout(h),true);
 assert.equal(baseSections(h).length,5);
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),583);
 assert.equal(h.scs.systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),808);
 assert.equal(h.weaponMounts.length,16);
});
test('Every structural damage total and repair rollover is represented exactly',()=>{
 for(const section of baseSections(h)){
  const s=by(section+'_structure');
  assert.equal(systemDamageCapacity(h,s),80);
  for(let n=80;n>=0;n--){
   const marks=weightedDamageMarkers(h,s,n);
   assert.equal(marks.reduce((a,b)=>a+b.markedDamagePoints,0),n);
   assert.equal(new Set(marks.map(b=>b.id)).size,marks.length);
   assert.equal(marks.filter(b=>b.damageCapacity===10).length,Math.min(5,Math.floor(n/10)));
  }
  assert.throws(()=>weightedDamageMarkers(h,s,81));
 }
});
test('Station cannot translate and rotation is idempotent per turn',()=>{
 assert.throws(()=>validateBaseDeployment(h,1,'fixed'),/speed zero/);
 const start={q:4,r:8,facing:5,speed:0,baseRotation:'clockwise'};
 const next=rotateStarbase(h,start,1);
 assert.equal(next.q,4);assert.equal(next.r,8);assert.equal(next.facing,0);
 assert.deepEqual(rotateStarbase(h,next,1),next);
 assert.ok(baseBearingSections(h,0).includes('forward'));
 assert.deepEqual(basePiercingSections(h,'forward').sections,['forward','primary','aft']);
});
test('Section destruction is local; primary destruction destroys station',()=>{
 const damage=initialVorchanDamage(h.id);
 assert.equal(destroyBaseSection(h,damage,'forward').shipDestroyed,false);
 assert.equal(destroyBaseSection(h,damage,'primary').shipDestroyed,true);
 const dead=structuredClone(damage);
 dead.tracks.reactor_forward.marked=by('reactor_forward').boxes;
 const result=reconcileBaseReactorDestruction(h,dead);
 assert.ok(result.destroyedSections.includes('forward'));assert.equal(result.shipDestroyed,false);
 const s=by('primary_structure');
 const near=structuredClone(damage);near.tracks[s.id].marked=79;
 assert.equal(applyFlashSystem({state:near,systemId:s.id,damage:s.armour+1}).state.shipDestroyed,true);
});
test('Distributed power, sensors and printed hangar complement',()=>{
 const damage=initialVorchanDamage(h.id);
 assert.equal(basePowerNetwork({hull:h,systemPower:generalSystemPower(h),damage}).valid,true);
 assert.equal(baseSensorStrength(h,{libraryId:h.id,condition:newCondition(h.id)}),12);
 assert.equal(h.hangar.bays.length,4);
 assert.equal(h.hangar.bays.reduce((n,b)=>n+b.launchRate,0),24);
 assert.equal(h.hangar.bays.reduce((n,b)=>n+b.fighters,0),24);
 assert.equal(h.hangar.bays.reduce((n,b)=>n+b.shuttles,0),4);
 assert.deepEqual(h.hitCharts.primary,[[1,10,'primary_structure'],[11,14,'cargo'],[15,17,'sensors'],[18,18,'reactor'],[19,20,'command']]);
});
