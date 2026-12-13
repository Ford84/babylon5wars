import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {prepareEarthMaterials,earthTextureCacheSize,earthTextureTier,earthRoughness,describeEarthAtmosphere,EARTH_MATERIAL_CAPTURE as C} from '../src/earth-sketchfab-materials.js';
function fixture(split=false){
 const root=new THREE.Group(),surfacePart=new THREE.Group(),atmospherePart=new THREE.Group(),mats={},meshes={};
 if(split)root.add(surfacePart,atmospherePart);
 for(const role of ['outer','inner','clouds','surface']){
  const m=new THREE.MeshPhysicalMaterial();m.name=C[role].name;m.map=new THREE.Texture();
  if(role==='surface')m.roughnessMap=new THREE.Texture();
  if(role==='clouds')m.map.offset.x=-0.28;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),m);
  (split?(role==='surface'?surfacePart:atmospherePart):root).add(mesh);mats[role]=m;meshes[role]=mesh;
 }
 return {root,mats,meshes};
}
const loader={async loadAsync(){return new THREE.Texture();}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('tier and gloss mapping',()=>{assert.equal(earthTextureTier({quality:'ultra'}),8);assert.equal(earthTextureTier('high'),2);near(earthRoughness(.8),1-.8*C.surface.glossiness);assert.throws(()=>earthTextureTier(3));});
for(const k of [1,2,4,8])test('Earth materials and immutable source geometry, '+k+'K',async()=>{
 const {root,mats,meshes}=fixture(k===8),copy=root.clone(true),loaded=[],resources=await prepareEarthMaterials(copy,k,{worldRadius:10,loader:{async loadAsync(url){loaded.push(url);return new THREE.Texture();}}});
 try{
  const byRole={};copy.traverse(n=>{if(n.isMesh)for(const role of Object.keys(mats))if(n.material.name===mats[role].name)byRole[role]=n;});
  const {outer,inner,clouds:cloud,surface}=Object.fromEntries(Object.entries(byRole).map(([role,n])=>[role,n.material]));
  for(const m of [outer,inner,cloud]){assert.equal(m.blending,THREE.CustomBlending);assert.equal(m.blendDst,THREE.OneFactor);assert.equal(m.side,THREE.FrontSide);assert.equal(m.depthWrite,false);}
  near(outer.opacity,C.outer.opacity);near(outer.alphaTest,C.outer.mask);near(inner.color.b,C.inner.rgb[2]*C.inner.albedo);
  near(cloud.alphaMap.offset.x,C.clouds.opacityOffset);assert.equal(cloud.alphaMap.source,mats.clouds.map.source);near(mats.clouds.map.offset.x,-.28);
  near(surface.bumpScale,C.surface.bump);assert.equal(surface.roughnessMap,mats.surface.roughnessMap);assert.equal(mats.surface.bumpMap,null);
  for(const role of Object.keys(meshes))assert.equal(byRole[role].geometry,meshes[role].geometry);
  assert.equal(describeEarthAtmosphere(copy).shells,2);assert.ok(loaded.some(url=>url.endsWith('bump-'+k+'k.jpg')));
  const shader={fragmentShader:'#include <roughnessmap_fragment>'};surface.onBeforeCompile(shader);assert.match(shader.fragmentShader,/0\.6050085778189486/);
 }finally{resources.forEach(r=>r.dispose());}assert.equal(earthTextureCacheSize(),0);
});
test('shared leases survive disposal of one planet',async()=>{
 let loads=0;const l={async loadAsync(){loads++;return new THREE.Texture();}};
 const a=fixture(),b=fixture();const ra=await prepareEarthMaterials(a.root,2,{worldRadius:4,loader:l});const rb=await prepareEarthMaterials(b.root,2,{worldRadius:7,loader:l});
 try{assert.equal(loads,3);assert.equal(a.meshes.surface.material.bumpMap,b.meshes.surface.material.bumpMap);ra.forEach(r=>r.dispose());assert.equal(earthTextureCacheSize(),3);}finally{ra.forEach(r=>r.dispose());rb.forEach(r=>r.dispose());}assert.equal(earthTextureCacheSize(),0);
});
test('failed texture load releases cache and leaves materials unchanged',async()=>{
 const {root,mats,meshes}=fixture();let loads=0;await assert.rejects(prepareEarthMaterials(root,1,{worldRadius:10,loader:{async loadAsync(){if(++loads===2)throw Error('load failed');return new THREE.Texture();}}}),/load failed/);
 assert.equal(earthTextureCacheSize(),0);assert.equal(meshes.outer.material,mats.outer);
});
test('incomplete split planet is rejected before loading textures',async()=>{
 const {root,meshes}=fixture(true);meshes.inner.removeFromParent();await assert.rejects(prepareEarthMaterials(root,8,{worldRadius:10,loader:{async loadAsync(){throw Error('unexpected texture request');}}}),/Earth material missing: inner/);
 assert.equal(earthTextureCacheSize(),0);
});

test('all six committed Earth scalar textures match the original-derived manifest',async()=>{
 const base=new URL('../public/models/terrain/earth-materials/',import.meta.url);
 const {textures}=JSON.parse(await readFile(new URL('manifest.json',base),'utf8'));
 assert.deepEqual(Object.keys(textures).sort(),['bump-1k.jpg','bump-2k.jpg','bump-4k.jpg','bump-8k.jpg','inner-alpha.png','outer-alpha.png']);
 for(const [name,expected] of Object.entries(textures)){
  const bytes=await readFile(new URL(name,base));
  assert.equal(bytes.length,expected.bytes,name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected.sha256,name);
 }
});
