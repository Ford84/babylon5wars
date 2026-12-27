import test from 'node:test';
import assert from 'node:assert/strict';
import {DRAZI_OSAT_SOURCE as records} from '../shared/drazi-osat-source.mjs';

test('Drazi satellite source variants retain their distinct printed specifications',()=>{
 assert.deepEqual(Object.keys(records),['dudroma-a','dudroma-b','dudroma-c','shodroma']);
 assert.deepEqual(Object.values(records).map(r=>[r.year,r.points,r.quantity]),[[1938,165,4],[1998,175,4],[2019,170,4],[2226,300,4]]);
 for(const r of Object.values(records)){
  assert.match(r.sha256,/^[a-f0-9]{64}$/);
  assert.equal(r.weapons.reduce((n,w)=>n+w.mounts,0),r===records['dudroma-a']||r===records['dudroma-b']?4:3);
  assert.equal(r.weapons.at(-1).name,'Standard Particle Beam');
  assert.equal(r.weapons.at(-1).mounts,2);
 }
});
test('Dudroma A and B use different main weapons and plasma degrades with range',()=>{
 assert.equal(records['dudroma-a'].weapons[0].name,'Particle Cannon');
 const plasma=records['dudroma-b'].weapons[0];
 assert.equal(plasma.name,'Heavy Plasma Cannon');
 assert.deepEqual(plasma.damagePerRange,[-1,2]);
});
