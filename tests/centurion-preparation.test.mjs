import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {prepareShip} from '../scripts/import-ship.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';

const draft=JSON.parse(readFileSync(new URL('../ship-imports/centurion/ship.json',import.meta.url)));

test('Centurion draft validates without becoming a playable hull',()=>{
 const ship=prepareShip(draft);
 assert.equal(ship.verification.valid,true);
 assert.deepEqual(ship.verification.warnings,[]);
 assert.equal(ship.selectable,false);
 assert.equal(ship.automaticCombatReady,false);
 assert.equal(HULL_PROFILES.some(h=>h.id===ship.id),false);
 assert.equal(ship.verification.damageBoxCount,485);
 assert.equal(ship.verification.systemCount,26);
});

test('Centurion preserves source-specific movement and hangar values',()=>{
 const ship=prepareShip(draft);
 assert.equal(ship.combatPoints,725);
 assert.equal(ship.sensorStrength,12);
 assert.deepEqual(ship.engineEfficiency,{power:3,thrust:1});
 assert.equal(ship.initiativeBonus,2);
 assert.deepEqual(ship.turnCost,[1,2,2,3,4,4,5,6,6,7,8,8]);
 assert.deepEqual(ship.turnDelay,[1,1,2,2,3,3,4,4,5,5,6,6]);
 assert.equal(ship.hangar.fighters,0);
 assert.equal(ship.hangar.shuttles,2);
 assert.equal(ship.hangar.shuttleThrust,4);
 assert.equal(ship.hangarRate,1);
});

test('Centurion mounts reuse approved cards and retain the seven-box matter tracks',()=>{
 const ship=prepareShip(draft);
 assert.deepEqual(ship.weapons.map(w=>[w.id,w.mounts]),[['battle-laser',3],['matter-cannon',2],['twin-array',4]]);
 assert.deepEqual(ship.weaponMounts.map(m=>m.mountNumber),[1,2,3,4,5,6,7,8,9]);
 for(const m of ship.weaponMounts.filter(m=>m.weaponId==='matter-cannon')){
  assert.equal(m.damageBoxes,7);
  assert.equal(m.armour,4);
 }
 assert.deepEqual(ship.weaponMounts.map(m=>m.arc.coverageDegrees),[120,120,120,120,120,240,240,240,240]);
});

test('Centurion GLB retains embedded textures and uses the simulator map scale and facing',()=>{
 const glb=gunzipSync(readFileSync(new URL('../ship-imports/centurion/centauri-centurion-painted.glb.gz',import.meta.url)));
 assert.equal(glb.toString('ascii',0,4),'glTF');
 assert.equal(glb.readUInt32LE(8),glb.length);
 const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 const transform=model.nodes[0];
 assert.deepEqual(transform.rotation,[0,1,0,0]);
 const position=model.accessors[model.meshes[0].primitives[0].attributes.POSITION];
 const extent=Math.max(...position.max.map((v,i)=>v-position.min[i]));
 assert.ok(Math.abs(extent*transform.scale[0]-20)<1e-8);
 assert.equal(model.images.length,2);
 for(const image of model.images){assert.equal(image.mimeType,'image/png');assert.equal(typeof image.bufferView,'number');assert.equal(image.uri,undefined);}
 const material=model.materials[0].pbrMetallicRoughness;
 assert.equal(material.baseColorTexture.index,0);
 assert.equal(material.metallicRoughnessTexture.index,1);
 assert.equal(model.extras.centurionPreparation.sourceSha256,'e582c42ee51d73e26520fe7f2ce3365fa63287072b78cca9149ab17432f14e3d');
});
