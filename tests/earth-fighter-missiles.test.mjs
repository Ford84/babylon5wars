import test from 'node:test';
import assert from 'node:assert/strict';
import {BASIC_FIGHTER_MISSILE as missile,basicFighterMissileInstallation,equipPurchasedFighterAmmunition,carrierFighterAmmunition,spendFighterAmmunition,ammunitionReloadOptions,reloadFighterAmmunition,fighterMissileLoss} from '../shared/fighter-ammunition.mjs';
import {fighterBallisticProfile,ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {ballisticImpact,ballisticLaunchLimit,ballisticInterception,rollBallisticDamage,rollBallisticShipSalvo} from '../shared/ballistic-weapons.mjs';
import {EARTH_STAGED_FIGHTERS} from '../shared/fighter-catalog.mjs';
const ship={faction:'Earth Alliance'},[badger,thunderbolt]=EARTH_STAGED_FIGHTERS;
test('official basic missile and installation ratings',()=>{
 assert.equal(fighterBallisticProfile(missile.id),missile);
 assert.deepEqual([missile.points,missile.fixedDamage,missile.range,missile.maximumTravelRange,missile.missileAttackBonus,missile.launchRate,missile.reloadRate],[8,10,10,30,3,2,1]);
 assert.equal(badger.ammunitionWeapon.capacity,8);assert.equal(thunderbolt.ammunitionWeapon.capacity,6);assert.throws(()=>basicFighterMissileInstallation(9));
 assert.equal(carrierFighterAmmunition(ship).id,missile.id);assert.notEqual(carrierFighterAmmunition({faction:'Centauri Republic'}).id,missile.id);
});
test('missile purchase, capacity and reserve cost use per-fighter hardpoints',()=>{
 const flight={flightType:thunderbolt.id,fighters:Array.from({length:6},(_,i)=>({slot:i+1}))},args={ship,flights:[flight],lookup:()=>thunderbolt,reserve:6};
 const p=equipPurchasedFighterAmmunition(args);assert.equal(p.points,(36+6)*8);assert.equal(p.ammunitionReserve,6);assert.ok(p.flights[0].fighters.every(f=>f.ammunition[missile.id]===6));assert.equal(flight.fighters[0].ammunition,undefined);
 assert.throws(()=>equipPurchasedFighterAmmunition({...args,loadedPerFighter:7}));
 assert.throws(()=>equipPurchasedFighterAmmunition({...args,ship:{faction:'Centauri Republic'}}));
 assert.equal(equipPurchasedFighterAmmunition({...args,loadedPerFighter:0,reserve:0}).points,0);
});
test('launch cap, separate launch and travel limits, fixed damage, no saturation',()=>{
 const p=thunderbolt.ammunitionWeapon;let f={ammunition:{[p.id]:6}};f=spendFighterAmmunition(f,p,2,1);assert.equal(f.ammunition[p.id],4);assert.throws(()=>spendFighterAmmunition(f,p,1,1));f=spendFighterAmmunition(f,p,2,2);assert.equal(f.ammunition[p.id],2);
 const s={id:'m',weaponId:p.id,sourceId:'f',ownerId:'a',targetId:'t',targetKind:'ship',origin:{q:0,r:0},count:1,mode:'normal'},profile=ballisticSalvoProfile(s);
 assert.equal(ballisticLaunchLimit(profile,false),10);assert.equal(ballisticLaunchLimit(profile,true),5);
 assert.equal(ballisticImpact(s,{id:'t',q:30,r:0},profile).eligible,true);assert.equal(ballisticImpact(s,{id:'t',q:31,r:0},profile).eligible,false);
 assert.equal(rollBallisticDamage({salvo:s,hitIndex:1,die:()=>{throw Error('fixed damage must not roll');}}).damage,10);
 assert.equal(rollBallisticShipSalvo({salvo:s,target:{id:'t',q:30,r:0},targetNumber:14,profile,die:()=>14}).hits,1);
 assert.throws(()=>rollBallisticShipSalvo({salvo:{...s,count:2},target:{id:'t',q:10,r:0},targetNumber:14,profile,die:()=>1}));
});
test('one loaded missile lost per qualifying volley and one reload per full turn',()=>{
 const p=badger.ammunitionWeapon;const f={slot:1,ammunition:{[p.id]:2}};
 assert.equal(fighterMissileLoss(f,p,1).lost,0);const a=fighterMissileLoss(f,p,2);assert.equal(a.lost,1);assert.equal(a.fighter.ammunition[p.id],1);
 const b=fighterMissileLoss(a.fighter,p,6);assert.equal(b.fighter.ammunition[p.id],0);assert.equal(fighterMissileLoss(b.fighter,p,3).lost,0);assert.equal(f.ammunition[p.id],2);
 const flight={status:'aboard',recoveredTurn:1,fighters:[b.fighter]};assert.deepEqual(ammunitionReloadOptions(flight,p,2,1),[]);assert.equal(ammunitionReloadOptions(flight,p,2,2)[0].max,1);
 assert.throws(()=>reloadFighterAmmunition(flight,p,2,[{slot:1,count:2}],2));
 const r=reloadFighterAmmunition(flight,p,2,[{slot:1,count:1}],2);assert.equal(r.stock,1);assert.equal(r.flight.fighters[0].ammunition[p.id],1);assert.throws(()=>reloadFighterAmmunition(r.flight,p,1,[{slot:1,count:1}],2));
});
