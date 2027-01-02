import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {PESTILENCE_PREVIEW as p} from '../shared/pestilence-preview.mjs';
import {SHOWCASE_MODELS,hullModel} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
test('Pestilence has a read-only SCS and the parent GLB without a battle hull',()=>{
 const parent=hullModel('raider-strike-carrier-v3-2e-sf');
 assert.equal(p.faction,'Raiders');assert.equal(p.url,parent.url);
 assert.deepEqual(p.previewRotation,parent.previewRotation);
 assert.equal(hullProfile(p.id),null);
 assert.equal(SHOWCASE_MODELS.filter(m=>m.id===p.id).length,1);
 assert.equal(showcaseSheet(p).url,p.scsImage);
 for(const url of [p.scsImage,p.url,'/images/pestilence-strike-carrier-live.svg'])assert(existsSync(new URL('../public'+url,import.meta.url)),url);
 assert.match(readFileSync(new URL('../public'+p.scsImage,import.meta.url),'utf8'),/<svg/);
});
