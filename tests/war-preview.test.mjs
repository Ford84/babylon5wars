import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WAR_PREVIEW} from '../shared/war-preview.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';

test('War opens its custom SCS as a preview',()=>{
 const sheet=showcaseSheet(WAR_PREVIEW);
 assert.equal(sheet.kind,'hull-reference');
 assert.equal(sheet.url,WAR_PREVIEW.scsImage);
 assert.match(readFileSync(new URL('../public'+sheet.url,import.meta.url),'utf8'),/War/);
 assert.match(sheet.note,/Preview only/);
});
