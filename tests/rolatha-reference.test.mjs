import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rebuildRolatha,sequenceHash} from '../scripts/rebuild-rolatha-reference.mjs';
const svg=readFileSync(new URL('../public/images/rolatha-reference-schematic.svg',import.meta.url),'utf8');
test('Rolatha reference preserves every printed glyph position and uses correct SCS fonts',()=>{
 assert.deepEqual(sequenceHash(svg),{count:1493,hash:0x4b397615});
 assert.equal([...svg.matchAll(/data-source-character=/g)].length,336);
 assert.equal(rebuildRolatha(svg),svg,'reference must reproduce exactly');
 for(const [id,c] of [['2-0','5'],['2-1','4'],['2-2','3'],['2-3','2'],['3-2','?'],['3-5','A'],['3-6','B'],['5-0','M']])assert.ok(svg.includes('id="glyph-'+id+'" data-source-character="'+c+'"'),id);
});
