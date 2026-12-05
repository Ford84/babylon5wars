// Explicit promotion from the already-reviewed second-pass CI run.
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {profileModel} from './profile-models.mjs';
const args=process.argv.slice(2);assert.equal(args.length,4,'Supply both verified artifact pairs');
const variants={};
for(const [models,comparisons,expected,reviewRun] of [[args[0],args[1],16,47508762178],[args[2],args[3],7,47511824899]]){
const visual=JSON.parse(await readFile(resolve(comparisons,'report.json'),'utf8'));
const structural=JSON.parse(await readFile(resolve(models,'report.json'),'utf8'));
assert.equal(visual.commit,structural.commit);
const approved=visual.reports.filter(r=>r.status==='candidate'&&r.browserPassed===true);
assert.equal(approved.length,expected,'Incomplete verified candidate batch');
const hash=b=>createHash('sha256').update(b).digest('hex');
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
 assert.ok(!Object.hasOwn(variants,source),'Duplicate source in approval reports');
 variants[source]={url:row.candidateUrl,sourceSha256:row.sourceSha256,candidateSha256:row.candidateSha256,originalTriangles:row.originalTriangles,candidateTriangles:row.candidateTriangles,reviewRun};
}
}
async function sources(dir){const list=[];for(const e of await readdir(dir,{withFileTypes:true})){if(['tactical','compressed','gpu-candidates'].includes(e.name))continue;const p=dir+'/'+e.name;if(e.isDirectory())list.push(...await sources(p));else if(p.endsWith('.glb.gz'))list.push(p.slice('public'.length));}return list;}
const expected=(await sources('public/models')).filter(url=>url!=='/models/shuttle/centauri-scion-breaching-pod.glb.gz').sort();
assert.deepEqual(Object.keys(variants).sort(),expected,'Incomplete source model coverage');
await writeFile('shared/tactical-variant-manifest.mjs','// Verified second- and third-pass tactical variants; original model paths remain authoritative.\nexport const TACTICAL_VARIANTS=Object.freeze('+JSON.stringify(variants,null,2)+');\n');
console.log('PROMOTED '+Object.keys(variants).length+' source-hash-matched tactical assets');
