import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord,shipWeapon} from '../shared/weapon-catalog.mjs';
import {independentGunCount,arrayBarrelCritical,loseArrayBarrel} from '../shared/independent-guns.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
test('Heavy Array matches Secundus v2 SCS and shares Twin Array rules',()=>{
 const h=weaponRecord('heavy-array'),t=weaponRecord('twin-array');
 assert.deepEqual([h.powerRequired,h.rangePenaltyPerHex,h.fireControl,h.intercept,h.modes],[4,-1,[4,3,2],-2,['Standard']]);
 assert.deepEqual(h.firingOptions,[{shots:2,turns:1,damageDice:{count:2,sides:10,bonus:6,perHex:0}}]);
 assert.equal(h.maximumRange,null);assert.equal(shipWeapon('heavy-array',4).mounts,4);
 assert.equal(independentGunCount(h),2);assert.equal(independentGunCount(t),2);
 assert.equal(independentGunCount(weaponRecord('battle-laser')),1);
 for(const c of [h,t]){
  assert.equal(arrayBarrelCritical(c,19),false);assert.equal(arrayBarrelCritical(c,20),true);assert.equal(arrayBarrelCritical(c,25),true);
  const first=loseArrayBarrel(c);assert.deepEqual(first,{gun:2,destroyedGuns:[2],mountDestroyed:false});
  assert.deepEqual(loseArrayBarrel(c,first.destroyedGuns),{gun:1,destroyedGuns:[2,1],mountDestroyed:true});
  assert.throws(()=>loseArrayBarrel(c,[2,1]),RangeError);
  assert.equal(rateReadiness({weapon:c,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:2,order:{}}).ready,true);
 }
 assert.equal(arrayBarrelCritical(weaponRecord('battle-laser'),25),false);
});
