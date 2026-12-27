import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {shipRaceId} from '../shared/ship-races.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {validateSatelliteDeployment} from '../shared/orbital-satellite.mjs';
import {DRAZI_OSAT_LAYOUT} from '../shared/drazi-osat-layout.mjs';
import {reviewedDraziOsatSource} from '../shared/drazi-osat-profile.mjs';
const cases=[
 ['dudroma-a','drazi-dudroma-a-v2-2e-s8',68,'particle-cannon',4],
 ['dudroma-b','drazi-dudroma-b-v2-2e-s8',68,'heavy-plasma-cannon',4],
 ['dudroma-c','drazi-dudroma-c-v1-2e-s8',68,'particle-hammer',3],
 ['shodroma','drazi-shodroma-v2-2e-sf',82,'heavy-particle-cannon',3]
];
for(const [key,id,boxes,main,mountCount] of cases)test('Drazi OSAT catalogue and source layout '+key,()=>{
 const h=getBuiltinShip(id),layout=DRAZI_OSAT_LAYOUT[key];
 assert.ok(h?.selectable&&h.automaticCombatReady&&reviewedDraziOsatSource(h));
 assert.equal(shipRaceId(h),'drazi');
 assert.equal(h.source.sha256,layout.sourceSha256);
 assert.equal(h.damageDiagram.totalBoxes,boxes);
 assert.equal(h.weaponMounts.length,mountCount);
 assert.equal(h.weapons[0].id,main);
 assert.equal(h.weapons.at(-1).id,'standard-particle-beam');
 for(const system of h.scs.systems){
  const source=layout.systems.find(s=>s.id===system.id);
  assert.equal(system.boxes,source.boxes);
  assert.deepEqual(system.damageBoxes,source.damageBoxes);
 }
 assert.deepEqual(validateShipRecord(h).issues,[]);
 assert.doesNotThrow(()=>validateSatelliteDeployment(h,0,'open-space','Tirrith Free State'));
 assert.throws(()=>validateSatelliteDeployment(h,1,'open-space','Tirrith Free State'));
 assert.equal(reviewedDraziOsatSource({...h,source:{sha256:'0'.repeat(64)}}),false);
});
