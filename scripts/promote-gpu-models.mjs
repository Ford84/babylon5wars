// Promote only reviewed independent mesh and combined GPU+mesh candidates.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {profileModel} from './profile-models.mjs';
const root=process.argv[2];assert.ok(root);
const hash=b=>createHash('sha256').update(b).digest('hex');
const variants={};
async function promote(row,dir,kind){
 const source=row.sourceUrl,reviewed=Object.values(TACTICAL_VARIANTS).find(v=>v.url===source);
 assert.ok(reviewed&&row.browserPassed&&row.status==='candidate');
 assert.ok(row.views.length===3&&row.views.every(v=>v.silhouetteIoU>=.97&&v.meanRgbDifference<=.04));
 assert.equal(row.sourceSha256,reviewed.candidateSha256);
 const original=await readFile(resolve('public',source.slice(1)));assert.equal(hash(original),row.sourceSha256);
 const relative=source.slice('/models/tactical/'.length);assert.match(relative,/^(fighters|mograth|ships|shuttle|vorchan)\/[a-z0-9-]+\.glb\.gz$/);
 const data=await readFile(resolve(dir,'models',row.kind,relative));
 assert.equal(hash(data),row.candidateSha256);assert.equal(data.length,row.candidateBytes);
 assert.equal(profileModel(data,'glb-gzip').triangles,reviewed.candidateTriangles);
 assert.ok(data.length<25*1024*1024,'Cloudflare single-asset limit');
 if(kind==='mesh')assert.ok(data.length<original.length);
 else assert.ok(row.gpuCompressed&&row.textureFootprint.candidate.every(t=>t.compressed&&t.mipBytes>0));
 const url='/models/compressed/'+kind+'/'+relative,target=resolve('public',url.slice(1));
 await mkdir(dirname(target),{recursive:true});await writeFile(target,data);
 const entry=variants[source]??={};assert.ok(!entry[kind]);
 entry[kind]={url,sha256:row.candidateSha256,sourceSha256:row.sourceSha256,triangles:row.triangles,bytes:data.length,reviewRun:kind==='mesh'?47512874286:47513311766};
}
for(let shard=0;shard<4;shard++){
 const independent=JSON.parse(await readFile(resolve(root,'gpu-comparisons-'+shard,'report.json'),'utf8'));
 const combined=JSON.parse(await readFile(resolve(root,'combined-comparisons-'+shard,'report.json'),'utf8'));
 // GitHub pull_request CI runs the synthetic merge revision, not the head SHA.
 assert.equal(independent.commit,'c3ceca2dc4989d18bd904c6fc06c3fd8991f58ce');
 assert.equal(combined.commit,'5d82cdd09a0fe2127f0978bc31f7cbc3f2ab370d');
 assert.equal(independent.shard,shard);assert.equal(combined.shard,shard);
 for(const row of independent.reports.filter(r=>r.kind==='mesh'&&r.browserPassed))await promote(row,resolve(root,'gpu-candidates-'+shard),'mesh');
 for(const row of combined.reports.filter(r=>r.kind==='combined'&&r.browserPassed&&r.gpuCompressed))await promote(row,resolve(root,'combined-candidates-'+shard),'gpu');
}
assert.deepEqual(Object.keys(variants).sort(),Object.values(TACTICAL_VARIANTS).map(v=>v.url).sort());
assert.equal(Object.values(variants).filter(v=>v.mesh).length,23);
assert.equal(Object.values(variants).filter(v=>v.gpu).length,21);
await writeFile('shared/gpu-variant-manifest.mjs','// Browser-verified mesh and combined GPU variants. Full-quality originals untouched.\nexport const GPU_VARIANTS=Object.freeze('+JSON.stringify(Object.fromEntries(Object.entries(variants).sort(([a],[b])=>a.localeCompare(b))),null,2)+');\n');
console.log('PROMOTED 23 mesh-only and 21 combined GPU+mesh tactical assets');
