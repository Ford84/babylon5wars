import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import hull from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {constellationDamageMapping} from '../shared/confederation-constellation-variant-damage.mjs';
import {constellationVariantDamageSnapshot} from '../shared/confederation-constellation-variant-renderer.mjs';
import {constellationVariantShieldIndicators} from '../shared/confederation-constellation-variant-shields.mjs';

test('the historical reconstruction matches the current registered systems',()=>{
 assert.equal(hull.dataRevision,1);
 assert.equal(hull.combatPoints,1175);
 assert.equal(hull.jumpDelay,24);
 assert.equal(hull.warpDrive.delay,5);
 assert.equal(hull.warpDrive.engineIds.length,4);
 assert.equal(hull.impulseDrive.thrusterIds.length,2);
 assert.equal(Object.keys(constellationDamageMapping).length,49);
 for(const s of hull.scs.systems){
  assert.equal(constellationDamageMapping[s.id].boxes,s.boxes);
  assert.equal(constellationDamageMapping[s.id].armour,s.armour);
 }
 assert.equal(constellationVariantDamageSnapshot({}).flatMap(s=>s.cells).length,725);
 assert.equal(hull.weaponMounts.length,24);
 assert.equal(hull.shuttles,0);
});

test('historical display reads damage and shields without mutation',()=>{
 const damage={tracks:{warp_1:{marked:12}},destroyedSections:['forward'],
  regenerativeShields:{strength:{port:23}}};
 const before=structuredClone(damage);
 const snapshot=constellationVariantDamageSnapshot(damage);
 assert.equal(snapshot.find(s=>s.id==='warp_1').cells.filter(c=>c.marked).length,12);
 assert.equal(snapshot.find(s=>s.id==='phaser_0').destroyed,true);
 assert.deepEqual(constellationVariantShieldIndicators(hull,damage).find(s=>s.face==='port'),
  {face:'port',current:23,max:36});
 assert.deepEqual(damage,before);
});

test('historical artwork retains unique cell IDs',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 const svg=read('../public/images/confederation-constellation-reconstructed.svg');
 assert.equal(svg,read('../docs/historical-scs/constellation/confederation-assembled-stage8a.svg'));
 const ids=[...svg.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,725);
 assert.equal(new Set(ids).size,725);
 for(const track of Object.values(constellationDamageMapping))for(const cell of track.cells)assert.ok(ids.includes(cell));
});
