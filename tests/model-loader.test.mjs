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
