import test from 'node:test';
import assert from 'node:assert/strict';
import {BASIC_FIGHTER_MISSILE as missile,basicFighterMissileInstallation,equipPurchasedFighterAmmunition,carrierFighterAmmunition,spendFighterAmmunition,ammunitionReloadOptions,reloadFighterAmmunition,fighterMissileLoss} from '../shared/fighter-ammunition.mjs';
import {fighterBallisticProfile,ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {ballisticImpact,ballisticLaunchLimit,ballisticInterception,rollBallisticDamage,rollBallisticShipSalvo} from '../shared/ballistic-weapons.mjs';
import {EARTH_FIGHTER_SOURCES} from '../shared/fighter-catalog.mjs';
const ship={faction:'Earth Alliance'},[badger,thunderbolt]=EARTH_FIGHTER_SOURCES.slice(3,5);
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

import {fighterBallisticOptionsForInstallation,commitFighterBallisticsForInstallation,lightTorpedoGuidance} from '../shared/fighter-ballistic.mjs';
import {RAZARIK_FLIGHT_DATA as R} from '../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {ballisticShipPreview} from '../shared/ballistic-ship-impact.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {PRIMUS} from '../shared/primus.mjs';
// Use an existing selectable flight identity for geometry and EW lookups;
// supply the reviewed Earth missile installation directly to the pure launch
// adapter. The separately activated Thunderbolt imposes a same-target rule.
test('independent Basic Fighter Missile launch uses shared movement geometry and allocation',()=>{
 const data={...R,ammunitionWeapon:thunderbolt.ammunitionWeapon};
 const f={...newFighterFlight(R.id),id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0};
 for(const x of f.fighters)x.ammunition={[missile.id]:6};
 const t={id:'t',owner_id:'b',q:10,r:-10,facing:3},u={...t,id:'u',q:9,r:-9},far={...t,id:'far',q:11,r:-11},units=[f,t,u,far];
 const o=fighterBallisticOptionsForInstallation(f,units,1,data)[0];
 assert.equal(o.stored,12);assert.equal(o.targets.some(t=>t.id==='far'),false);
 const before=structuredClone(f);
 assert.throws(()=>commitFighterBallisticsForInstallation(f,units,1,[{mountId:missile.id,salvos:[{targetId:t.id,count:7},{targetId:u.id,count:5}]}],data),/one target per turn/);
 assert.deepEqual(f,before);
 const orders=[{mountId:missile.id,salvos:[{targetId:t.id,count:8},{targetId:u.id,count:4}]}];
 const result=commitFighterBallisticsForInstallation(f,units,1,orders,data);
 assert.equal(result.salvos.length,12);assert.ok(result.salvos.every(s=>s.count===1&&s.maximumTravelRange===30&&s.weaponId===missile.id));
 assert.equal(new Set(result.salvos.map(s=>s.id)).size,12);assert.equal(result.salvos.filter(s=>s.targetId===t.id).length,8);
 assert.ok(result.flight.fighters.every(x=>x.ammunition[missile.id]===4));
 assert.equal(f.fighters[0].ammunition[missile.id],6);
 assert.deepEqual(fighterBallisticOptionsForInstallation(result.flight,units,1,data),[]);
 assert.throws(()=>commitFighterBallisticsForInstallation(f,units,1,[{mountId:missile.id,salvos:[{targetId:t.id,count:13}]}],data));
});
test('missile intrinsic +3 remains when fighter guidance is lost',()=>{
 const row=(id,owner,q,r,facing)=>({id,owner_id:owner,label:id,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,q,r,facing),libraryId:PRIMUS.id,shipDataRevision:PRIMUS.dataRevision}}});
 const s=initialiseBattle([row('carrier','a',4,8,0),row('target','b',5,7,3)],[{user_id:'a'},{user_id:'b'}],'standard',{operations:true});
 const target=s.ships[1],f={...newFighterFlight(R.id),id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:4,r:8,facing:0};
 target.private_state.trial.ewAllocation={defensive:4,offensive:{}};
 const salvo={id:'m',weaponId:missile.id,sourceId:f.id,ownerId:f.owner_id,targetId:target.id,targetKind:'ship',origin:{q:4,r:8},count:1,mode:'normal',maximumTravelRange:30};
 const preview=source=>ballisticShipPreview({salvo,source,target,units:[source,target],turn:1});
 assert.equal(lightTorpedoGuidance(f,target,1),R.offensiveBonus);
 const guided=preview(f),unguided=preview({...f,ballisticOtherFire:true});
 assert.equal(guided.ready,true);assert.equal(unguided.ready,true);assert.equal(guided.breakdown.missileOffensive,3);assert.equal(unguided.breakdown.missileOffensive,3);assert.equal(guided.breakdown.offensiveEW,R.offensiveBonus);assert.equal(unguided.breakdown.offensiveEW,0);assert.equal(unguided.breakdown.defensiveEW,-4);
});
