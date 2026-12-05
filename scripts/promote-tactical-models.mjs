// Explicit promotion from the already-reviewed second-pass CI run.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {profileModel} from './profile-models.mjs';
const [models,comparisons]=process.argv.slice(2);assert.ok(models&&comparisons);
const visual=JSON.parse(await readFile(resolve(comparisons,'report.json'),'utf8'));
const structural=JSON.parse(await readFile(resolve(models,'report.json'),'utf8'));
assert.equal(visual.commit,structural.commit);
const approved=visual.reports.filter(r=>r.status==='candidate'&&r.browserPassed===true);
assert.equal(approved.length,16,'Expected the 16 previously verified second-pass models');
const hash=b=>createHash('sha256').update(b).digest('hex');
const variants={};
for(const row of approved.sort((a,b)=>a.sourceUrl.localeCompare(b.sourceUrl))){
 const source=row.sourceUrl,relative=source.slice('/models/'.length);
 assert.match(source,/^\/models\/(fighters|mograth|ships|shuttle|vorchan)\/[a-z0-9-]+\.glb\.gz$/);
 assert.equal(row.candidateUrl,'/models/tactical/'+relative);
 assert.ok(row.boundsVerified&&row.texturesByteIdentical&&row.materialsVerified);
 assert.ok(row.views.length===3&&row.views.every(v=>v.silhouetteIoU>=.94&&v.meanRgbDifference<=.12));
 const original=structural.reports.find(x=>x.sourceUrl===source);
 assert.equal(original?.candidateSha256,row.candidateSha256);
 assert.equal(original?.sourceSha256,row.sourceSha256);
 const old=await readFile(resolve('public',source.slice(1)));
 const reduced=await readFile(resolve(models,'models',relative));
 assert.equal(hash(old),row.sourceSha256,'Source changed: '+source);
 assert.equal(hash(reduced),row.candidateSha256,'Candidate changed: '+source);
 assert.equal(profileModel(old,'glb-gzip').triangles,row.originalTriangles);
 assert.equal(profileModel(reduced,'glb-gzip').triangles,row.candidateTriangles);
 assert.ok(row.candidateTriangles<row.originalTriangles&&reduced.length<old.length);
 const target=resolve('public',row.candidateUrl.slice(1));
 await mkdir(dirname(target),{recursive:true});await writeFile(target,reduced);
 variants[source]={url:row.candidateUrl,sourceSha256:row.sourceSha256,candidateSha256:row.candidateSha256,originalTriangles:row.originalTriangles,candidateTriangles:row.candidateTriangles,reviewRun:47508762178};
}
await writeFile('shared/tactical-variant-manifest.mjs','// Verified second-pass tactical variants; original model paths remain authoritative.\nexport const TACTICAL_VARIANTS=Object.freeze('+JSON.stringify(variants,null,2)+');\n');
console.log('PROMOTED '+Object.keys(variants).length+' source-hash-matched tactical assets');
