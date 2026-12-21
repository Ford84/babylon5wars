import test from 'node:test';
import assert from 'node:assert/strict';
import {megaboxMarkers} from '../shared/megabox-markers.mjs';
const cells=[...Array.from({length:10},()=>({value:1})),...Array.from({length:10},()=>({value:10})),{value:100}];
test('megabox rollover and repair',()=>{for(const d of [0,9,10,11,99,100,99,125,200]){const r=megaboxMarkers(cells,d);assert.equal(r.remaining,0);assert.equal(r.marked.reduce((n,i)=>n+cells[i].value,0),d);}assert.deepEqual(megaboxMarkers(cells,100).marked,[20]);assert.deepEqual(megaboxMarkers(cells,10).marked,[10]);});
