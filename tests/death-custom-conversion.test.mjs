import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEATH_FOUR_HORSEMEN as death} from '../shared/death-four-horsemen.mjs';
import {isReleasedCustomConversion} from '../shared/reviewed-custom-conversions.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {customGeometryDigestIssues} from '../scripts/custom-geometry-digest.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';

test('Death is registered as a selectable custom conversion with N/A points',()=>{
 assert.equal(HULL_PROFILES.filter(h=>h.id===death.id).length,1);
 assert.equal(death.source.classification,'custom');
 assert.equal(death.combatPoints,0);
 assert.equal(death.customRefit.pointValue,'N/A');
 assert.equal(death.selectable,true);
 assert.equal(death.automaticCombatReady,true);
 assert.equal(gateImportedActivation(death).selectable,true);
});
test('Death geometry and expanded weapon profiles validate',()=>{
 assert.deepEqual(customGeometryDigestIssues(death),[]);
 const result=validateShipRecord(death);
 assert.equal(result.valid,true,JSON.stringify(result.issues));
 assert.equal(result.systemCount,39);
 assert.equal(result.damageBoxCount,540);
 assert.equal(result.mountCount,20);
});
test('Other drafts and modified geometry are not released',()=>{
 const other=structuredClone(death);other.id='unreleased-custom-ship';
 assert.equal(isReleasedCustomConversion(other),false);
 assert.equal(gateImportedActivation(other).selectable,false);
 const changed=structuredClone(death);changed.weaponMounts[0].arc.start+=1;
 assert.ok(customGeometryDigestIssues(changed).some(i=>i.path==='geometryProvenance.mountDigest'));
});
test('Both Death sheets are present',()=>{
 for(const path of ['death-four-horsemen-arc-v1-live.svg','death-four-horsemen-arc-v1-schematic.svg']){
  const svg=readFileSync(new URL('../public/images/'+path,import.meta.url),'utf8');
  assert.ok(svg.includes('<svg ') && svg.includes('viewBox="0 0 612 792"'));
 }
});
