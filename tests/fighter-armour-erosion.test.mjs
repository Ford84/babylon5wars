import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
test('plasma stream erodes struck fighter facing immediately',()=>{
 const f=newSentriFlight();
 const a=resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[5],plasma:true,armourErosion:true});
 assert.equal(a.results[0].armourLost,1);
 assert.equal(a.flight.fighters[0].armourLoss.forward,1);
 assert.equal(f.fighters[0].armourLoss,undefined);
 const b=resolveFighterVolleys(a.flight,{slot:1,direction:'forward',volleys:[3]});
 assert.equal(b.results[0].armourApplied,2);
 const c=resolveFighterVolleys(a.flight,{slot:2,direction:'forward',volleys:[3]});
 assert.equal(c.results[0].armourApplied,3);
 const d=resolveFighterVolleys(a.flight,{slot:1,direction:'port',volleys:[3]});
 assert.equal(d.results[0].armourApplied,3);
});
test('partial five point volley does not erode armour',()=>{
 const a=resolveFighterVolleys(newSentriFlight(),{slot:1,direction:'forward',volleys:[4],plasma:true,armourErosion:true});
 assert.equal(a.results[0].armourLost,0);
});
test('erosion cannot reduce armour below zero',()=>{
 const a=resolveFighterVolleys(newSentriFlight(),{slot:1,direction:'forward',volleys:[30],plasma:true,armourErosion:true});
 assert.equal(a.results[0].remainingArmour,0);
 assert.equal(a.flight.fighters[0].armourLoss.forward,3);
});
