import test from 'node:test';
import assert from 'node:assert/strict';
import {vortexLocationScatter} from '../shared/vortex-scatter.mjs';
const arrival={q:10,r:16,facing:1,motionFacing:2},base={arrival,mapPreset:'standard',sensorRating:8};
const dice=(...values)=>sides=>{const n=values.shift();assert.ok(n>=1&&n<=sides,'unexpected die '+sides);return n;};
test('Table 11 precise, short, sensor, shift and severe bands',()=>{
 const precise=vortexLocationScatter({...base,advancedRace:true,massSensors:true},dice(6));assert.equal(precise.initiativePenalty,0);
 const short=vortexLocationScatter(base,dice(3,2,2));assert.deepEqual([short.q,short.r,short.initiativePenalty],[12,16,2]);
 const sensor=vortexLocationScatter(base,dice(8,3,3));assert.equal(sensor.scatter.band,'sensor');assert.equal(sensor.initiativePenalty,3);
 const shift=vortexLocationScatter(base,dice(9,4,2,1));assert.deepEqual([shift.q,shift.facing,shift.motionFacing,shift.initiativePenalty],[14,0,1,6]);
 const severe=vortexLocationScatter(base,dice(16,1,1,2,5));assert.deepEqual([severe.q,severe.facing,severe.initiativePenalty],[14,4,10]);
});
test('blocked arrival rotates before reducing the scatter distance',()=>{
 const x=vortexLocationScatter({...base,blocked:p=>p.q===12&&p.r===16},dice(3,2,2,6));
 assert.equal(x.scatter.actualDistance,2);assert.notDeepEqual([x.q,x.r],[12,16]);assert.equal(x.initiativePenalty,2);
});
test('unavailable destination fails closed rather than appearing off board',()=>{
 assert.throws(()=>vortexLocationScatter({...base,blocked:()=>true},dice(3,2,2,6)),/No legal vortex/);
});

test('Compendium middle band adds one and source-specific modifiers do not change Kitchen Sink default',()=>{
 const x=vortexLocationScatter({...base,table:'compendium'},dice(9,4,2,1));assert.deepEqual([x.q,x.facing,x.initiativePenalty],[15,0,7]);
 const p=vortexLocationScatter({...base,table:'compendium',firstOne:true,minbari:true},dice(6));assert.equal(p.initiativePenalty,0);assert.equal(p.scatter.modifier,-6);
 const a=vortexLocationScatter({...base,table:'compendium',firstOne:true,nebula:true,friendlyBase:true,friendlyElint:true,jumpAccelerator:true,expertJumpOfficer:true},dice(6));assert.equal(a.scatter.modifier,-7);assert.equal(a.initiativePenalty,0);
});
