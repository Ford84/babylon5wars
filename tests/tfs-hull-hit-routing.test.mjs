import test from 'node:test';
import assert from 'node:assert/strict';
import {damagePlan,facingChart} from '../shared/damage-plan.mjs';
import {SIDE_ONLY_HIT_ROUTING,sideOnlyPiercing} from '../shared/hull-hit-routing.mjs';
const charts={port:[],starboard:[],primary:[]};
const base={hullClass:'heavy_combat',charts,hitRouting:SIDE_ONLY_HIT_ROUTING,damage:12};
test('side-only hull selects actual side or asks defender for end-on choice',()=>{
 for(const arc of ['port','starboard'])assert.equal(facingChart({...base,attackArc:arc}).section,arc);
 for(const arc of ['forward','aft']){
  assert.deepEqual(damagePlan({...base,mode:'standard',attackArc:arc}).choices,['port','starboard']);
  assert.equal(damagePlan({...base,mode:'standard',attackArc:arc,sideChoice:'port'}).volleys[0].section,'port');
 }
});
test('raking and piercing use only existing sections',()=>{
 assert.deepEqual(damagePlan({...base,mode:'raking',attackArc:'starboard'}).volleys.map(v=>v.section),['starboard','starboard']);
 assert.deepEqual(sideOnlyPiercing('port'),['port','primary','starboard']);
 assert.deepEqual(sideOnlyPiercing('aft','starboard'),['starboard','primary']);
 assert.deepEqual(damagePlan({...base,mode:'piercing',attackArc:'port',offensiveEW:4}).volleys.map(v=>v.section),['port','primary','starboard']);
});
test('conventional HCV retains forward/aft choice',()=>{
 assert.deepEqual(facingChart({hullClass:'heavy_combat',attackArc:'port',charts:{forward:[],aft:[],primary:[]}}).choices,['forward','aft']);
});
