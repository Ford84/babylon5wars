import test from 'node:test';
import assert from 'node:assert/strict';
import {modernMountCard,modernShotModifiers,VORLON_MODERN_CARDS} from '../shared/vorlon-modern-weapons.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
test('shared dice generator uses exact committed medium profile',()=>{const profile=VORLON_MODERN_CARDS.battleDestroyer.lightning[1],a={mode:'Raking',vorlon:{kind:'lightning',mountIds:['a','b'],profile}},calls=[];assert.deepEqual(shipDamageDice(null,a,s=>{calls.push(s);return 6;}).damageDice,[6,6]);assert.deepEqual(calls,[10,10]);});
test('single prong ordinary critical losses are cumulative',()=>assert.deepEqual(modernShotModifiers({mountId:'a',vorlon:{kind:'lightning',mountIds:['a']}},{condition:{effects:{weapons:{a:{rangeLoss:2,damageLoss:4}}}}}),{rangeLoss:2,damageLoss:4}));
test('display adapter keeps four shot slots for Discharge Gun',()=>assert.equal(modernMountCard({vorlonWeaponProfile:'battleDestroyer'},{weaponId:'discharge-gun'}).firingOptions[0].shots,4));
