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
 assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf']);
});
test('TLaca registered with original independent cargo and fighter bays',()=>{
  const id='narn-privateer-tlaca-v1-2e-rp2',h=hullProfile(id);
  const source=JSON.parse(readFileSync('ship-imports/'+id+'/ship.source.json','utf8'));
  assert.ok(h?.selectable&&h.automaticCombatReady);assert.ok(validateShipRecord(h).valid);
  assert.equal(h.damageDiagram.totalBoxes,151);assert.equal(h.hangar.fighters,12);assert.equal(h.hangar.shuttles,0);assert.equal(h.hangar.cargoFlyers,1);
  assert.deepEqual(h.hangar.bays.map(b=>[b.capacity,b.launchRate]),[[1,1],[12,6]]);
  assert.deepEqual(h.scs.systems,source.scs.systems);
  assert.deepEqual(h.scs.cargoFlyerTracks[0].damageBoxes,source.smallCraftDamageTracks.ordinaryShuttles[0]);
  assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:10,libraryId:id}).candidates,['hangar']);
  assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:7,libraryId:id}).candidates,['hangar_pod']);
});
test('Six gunboat configurations are registered with combined systems',()=>{
 for(const [id,cp,boxes] of [['narn-privateer-lshon-v1-2e-rp2',120,58],['narn-privateer-lshon-pulse-v1-2e-rp2',150,63],['narn-dtarn-plasma-v4-2e-v4',175,80],['narn-dtarn-escort-v4-2e-v4',200,85],['narn-dtarn-pulse-v4-2e-v4',225,81],['narn-dtarn-attack-v4-2e-v4',225,85]]){
  const h=hullProfile(id);assert.ok(h?.selectable&&h.automaticCombatReady);assert.equal(h.combatPoints,cp);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.weaponMounts.length,3);assert.equal(h.scs.systems.length,7);assert.deepEqual(Object.keys(h.hitCharts),['primary']);assert.ok(validateShipRecord(h).valid);
 }
});
