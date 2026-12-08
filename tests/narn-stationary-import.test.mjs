import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
const read=id=>JSON.parse(readFileSync('ship-imports-pending/'+id+'/ship.json','utf8'));
test('Batch 13 stationary records retain physical systems, exact weighted source geometry and independently reviewed runtime activation',()=>{
 for(const [key,cp,physical,damage,mounts,bays,reactors] of [['jadul',1500,671,878,21,3,4],['jastat',5000,1160,1448,47,5,6]]){
  const id='narn-'+key+'-v2-2e-sf',h=read(id),runtime=hullProfile(id);assert.ok(runtime?.selectable&&runtime?.automaticCombatReady,id);assert.equal(runtime.activationEvidence?.approvalMode,'source-reviewed',id);assert.equal(runtime.damageDiagram.totalBoxes,physical,id);assert.equal(runtime.weaponMounts.length,mounts,id);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(h.combatPoints,cp);assert.equal(h.damageDiagram.totalBoxes,physical);assert.equal(h.weaponMounts.length,mounts);
  assert.equal(h.scs.systems.filter(s=>s.kind==='reactor').length,reactors);assert.equal(h.scs.systems.filter(s=>s.kind==='hangar').length,bays);
  assert.equal(h.scs.systems.some(s=>s.kind==='engine'),false);assert.equal(h.verification.implementationPlan.status,'blocked');
  const meta=h.sourceMechanics.find(m=>m.id==='base-megabox-damage')?.printedData;
  if(bays){assert.equal(meta.damagePoints,damage);const ids=Object.values(meta.megaboxIdsBySystem).flat();assert.equal(physical+ids.length*9,damage);
    for(const id of ids){const cell=h.scs.systems.flatMap(s=>s.damageBoxes).find(c=>c.id===id);assert.ok(cell.rect[2]-cell.rect[0]>13);}
    assert.equal(h.hangar.fighters,bays*6);assert.equal(h.hangar.shuttles,bays);assert.equal(h.hangar.bays.length,bays);
  }else{assert.equal(h.initiativeBonus,12);assert.equal(h.scs.systems.some(s=>s.kind==='command'),false);assert.equal(h.scs.systems.find(s=>s.id==='pivot_thruster').boxes,6);assert.ok(h.sourceMechanics.some(m=>m.id==='osat-pivot'));}
 }
});
