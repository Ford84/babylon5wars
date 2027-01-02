import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registered from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {matchesRegisteredConfederationConstellation as matches} from '../scripts/confederation-constellation-review.mjs';

const source=JSON.parse(readFileSync(new URL('../ship-imports/confederation-constellation-v1-2e-st/ship.json',import.meta.url)));

test('the source bundle and registered hull share the reviewed mechanical record',()=>{
 assert.equal(matches(source),true);
 assert.equal(matches(registered),true);
 assert.equal(registered.scs.systems.length,49);
 assert.equal(registered.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),725);
 assert.equal(registered.weaponMounts.length,24);
 assert.deepEqual([registered.hangar.shuttles,registered.shuttles,registered.hangarRate],[0,0,6]);
 assert.equal(registered.selectable,false);
 assert.equal(registered.automaticCombatReady,false);
});

test('isolated rules fixtures derive their systems and installations from the registered hull',()=>{
 const fixture=constellationTestHull();
 for(const field of ['scs','weaponMounts','hitCharts','hitLocationOverrides','hangar',
  'impulseDrive','warpDrive','regenerativeShields','confederationRules','turnCost','turnDelay']){
  assert.deepEqual(fixture[field],registered[field],field);
 }
 assert.equal(fixture.id,'custom-test:confederation-constellation');
 assert.equal(fixture.selectable,false);
 assert.equal(fixture.automaticCombatReady,false);
 fixture.scs.systems[0].damageBoxes[0].rect[0]++;
 assert.notDeepEqual(fixture.scs,registered.scs);
 assert.deepEqual(constellationTestHull().scs,registered.scs);
});

test('the capability guard rejects changes to the registered installation',()=>{
 const mutations=[
  h=>h.id='other-hull',
  h=>h.source.sha256='0'.repeat(64),
  h=>h.dataRevision++,
  h=>h.combatPoints++,
  h=>h.hangar.shuttles=6,
  h=>h.scs.systems[0].damageBoxes[0].rect[0]++,
  h=>h.weaponMounts[0].arc.start++,
  h=>h.weapons[0].mounts++,
  h=>h.hitLocationOverrides.primary.tractor=[],
  h=>h.warpDrive.delay++,
  h=>h.regenerativeShields.absorption++,
  h=>h.confederationRules.interceptorWebRating++
 ];
 for(const mutate of mutations){
  const changed=structuredClone(source);
  mutate(changed);
  assert.equal(matches(changed),false,mutate.toString());
 }
 assert.equal(matches(constellationTestHull()),false);
});
