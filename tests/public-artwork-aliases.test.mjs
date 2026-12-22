import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {aliases,materialisePublicArtwork} from '../scripts/public-artwork-aliases.mjs';
test('public aliases materialise as identical regular deployment files',()=>{const dir=mkdtempSync(join(tmpdir(),'b5w-art-'));try{materialisePublicArtwork(dir);for(const {path,target} of aliases){const dest=join(dir,path.slice(7));assert.ok(lstatSync(dest).isFile());assert.deepEqual(readFileSync(dest),readFileSync(target));assert.deepEqual(readFileSync(path),readFileSync(target));}}finally{rmSync(dir,{recursive:true,force:true});}});
