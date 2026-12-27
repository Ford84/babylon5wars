import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {hullModel} from '../shared/ship-assets.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import imports from '../shared/model-imports.json' with {type:'json'};

const ships=[
 ['tfs-blockade-runner-v1-2e-rpp','tfs-blockade-runner','/images/tfs-blockade-runner-v1-schematic.svg'],
 ['tfs-system-monitor-v2-2e-sf2','tfs-system-monitor','/images/tfs-system-monitor-v2-schematic.svg']
];
test('Tirrith textured hulls retain their own live SCS associations',()=>{
 for(const [id,slug,scs] of ships){
  const hull=hullProfile(id), model=hullModel(id),url='/models/ships/'+slug+'-textured.glb.gz';
  assert.equal(hull.scsImage,scs);
  for(const path of [scs,scs.replace(/-v\d+-schematic\.svg$/,'-live.svg')])
   assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
  assert.equal(hull.modelDeferred,false);
  assert.equal(model.id,id);assert.equal(model.url,url);assert.equal(model.format,'glb-gzip');
  const compressed=readFileSync(new URL('../public'+url,import.meta.url));
  assert.equal(createHash('sha256').update(compressed).digest('hex'),imports.imports[url].sourceSha256);
  const glb=gunzipSync(compressed);
  assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  assert.equal(createHash('sha256').update(glb).digest('hex'),imports.imports[url].inputSha256);
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.ok(json.meshes.some(m=>m.primitives.some(p=>p.attributes.COLOR_0!==undefined)));
 }
});
