import test from 'node:test';
import assert from 'node:assert/strict';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {fighterOptionsForCarrier,fighterAllowedInHangar,SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {fighterWeapon} from '../shared/weapon-catalog.mjs';
import {selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
test('uncommon-only families and combined rare/uncommon limits',()=>{
 const base={id:'base'},u={id:'u',variantOf:'base',deployment:'Uncommon'},r={id:'r',variantOf:'base',deployment:'Rare'};
 assert.equal(validateVariantCounts([{record:u,count:1},{record:base,count:2}]),true);
 assert.throws(()=>validateVariantCounts([{record:u,count:2},{record:base,count:1}]),/Uncommon/);
 assert.throws(()=>validateVariantCounts([{record:u,count:1},{record:r,count:1},{record:base,count:1}]),/Uncommon/);
 assert.throws(()=>validateVariantCounts([{record:r,count:2},{record:base,count:7}]),/Rare/);
});
test('medium fighter restrictions are common to purchase and recovery',()=>{
 const hull={faction:'Centauri Republic',hangar:{fighters:6,allowedFighterClass:'medium fighter'}};
 assert.ok(fighterOptionsForCarrier(hull).includes(SENTRI_FLIGHT_DATA));
 assert.ok(!fighterOptionsForCarrier(hull).includes(RAZIK_FLIGHT_DATA));
 assert.equal(fighterAllowedInHangar(hull,RAZIK_FLIGHT_DATA),false);
});
test('ion-only primary fighter weapon uses one gun and two-turn readiness',()=>{
 const d={...SENTRI_FLIGHT_DATA,weapon:fighterWeapon('ion-bolt',1,false,{firingArc:'standard-fighter-forward'})};
 const f={},w=selectFighterWeapon(d,f,1);
 assert.equal(w.guns,1);assert.equal(w.linked,false);assert.equal(rollFighterWeaponDamage(w,()=>6),18);
 const next=recordFighterWeaponFire(d,f,1);assert.throws(()=>selectFighterWeapon(d,next,2));assert.equal(selectFighterWeapon(d,next,3).ready,true);
});
test('normalised arcs include 60 degree lanes and reject aft for all six facings',()=>{
 const v=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
 for(let facing=0;facing<6;facing++){const shooter={id:'a',q:0,r:0,facing};
  for(const offset of [-1,0,1,3]){const [q,r]=v[(facing+offset+6)%6];const target={id:'b',q:q*6,r:r*6};
   assert.equal(checkMountArc({shooter,target,arc:LIB.weaponMounts[0].arc}).allowed,offset!==3);
  }
 }
});
