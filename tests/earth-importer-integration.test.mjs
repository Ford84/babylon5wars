import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {developmentPlan} from '../scripts/ship-development.mjs';
import {shipBallisticProfile} from '../shared/ballistic-profiles.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {SHIP_MISSILE_RACKS,purchaseMissileMagazine} from '../shared/ship-missile-technology.mjs';
const source=id=>JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.json',import.meta.url),'utf8'));
const existing=h=>HULL_PROFILES.filter(x=>x.id!==h.id);
const report=h=>shipCapabilityReport(h,{existing:existing(h)});
const hermes=()=>source('earth-hermes-v2-2e-sf');
test('four previously reviewed Earth Alliance hull records satisfy the current importer without changing approvals',()=>{
 for(const id of ['earth-artemis-v2-2e-sf','earth-hermes-v2-2e-sf','earth-olympus-v3-2e-sf','earth-tethys-v2-2e-sf']){
  const h=source(id);assert.deepEqual(report(h).activation.blockers,[],id);
  const prepared=prepareShip(h,existing(h));assert.equal(prepared.selectable,false);assert.equal(prepared.automaticCombatReady,false);
  assert.equal(HULL_PROFILES.find(x=>x.id===id).selectable,true);
 }
});
test('canonical EA magazine declaration uses identical printed cells and rejects malformed capacity or overlapping tracks',()=>{
 const h=hermes(),r=h.sourceMechanics.find(x=>x.id==='class-s-missile-magazine');
 h.missileMagazines=r.printedData.magazines.map(x=>({mountId:x.mountId,capacity:x.capacity,rectangles:x.damageBoxes}));
 r.id='ship-missile-magazines';delete r.printedData;
 assert.deepEqual(report(h).activation.blockers,[]);assert.equal(developmentPlan(h,{existing:existing(h)}).status,'ready-for-registration');
 const bad=structuredClone(h);bad.missileMagazines[0].rectangles.pop();assert.ok(report(bad).activation.blockers.some(x=>/magazine/i.test(x.path)));
 const overlap=structuredClone(h);overlap.missileMagazines[1].rectangles[0].rect=overlap.missileMagazines[0].rectangles[0].rect;assert.ok(report(overlap).activation.blockers.some(x=>/magazine/i.test(x.path)));
});
test('reviewed Class-LH rack remains implemented while unknown source rules stay blocked',()=>{
 const rack=shipBallisticProfile('class-lh-missile-rack');
 assert.ok(rack);assert.ok(WEAPON_CATALOG['class-lh-missile-rack']);
 assert.deepEqual([rack.capacity,rack.armingTurns,rack.maximumLaunchRange,rack.maximumTravelRange],[20,1,30,70]);
 assert.equal(SHIP_MISSILE_RACKS['class-lh-missile-rack'].criticalMin,20);
 assert.deepEqual(purchaseMissileMagazine('class-lh-missile-rack',{B:20},{executableOnly:true}),{counts:{B:20},stored:20,points:0});
 const h=hermes();h.sourceMechanics.push({id:'unreviewed-class-lhh-rack-exception',kind:'weapon',description:'Pending source rule',sourceReference:'Test of the existing gate'});
 assert.ok(report(h).activation.blockers.some(x=>x.path==='sourceMechanics.unreviewed-class-lhh-rack-exception'));
 assert.equal(developmentPlan(h,{existing:existing(h)}).status,'blocked');
 assert.throws(()=>prepareShip(h,existing(h)),/Unsupported source mechanics/);
});
