import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const hash=value=>createHash('sha256').update(value).digest('hex');
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
let manifest;

// Check the canonical importer against both original and compact SCS modules.
export async function assertSerializedShipFile(file,record,root){
 const url=new URL('shared/'+file.path.slice(2),root);
 const bytes=await readFile(url);
 manifest??=JSON.parse(await readFile(new URL('docs/scs-sheet-migration/stage-5/manifest.json',root),'utf8'));
 const entry=manifest.modules.find(e=>e.path==='shared/'+file.path.slice(2));
 if(!entry){assert.equal(bytes.toString('utf8'),file.content,file.path);return;}
 assert.equal(hash(bytes),entry.outputSha256,file.path+' stored module');
 const expected=JSON.parse(JSON.stringify(record.scs));
 assert.equal(hash(JSON.stringify(stable(expected))),entry.sourceJsSha256,file.path+' original record');
 assert.deepEqual((await import(url.href)).default,expected,file.path+' expanded record');
}
