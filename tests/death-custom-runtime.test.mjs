import test from 'node:test';
import assert from 'node:assert/strict';
import raw from '../shared/ships/death/death-four-horsemen-draft.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {criticalCandidatesForTurn,weaponCritical} from '../shared/vorchan-criticals.mjs';
import {isRuntimeGeometrySystem} from '../shared/custom-geometry-review.mjs';
test('custom runtime tracks retain real draft identities and criticals await verification',()=>{
 const h=hullProfile(raw.id),before=initialVorchanDamage(h.id);
 assert.deepEqual(newCondition(h.id).damage,before);
 assert.deepEqual(Object.keys(before.tracks).sort(),h.scs.systems.map(s=>s.id).sort());
 assert(Object.values(before.tracks).every(t=>t.marked===0));
 const result=applyVorchanStandardVolley({state:before,damage:4,incoming:'forward',locationRoll:5,systemChoice:'w_02',noOverkill:true});
 assert.equal(result.state.tracks.w_02.marked,1);
 assert.deepEqual(criticalCandidatesForTurn({before,after:result.state}),[{systemId:'w_02',kind:'weapon',marked:1,criticalChart:'requires_verified_chart'}]);
 assert.throws(()=>weaponCritical({libraryId:h.id,systemId:'w_02',roll:10,marked:1}),RangeError);
 assert.equal(before.tracks.w_02.marked,0);
});
test('custom runtime eligibility requires disabled status and per-system provenance',()=>{
 const h=structuredClone(raw),s=h.scs.systems[0];
 assert(isRuntimeGeometrySystem(h,s));
 delete h.geometryProvenance.systemDigests[s.id];assert.equal(isRuntimeGeometrySystem(h,s),false);
 const active=structuredClone(raw);active.selectable=true;
 assert.equal(isRuntimeGeometrySystem(active,active.scs.systems[0]),false);
});
test('damage cell identifiers are unique, in bounds and do not overlap',()=>{
 const boxes=raw.scs.systems.flatMap(s=>s.damageBoxes).concat(raw.smallCraftDamageTracks.ordinaryShuttles.flat());
 assert.equal(new Set(boxes.map(b=>b.id)).size,boxes.length);
 for(let i=0;i<boxes.length;i++){
  const [x,y,X,Y]=boxes[i].rect;
  assert(x>=0&&y>=0&&X<=612&&Y<=792&&X>x&&Y>y);
  for(let j=i+1;j<boxes.length;j++){
   const [a,b,c,d]=boxes[j].rect;
   assert(Math.min(X,c)-Math.max(x,a)<=.001||Math.min(Y,d)-Math.max(y,b)<=.001,boxes[i].id+' / '+boxes[j].id);
  }
 }
});
