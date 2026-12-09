import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight,resolveFighterVolleys,SENTRI_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';

// Keep the real Sentri armour and structure profile, adding only the capability
// under test. Production fighter data remains unchanged until a sourced profile exists.
const advancedSentri={...SENTRI_FLIGHT_DATA,firstOne:{capabilities:{advancedArmour:true}}};
const hit=(damage,options={},profile=advancedSentri)=>resolveFighterVolleys(newSentriFlight(1),{slot:1,direction:'forward',volleys:[damage],...options},profile);

test('advanced fighter armour applies full plasma, reduced matter, and +2 ballistic armour',()=>{
 assert.equal(hit(4,{plasma:true}).results[0].armourApplied,3);
 assert.equal(hit(4,{matter:true}).results[0].armourApplied,1);
 assert.equal(hit(4,{weaponCategory:'ballistic'}).results[0].armourApplied,4);
});
test('advanced fighter armour ignores only half armour for armour-ignoring EM',()=>{
 const r=hit(4,{shock:true,turn:2});
 assert.equal(r.results[0].armourApplied,2);
 assert.equal(r.results[0].secondaryEffectSuppressed,true);
 assert.equal(r.flight.fighters[0].shockDropoutTurn,undefined);
});
test('advanced fighter armour blocks permanent erosion and EM forced dropout',()=>{
 const erosion=hit(5,{plasma:true,armourErosion:true});
 assert.equal(erosion.results[0].armourLost,0);
 assert.equal(erosion.flight.fighters[0].armourLoss,undefined);
 const shock=hit(5,{shock:true,turn:2});
 assert.equal(shock.results[0].forcedDropout,false);
 assert.equal(shock.flight.fighters[0].shockDropoutTurn,undefined);
});
test('First One weapon bypasses the armour benefits and applies ordinary Shock effects',()=>{
 const r=hit(5,{shock:true,turn:2,weaponOrigin:'first-one'});
 assert.equal(r.results[0].armourApplied,0);
 assert.equal(r.results[0].forcedDropout,true);
 assert.equal(r.flight.fighters[0].shockDropoutTurn,2);
});
test('hybrid weapon origin remains a Younger Race attack against advanced armour',()=>{
 const r=hit(5,{shock:true,turn:2,weaponOrigin:'hybrid'});
 assert.equal(r.results[0].armourApplied,2);
 assert.equal(r.results[0].secondaryEffectSuppressed,true);
 assert.equal(r.flight.fighters[0].shockDropoutTurn,undefined);
});
test('ordinary fighter profile keeps ordinary plasma and Shock behaviour',()=>{
 const plasma=hit(4,{plasma:true},SENTRI_FLIGHT_DATA);
 assert.equal(plasma.results[0].armourApplied,1);
 const shock=hit(5,{shock:true,turn:2},SENTRI_FLIGHT_DATA);
 assert.equal(shock.results[0].forcedDropout,true);
});
test('internal profile override cannot alter fighter identity or base armour',()=>{
 assert.throws(()=>hit(4,{}, {...advancedSentri,armour:{...advancedSentri.armour}}),/profile mismatch/);
});
