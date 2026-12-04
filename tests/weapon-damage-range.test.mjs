import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {weaponDamageRangeModifier,weaponDamageAfterRange} from '../shared/weapon-damage-range.mjs';
import {weaponChargeOverview,rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
const p=weaponRecord('medium-plasma-cannon');
test('medium plasma damage uses stepped range independently of hit penalty',()=>{
 const f=p.firingOptions[0].damageDice;assert.deepEqual([0,1,2,3,4,5,6].map(r=>weaponDamageRangeModifier(r,f)),[0,-1,-1,-2,-2,-3,-3]);assert.equal(weaponDamageAfterRange(19,5,f),16);assert.equal(weaponDamageAfterRange(7,30,f),0);assert.equal(weaponDamageAfterRange(19,5,{perHex:-1}),14);assert.equal(p.behaviour.armourMode,'half');assert.equal(p.rangeHexesPerStep,1);
 const h={lastFiredTurn:1,lastActivatedTurn:1};assert.equal(rateReadiness({weapon:p,history:h,turn:3}).ready,false);assert.equal(rateReadiness({weapon:p,history:h,turn:4}).ready,true);assert.match(weaponChargeOverview(p,h,4).rows[0].damage,/Per 2 Hexes/);
});
