import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';

test('fighter armour is halved for plasma, rounded down, without permanent erosion',()=>{
 const f=newSentriFlight();
 const hit=resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[4],plasma:true});
 assert.equal(hit.results[0].armourApplied,1);
 assert.equal(hit.results[0].structureDamage,3);
 const next=resolveFighterVolleys(hit.flight,{slot:1,direction:'forward',volleys:[4]});
 assert.equal(next.results[0].armourApplied,3);
 assert.equal(next.results[0].structureDamage,1);
});
test('matter ignores armour and cannot transfer overkill to another fighter',()=>{
 const f=newSentriFlight();
 const hit=resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[20],matter:true});
 assert.equal(hit.results[0].armourApplied,0);
 assert.equal(hit.results[0].structureDamage,10);
 assert.equal(hit.flight.fighters[0].destroyed,true);
 assert.equal(hit.flight.fighters[1].damage,0);
});
test('contradictory damage flags are rejected',()=>{
 assert.throws(()=>resolveFighterVolleys(newSentriFlight(),{slot:1,direction:'forward',volleys:[4],plasma:true,matter:true}),RangeError);
});
