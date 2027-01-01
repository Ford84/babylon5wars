// Test-only source review fixtures. These never certify original published SCSs.
// Real source PDFs are deliberately not distributed in the Git repository.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,access,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {serializeImportedShipIndex,importedShipPath} from '../shared/imported-ship-serialization.mjs';
import {projectImportedActivation,registryProblems} from '../shared/ship-activation-registry.mjs';
import {sourceReviewFingerprint,verifyActivation} from '../scripts/verify-ship-activation.mjs';

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const registryFiles=['shared/imported-ships.mjs','shared/ship-activations.json','shared/ship-acceptance-evidence.json'];
export async function initialiseImportRepo(root,paths=[]){
 await mkdir(resolve(root,'shared'),{recursive:true});
 // Generated SCS modules import the same decoder and type catalogue as the
 // application. Copy their dependencies into the isolated test repository.
 await mkdir(resolve(root,'assets/scs-catalogue'),{recursive:true});
 for(const path of ['shared/compact-scs.mjs','shared/scs-type-definitions.mjs',
  'assets/scs-catalogue/component-type-definitions.json'])
  await copyFile(new URL('../'+path,import.meta.url),resolve(root,path));
 await writeFile(resolve(root,registryFiles[0]),serializeImportedShipIndex(paths));
 await writeFile(resolve(root,registryFiles[1]),JSON.stringify({version:1,enabled:[]})+'\n');
 await writeFile(resolve(root,registryFiles[2]),JSON.stringify({version:1,records:{}})+'\n');
 return root;
}
export async function registrySnapshot(root){return Promise.all(registryFiles.map(p=>readFile(resolve(root,p))));}
export async function assertMissing(path){await assert.rejects(access(path),{code:'ENOENT'});}

// A small valid, uniquely identified PDF, with cross-reference offsets computed
// from its actual bytes. Deliberately synthetic: not evidence of a real review.
export function fixturePdf(id){
 assert.match(id,/^[a-z0-9-]+$/);
 const stream='BT /F1 12 Tf 30 740 Td (Synthetic transaction fixture '+id+') Tj ET\n';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'endstream'];
 let pdf='%PDF-1.4\n';const offsets=[];
 for(const [i,object] of objects.entries()){offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n';}
 const xref=Buffer.byteLength(pdf);
 pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+
  'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(pdf);
}
export async function writeFixtureReview(folder,input){
 const raw=structuredClone(input),pdf=fixturePdf(raw.id),digest=sha(pdf);
 raw.source={...raw.source,publication:'Synthetic transaction test fixture (not an official SCS)',archiveMember:'synthetic/'+raw.id+'.pdf',sha256:digest};
 raw.scs.source={...raw.source};
 raw.damageDiagram.sourceSha256=digest;
 const review={sourceSha256:digest,sourceReview:'TEST ONLY: synthetic fixture declaration for exercising importer verification and transaction handling; no published sheet review is claimed.'};
 await writeFile(resolve(folder,'ship.json'),JSON.stringify(raw));
 await writeFile(resolve(folder,'source.pdf'),pdf);
 await writeFile(resolve(folder,'source-review.json'),JSON.stringify(review));
 return {raw,pdf,review};
}
export async function assertRegisteredReview(root,folder,id,existing=[]){
 const path=resolve(root,'shared',importedShipPath(id)),definition=(await import(pathToFileURL(path).href)).default;
 const activations=JSON.parse(await readFile(resolve(root,registryFiles[1]),'utf8'));
 const reviewed=JSON.parse(await readFile(resolve(root,registryFiles[2]),'utf8'));
 const raw=JSON.parse(await readFile(resolve(folder,'ship.json'),'utf8'));
 const receipt=reviewed.records[id],review=JSON.parse(await readFile(resolve(folder,'source-review.json'),'utf8'));
 assert.equal(definition.selectable,false);assert.equal(definition.automaticCombatReady,false);
 assert.equal(definition.verification.sourceReviewed,false);assert.equal(definition.activationEvidence,undefined);
 assert.equal(activations.enabled.filter(x=>x===id).length,1);
 assert.equal(receipt.approvalMode,'source-reviewed');assert.equal(receipt.hullId,id);assert.equal(receipt.dataRevision,raw.dataRevision);
 assert.equal(receipt.sourceSha256,sha(await readFile(resolve(folder,'source.pdf'))));
 assert.equal(receipt.sourceSha256,raw.source.sha256);assert.equal(receipt.sourceReview,review.sourceReview);
 assert.equal(receipt.recordSha256,sourceReviewFingerprint(definition));
 const live=raw.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 assert.deepEqual(receipt.assets,{schematic:sha(await readFile(resolve(root,'public'+raw.scsImage))),editable:sha(await readFile(resolve(root,'public'+live)))});
 const active=projectImportedActivation(definition,{activations,reviewed});
 assert.equal(active.selectable,true);assert.equal(active.automaticCombatReady,true);assert.equal(active.verification.sourceReviewed,true);
 assert.deepEqual(await verifyActivation(active,{repositoryRoot:root,existing}),[]);
 assert.deepEqual(await readFile(resolve(root,'ship-imports',id,'ship.json')),await readFile(resolve(folder,'ship.json')));
 await assertMissing(resolve(root,'ship-imports',id,'source.pdf'));
 return definition;
}
export async function assertRegistryValid(root,definitions){
 const activations=JSON.parse(await readFile(resolve(root,registryFiles[1]),'utf8')),reviewed=JSON.parse(await readFile(resolve(root,registryFiles[2]),'utf8'));
 assert.deepEqual(registryProblems(definitions,{activations,reviewed}),[]);
 assert.deepEqual(Object.keys(reviewed.records).sort(),[...activations.enabled].sort());
}
