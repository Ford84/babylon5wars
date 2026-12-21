import test from 'node:test';
import assert from 'node:assert/strict';
import {movementMapPreview} from '../shared/movement-map-preview.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {filterJournalEvents,eventUnitIds} from '../shared/journal-filters.mjs';
import {DEFAULT_UI,readUiPreferences} from '../shared/ui-preferences.mjs';

test('preview follows travel heading, marks known terrain and stops at the board edge',()=>{
 const ship={id:'a',q:17,r:4};
 const state={q:17,r:4,facing:1,motionFacing:1,speed:5,remaining:5};
 const p=movementMapPreview(ship,state,null,MAP_PRESETS.standard,[{label:'Nebula',hexes:[{q:19,r:4}]}]);
 assert.deepEqual(p.points,[{q:18,r:4,forecast:true},{q:19,r:4,forecast:true}]);
 assert.deepEqual(p.warnings,[{label:'Nebula',hexes:1}]);
 assert.deepEqual(p.ghost,{q:19,r:4,facing:1,travelFacing:1});
});
test('reverse travel uses the opposite heading and invalid positions are rejected',()=>{
 const p=movementMapPreview({id:'a',q:5,r:4},{q:5,r:4,facing:1,speed:-2,remaining:2},null,MAP_PRESETS.standard);
 assert.deepEqual(p.points.map(({q,r})=>[q,r]),[[4,4],[3,4]]);
 assert.equal(p.ghost.facing,1);assert.equal(p.ghost.travelFacing,4);
 assert.equal(movementMapPreview({id:'a'},{q:-1,r:0,facing:1,speed:1},null,MAP_PRESETS.standard),null);
});
test('preview includes the chosen segment before the forecast',()=>{
 const p=movementMapPreview({id:'a',q:2,r:4},{q:3,r:4,facing:1,speed:2,remaining:1,history:[{path:[{q:3,r:4}]}]},{type:'advance'},MAP_PRESETS.standard);
 assert.deepEqual(p.points.map(x=>x.forecast),[false,true]);
});
test('journal filters use only visible event identifiers',()=>{
 const events=[{turn:1,event_type:'move',actor_id:'p',public:{shipId:'a'},private:{shipId:'secret'}},{turn:2,event_type:'other',public:{outcomes:[{targetId:'b'}]}}];
 const ships=[{id:'a',owner_id:'p'},{id:'b',owner_id:'q'}];
 assert.deepEqual(eventUnitIds(events[0]),['a']);
 assert.deepEqual(filterJournalEvents(events,{player:'q'},ships),[events[1]]);
 assert.deepEqual(filterJournalEvents(events,{ship:'secret'},ships),[]);
 assert.deepEqual(filterJournalEvents(events,{turn:'1',type:'move'},ships),[events[0]]);
});
test('display settings reject invalid stored values and retain valid choices',()=>{
 assert.deepEqual(readUiPreferences({getItem:()=>'{'}),DEFAULT_UI);
 const p=readUiPreferences({getItem:()=>JSON.stringify({preview:false,animation:'fast',hudOpacity:2,hudSize:'invalid',labels:'yes'})});
 assert.equal(p.preview,false);assert.equal(p.animation,'fast');assert.equal(p.hudOpacity,95);assert.equal(p.hudSize,'normal');assert.equal(p.labels,true);
});
