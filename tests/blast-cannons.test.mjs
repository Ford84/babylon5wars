import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {buildPulseDamage,advancedFireReadiness} from '../shared/advanced-fire-resolution.mjs';
import {purchaseBlastAmmo,initialBlastAmmo,blastMountCapacity,fireBlast,blastCriticalLoss} from '../shared/freedom-refit-weapon-rules.mjs';
import {commitBlastRound} from '../shared/battle-combat-phase.mjs';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';

test('source cards and pulse profiles for both blast sizes',()=>{
 const light=weaponRecord('light-blast-cannon'),medium=weaponRecord('medium-blast-cannon');
 assert.deepEqual(light.fireControl,[2,1,0]);assert.equal(light.powerRequired,1);
 assert.deepEqual(medium.fireControl,[3,2,0]);
 const shot={targetNumber:12,attackRoll:8,volleyRoll:3};
 assert.deepEqual(buildPulseDamage({...shot,weapon:light,rateOfFireTurns:1}).pulseVolleys,[3,3,3]);
 assert.deepEqual(buildPulseDamage({...shot,weapon:medium,rateOfFireTurns:2}).pulseVolleys,[5,5,5]);
 assert.deepEqual(buildPulseDamage({...shot,attackRoll:7,weapon:light,rateOfFireTurns:1}).pulseVolleys,[3,3,3,3]);
 assert.throws(()=>buildPulseDamage({...shot,weapon:light,rateOfFireTurns:1,ammoType:'cluster'}));
});
test('independent ammunition, custom capacity, spending and restoration',()=>{
 const hull={id:'custom-test:blast-test',weapons:[weaponRecord('light-blast-cannon'),weaponRecord('medium-blast-cannon')],weaponMounts:[{id:'a',weaponId:'light-blast-cannon'},{id:'b',weaponId:'medium-blast-cannon'}],scs:{ammunitionTracks:{a:{capacity:20}}}};
 assert.equal(blastMountCapacity(hull,hull.weaponMounts[0]),20);
 assert.deepEqual(initialBlastAmmo('light-blast-cannon'),{basic:30,penetrating:0,cluster:0});
 assert.equal(purchaseBlastAmmo(hull).ammunition.a.basic,20);
 assert.throws(()=>purchaseBlastAmmo(hull,{a:{cluster:1}}));
 assert.equal(purchaseBlastAmmo(hull,{b:{penetrating:2}}).points,20);
 setClientBattleHulls([hull]);
 try{
  const history=initialWeaponHistory(1,hull.id);
  assert.equal(history.a[1].ammo.basic,20);assert.equal(history.b[1].ammo.basic,20);
  const t={weaponReadiness:history};
  commitBlastRound(t,hull,{mountId:'a',gun:1},1);
  commitBlastRound(t,hull,{mountId:'a',gun:1},1);
  assert.equal(t.weaponReadiness.a[1].ammo.basic,19);
  assert.equal(JSON.parse(JSON.stringify(t)).weaponReadiness.a[1].ammo.basic,19);
  assert.equal(blastCriticalLoss(t.weaponReadiness.a[1].ammo,21),3);
  assert.equal(advancedFireReadiness({weapon:hull.weapons[0],trial:t,mountId:'a',turn:2,order:{ammoType:'cluster'}}).ready,false);
  assert.throws(()=>fireBlast({ammo:{basic:0,penetrating:0,cluster:0}}));
 }finally{setClientBattleHulls([]);}
});
