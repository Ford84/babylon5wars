import test from 'node:test';
import assert from 'node:assert/strict';
import hull from '../shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs';
import { placementRecord } from '../scripts/scs-catalogue/placement-source.mjs';

test('placement evidence uses reviewed mount arcs and sections',()=>{
 const systems=[{id:'w_01',kind:'weapon',section:'forward'}];
 assert.deepEqual(placementRecord(hull,systems,'w_01').arc,{start:300,end:60,coverageDegrees:120});
 assert.equal(placementRecord(hull,systems,'w_01').section,'forward');
 assert.throws(()=>placementRecord(hull,systems,'missing'),/No matching weapon/);
 const unverified={weaponMounts:[{id:'w_01',section:'aft',arc:{start:0,end:90,coverageDegrees:90}}]};
 assert.equal(placementRecord(unverified,systems,'w_01').arc,null);
});
