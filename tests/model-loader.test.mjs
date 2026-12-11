import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync,gzipSync} from 'node:zlib';
import {decodeCompressedGlb} from '../src/model-loaders.js';
const model=await readFile(new URL('../public/models/ships/centauri-kendari-ventrus.glb.gz',import.meta.url));
const decoded=gunzipSync(model);
test('model loader decodes opaque compressed GLB assets exactly once',async()=>{
 const bytes=await decodeCompressedGlb(new Response(model));
 assert.deepEqual(Buffer.from(bytes),decoded);
});
test('model loader accepts HTTP-decoded GLB even when gzip response header remains',async()=>{
 const bytes=await decodeCompressedGlb(new Response(decoded,{headers:{'Content-Encoding':'gzip'}}));
 assert.deepEqual(Buffer.from(bytes),decoded);
});
test('model loader accepts raw GLB with no content encoding',async()=>{
 assert.deepEqual(Buffer.from(await decodeCompressedGlb(new Response(decoded))),decoded);
});
test('model loader rejects HTML fallback, non-GLB gzip and malformed gzip payloads',async()=>{
 for(const data of ['<html>Missing model</html>',gzipSync('not a glb'),Uint8Array.of(0x1f,0x8b,0x00)])await assert.rejects(decodeCompressedGlb(new Response(data)));
});

import {Group,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import {selectModelScene} from '../src/model-loaders.js';
import {disposeModelResources} from '../src/model-lease-cache.mjs';
test('multi-scene asset retains catalogue order, shared resources, and normal default-scene behaviour',()=>{
 const geometry=new BoxGeometry(),material=new MeshBasicMaterial(),scenes=Array.from({length:10},()=>{const g=new Group();g.add(new Mesh(geometry,material));return g;});
 const gltf={scene:scenes[0],scenes};assert.equal(selectModelScene(gltf),scenes[0]);
 const library=selectModelScene(gltf,true);assert.deepEqual(library.children,scenes);assert.equal(library.children[9].clone(true).children[0].geometry,geometry);
 let disposals=0;geometry.addEventListener('dispose',()=>disposals++);disposeModelResources(library);assert.equal(disposals,1);
});

test('GLTF scene selection retains embedded animation clips without changing scene-library semantics',()=>{
 const scene=new Group(),clip={name:'Spin',duration:10};
 assert.equal(selectModelScene({scene,animations:[clip]}),scene);
 assert.deepEqual(scene.animations,[clip]);
 assert.deepEqual(selectModelScene({scene}).animations,[]);
});
