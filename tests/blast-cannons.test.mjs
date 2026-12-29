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
 assert.deepEqual(buildPulseDamage({...shot,weapon:light,rateOfFireTurns:1,ammoType:'cluster'}).pulseVolleys,[3,3,3,3]);
});
test('independent ammunition, custom capacity, spending and restoration',()=>{
 const hull={id:'custom-test:blast-test',weapons:[weaponRecord('light-blast-cannon'),weaponRecord('medium-blast-cannon')],weaponMounts:[{id:'a',weaponId:'light-blast-cannon'},{id:'b',weaponId:'medium-blast-cannon'}],scs:{ammunitionTracks:{a:{capacity:20}}}};
 assert.equal(blastMountCapacity(hull,hull.weaponMounts[0]),20);
 assert.deepEqual(initialBlastAmmo('light-blast-cannon'),{basic:30,penetrating:0,cluster:0});
 assert.equal(purchaseBlastAmmo(hull).ammunition.a.basic,20);
 assert.equal(purchaseBlastAmmo(hull,{a:{cluster:1}}).points,4);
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

test('all blast sizes use source-specific special ammunition and capacities',()=>{
 const shot={targetNumber:12,attackRoll:8,volleyRoll:3};
 assert.throws(()=>blastMountCapacity({},{weaponId:'heavy-blast-cannon'}),/Invalid blast capacity/);
 for(const [id,turns,damage,bonus,capacity,cost] of [['light-blast-cannon',1,3,1,30,5],['medium-blast-cannon',2,5,2,20,10],['heavy-blast-cannon',3,8,4,10,20]]){
  const weapon=weaponRecord(id),mount={id:'gun',weaponId:id},hull={weaponMounts:[mount],scs:{ammunitionTracks:{gun:{capacity}}}};
  assert.equal(purchaseBlastAmmo(hull,{gun:{penetrating:1}}).points,cost);
  assert.equal(purchaseBlastAmmo(hull).ammunition.gun.basic,capacity);
  assert.deepEqual(buildPulseDamage({...shot,weapon,rateOfFireTurns:turns,ammoType:'penetrating'}).pulseVolleys,[damage+bonus,damage+bonus,damage+bonus]);
  assert.equal(fireBlast({ammo:{basic:1}},'basic',id).damagePerPulse,damage);
  assert.throws(()=>purchaseBlastAmmo(hull,{gun:{cluster:Math.floor(capacity/10)+1}}));
 }
});

import {captureChurioAmmunition,restoreChurioAmmunition} from '../shared/churio-battle-damage.mjs';
test('four gunboat-sized magazines survive firing, critical losses and condition restoration independently',()=>{
 const hull={weaponMounts:[{id:'heavy',weaponId:'heavy-blast-cannon'},{id:'medium',weaponId:'medium-blast-cannon'},{id:'light1',weaponId:'light-blast-cannon'},{id:'light2',weaponId:'light-blast-cannon'}]};
 const t={weaponReadiness:{heavy:{1:{ammo:{basic:9,penetrating:1,cluster:0}}},medium:{1:{ammo:{basic:19,penetrating:0,cluster:1}}},light1:{1:{ammo:{basic:29,penetrating:1,cluster:0}}},light2:{1:{ammo:{basic:30,penetrating:0,cluster:0}}}}};
 commitBlastRound(t,hull,{mountId:'heavy',gun:1,ammoType:'penetrating'},1);
 commitBlastRound(t,hull,{mountId:'medium',gun:1,ammoType:'cluster'},1);
 t.weaponReadiness.light1[1].ammo.basic-=3;
 const saved=captureChurioAmmunition(t,hull);
 const fresh={weaponReadiness:{heavy:{1:{ammo:initialBlastAmmo('heavy-blast-cannon',10)}},medium:{1:{ammo:initialBlastAmmo('medium-blast-cannon')}},light1:{1:{ammo:initialBlastAmmo('light-blast-cannon')}},light2:{1:{ammo:initialBlastAmmo('light-blast-cannon')}}}};
 restoreChurioAmmunition(fresh,JSON.parse(JSON.stringify(saved)));
 for(const id of ['heavy','medium','light1','light2'])assert.deepEqual(fresh.weaponReadiness[id][1].ammo,t.weaponReadiness[id][1].ammo);
 fresh.weaponReadiness.heavy[1].ammo.basic--;
 assert.equal(saved.weaponAmmo['heavy:1'].basic,9);
});
