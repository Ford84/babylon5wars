import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compressedTacticalChoices} from '../shared/gpu-models.mjs';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {profileModel} from '../scripts/profile-models.mjs';
test('compressed tactical selection preserves source and falls back from GPU to mesh to reduced',()=>{
 const m={id:'hull',url:'/models/tactical/a.glb.gz',sourceUrl:'/models/a.glb.gz',format:'glb-gzip',mapSize:14,mapRotation:[0,0,0]};
 const variants={[m.url]:{gpu:{url:'/models/compressed/gpu/a.glb.gz'},mesh:{url:'/models/compressed/mesh/a.glb.gz'}}};
 assert.deepEqual(compressedTacticalChoices(m,{variants}),[{...m,url:variants[m.url].gpu.url,ktx2:true},{...m,url:variants[m.url].mesh.url},m]);
 assert.deepEqual(compressedTacticalChoices(m,{gpu:false,variants}),[{...m,url:variants[m.url].mesh.url},m]);
 const original={...m,url:m.sourceUrl,sourceUrl:undefined};assert.deepEqual(compressedTacticalChoices(original,{variants}),[original]);
});
test('promoted compressed assets preserve reviewed triangle counts and exact source fingerprints',()=>{
 const bytes=url=>readFileSync(new URL('../public'+url,import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex');
 for(const [source,entry] of Object.entries(GPU_VARIANTS)){
  const reviewed=Object.values(TACTICAL_VARIANTS).find(v=>v.url===source);assert.ok(reviewed);
  const original=bytes(source);assert.equal(hash(original),reviewed.candidateSha256);
  assert.ok(entry.mesh);
  for(const v of [entry.mesh,entry.gpu].filter(Boolean)){
   assert.ok(v.url.startsWith('/models/compressed/'));const b=bytes(v.url);
   assert.equal(hash(b),v.sha256);assert.equal(v.sourceSha256,reviewed.candidateSha256);
   assert.equal(profileModel(b,'glb-gzip').triangles,reviewed.candidateTriangles);
  }
 }
});
