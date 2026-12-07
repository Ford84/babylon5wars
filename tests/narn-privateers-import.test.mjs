import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
const id='narn-privateer-lkarus-v1-2e-rp2';
const read=id=>JSON.parse(readFileSync('ship-imports-pending/'+id+'/ship.json','utf8'));
test('Privateer Lkarus source-reviewed modern pulse refit is registered',()=>{
 const h=hullProfile(id);assert.ok(h?.selectable&&h.automaticCombatReady);assert.ok(validateShipRecord(h).valid);
 assert.equal(h.combatPoints,450);assert.equal(h.servicePeriod.start,2244);assert.equal(h.damageDiagram.totalBoxes,475);assert.equal(h.weaponMounts.length,8);
 assert.equal(h.hangar.fighters,6);assert.equal(h.hangar.shuttles,2);assert.equal(h.limitedDeploymentPercent,33);
 assert.equal(h.scs.systems.find(s=>s.id==='cargo_a').transferRate,2);assert.equal(h.scs.systems.find(s=>s.id==='cargo_a').boxes,10);
 assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:8,libraryId:id}).candidates,['jump_aft_centre']);
 assert.equal(fighterOptionsForCarrier(h).length,2);
});
test('TLaca preserves independent bays but cannot be selected before mixed cargo support',()=>{
 const id='narn-privateer-tlaca-v1-2e-rp2',h=read(id);assert.equal(hullProfile(id),null);
 assert.equal(h.damageDiagram.totalBoxes,151);assert.equal(h.hangar.fighters,12);assert.equal(h.hangar.shuttles,1);
 assert.deepEqual(h.hangar.bays.map(b=>[b.capacity,b.launchRate]),[[1,1],[12,6]]);
 assert.equal(h.sourceMechanics[0].id,'cargo-shuttle-independent-bay');assert.equal(h.verification.implementationPlan.status,'blocked');
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
});
test('six gunboat development records have genuine combined systems and single charts',()=>{
 for(const [id,cp,boxes] of [['narn-privateer-lshon-v1-2e-rp2',120,58],['narn-privateer-lshon-pulse-v1-2e-rp2',150,63],['narn-dtarn-plasma-v4-2e-v4',175,80],['narn-dtarn-escort-v4-2e-v4',200,85],['narn-dtarn-pulse-v4-2e-v4',225,81],['narn-dtarn-attack-v4-2e-v4',225,85]]){
  const h=read(id);assert.equal(hullProfile(id),null);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(h.combatPoints,cp);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.weaponMounts.length,3);
  assert.equal(h.scs.systems.length,7);assert.equal(h.sourceMechanics.length,4);
  assert.ok(h.scs.systems.some(s=>s.kind==='control'));assert.ok(h.scs.systems.some(s=>s.kind==='drive'));assert.ok(!h.scs.systems.some(s=>['engine','sensor','thruster','command'].includes(s.kind)));
  for(const c of Object.values(h.hitCharts))assert.deepEqual(c,h.hitCharts.primary);
  assert.equal(h.verification.implementationPlan.status,'blocked');
 }
});
