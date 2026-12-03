import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {replayPulseAllocation} from '../shared/pulse-allocation.mjs';
const flight={...newSentriFlight(),id:'flight',owner_id:'p2',kind:'fighter-flight',status:'deployed',label:'Sentri'};
const flyer={id:'flyer',owner_id:'p2',kind:'shuttle',craftType:'minbari-combat-flyer',status:'deployed',label:'Flyer'};
const excluded={...flyer,id:'excluded'};
const units=[flight,flyer,excluded],stack={defenderId:'p2',eligibleIds:['flyer','flight'],candidates:[{targetId:'flyer',direction:'forward'},{targetId:'flight',direction:'aft'}]};
const states={flight,flyer:{shuttleDamage:8,shipDestroyed:false},excluded:{shuttleDamage:0,shipDestroyed:false}};
const damage={pulse:true,pulseCount:3,pulseVolleys:[10,10,10]};
const key=(...x)=>JSON.stringify(x);
const run=(assignments=[],playerId='p2',overrides={})=>replayPulseAllocation({stack,units,states,damage,assignments,playerId,...overrides});
test('each pulse has its own allocation and armour, even after anchor dies',()=>{
 const first=run([key('flyer')]);assert.equal(first.states.flyer.shipDestroyed,true);assert.equal(first.pending.choices.length,6);assert.ok(first.pending.choices.every(c=>c.targetId==='flight'));
 const final=run([key('flyer'),key('flight',1),key('flight',2)]);
 assert.equal(final.complete,true);assert.equal(final.states.flight.fighters[0].damage,8);assert.equal(final.states.flight.fighters[1].damage,8);assert.equal(final.states.excluded.shuttleDamage,0);assert.equal(states.flyer.shuttleDamage,8);assert.deepEqual(final.trace.map(x=>x.pulse),[1,2,3]);
});
test('only defender and surviving selected fighters may receive pulses',()=>{
 assert.throws(()=>run([],'p1'),/defender/);assert.throws(()=>run([key('excluded')]),/surviving selected/);assert.throws(()=>run([key('flyer'),key('flyer')]),/surviving selected/);
 const two=run([key('flight',1),key('flight',1)]);assert.ok(!two.pending.choices.some(x=>x.key===key('flight',1)));
 assert.throws(()=>run([key('flight',1),key('flight',1),key('flight',1)]),/surviving selected/);
});
test('when every selected unit is destroyed, remaining pulses are discarded, not retargeted',()=>{
 const only={...stack,eligibleIds:['flyer'],candidates:[stack.candidates[0]]};
 const r=run([key('flyer')],'p2',{stack:only});assert.equal(r.complete,true);assert.equal(r.trace.filter(x=>x.discarded).length,2);assert.equal(r.states.excluded.shuttleDamage,0);
 assert.throws(()=>run([key('flyer'),key('flyer')],'p2',{stack:only}),/after all/);
});
