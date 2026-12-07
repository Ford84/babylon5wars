import test from 'node:test';import assert from 'node:assert/strict';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {fighterTargeting,fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {resolveFlightAttack,newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {fighterBallisticOptions,commitFighterBallistics} from '../shared/fighter-ballistic.mjs';
import {ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {commitFighterOrders} from '../shared/fighter-orders.mjs';
import {prepareFighterExchange} from '../shared/fighter-combat.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {shieldAttackEntries} from '../shared/shield-decisions.mjs';
const id='earth-starfury-gamma-v1-2e-sf2',data=fighterFlightData(id),p=data.ammunitionWeapon,ship={faction:'Earth Alliance',hangar:{fighters:12}};
const flight=()=>({...fighterPurchase(ship,{[id]:1}).flights[0],id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0});
const target=(q=0,r=0)=>({...newFighterFlight('earth-starfury-v3-2e-sf'),id:'t',owner_id:'b',kind:'fighter-flight',status:'deployed',q,r,facing:3,jinking:2});
test('Gamma purchase and independent normal ballistic launch',()=>{
 assert.deepEqual([p.capacity,p.points,p.range,p.maximumTravelRange,p.fixedDamage,p.launchRate],[4,2,8,24,6,1]);assert.equal(fighterPurchase(ship,{[id]:1}).points,414);
 const b=fighterPurchase(ship,{[id]:1,'earth-thunderbolt-v3-2e-sf':1},{reserve:2,yReserve:3,yLoadedPerFighter:2,loadedPerFighter:4});assert.equal(b.points,366+480+6*2*2+6*4*8+2*8+3*2);assert.equal(b.ammunitionReserve,2);assert.equal(b.yMissileReserve,3);
 const f=flight(),t=target(8,-8),far={...t,id:'far',q:9,r:-9},opts=fighterBallisticOptions(f,[f,t,far],1);
 assert.equal(opts[0].stored,6);assert.equal(opts[0].targets.some(x=>x.id==='far'),false);
 const r=commitFighterBallistics(f,[f,t],1,[{mountId:p.id,salvos:[{targetId:t.id,count:1}]}]);assert.equal(r.salvos.length,1);assert.equal(ballisticSalvoProfile(r.salvos[0]).fixedDamage,6);assert.equal(r.salvos[0].maximumTravelRange,24);
 assert.equal(fighterWeaponReadiness(data,r.flight,1).find(w=>w.id==='snap-1').ready,false);assert.equal(fighterWeaponReadiness(data,r.flight,1).find(w=>w.id==='snap-2').ready,true);
});
test('snap fire is one individual shot, independent of guns, EW and shields, but subject to jinking',()=>{
 const f=flight(),t=target(),snap=fighterWeaponReadiness(data,f,1).find(w=>w.id==='snap-1');
 const mod=fighterAttackModifiers({attacker:f,target:t,weapon:snap,range:0,defence:8,targetSizeIndex:2,targetJammer:true});assert.equal(mod.chanceToHit,10);assert.equal(mod.snapBonus,4);
 assert.equal(rollFighterWeaponDamage(snap,()=>{throw Error('fixed damage');}),6);assert.equal(resolveFlightAttack(f,10,11,snap).hits,0);assert.equal(resolveFlightAttack(f,10,10,snap).hits,1);
 const fired=recordFighterWeaponFire(data,f,1,'snap-1');assert.equal(fired.fighters[0].ammunition[p.id],3);assert.equal(fighterWeaponReadiness(data,fired,1).find(w=>w.id==='primary').ready,true);assert.equal(fighterWeaponReadiness(data,fired,1).find(w=>w.id==='snap-1').ready,false);assert.throws(()=>fighterDefensiveReserve(f,1,'snap-1'));
 assert.equal(fighterTargeting(f,target(1,-1),{weaponId:'snap-1'}).allowed,false);
 const approach={shooter:{q:0,r:1},target:{q:0,r:0}};const a={...f,sameHexPrevious:{t:approach}};
 // The existing same-hex approach determines the forward firing arc.
 const options=[0,1,2,3,4,5].map(facing=>({...a,facing}));const aimed=options.find(x=>fighterTargeting(x,t,{weaponId:'snap-1',defenderDirection:'forward'}).allowed);assert.ok(aimed);
 const orders=[{attackerId:aimed.id,targetId:t.id,weaponId:'snap-1'},{attackerId:aimed.id,targetId:t.id,weaponId:'snap-2'}],g=(a,b,o)=>{const v=fighterTargeting(a,b,{weaponId:o.weaponId,defenderDirection:'forward'});return {...v,direction:v.direction??'forward'};};
 assert.equal(commitFighterOrders([aimed,t],{},'a',orders,g).a.length,2);
 const ex=prepareFighterExchange([aimed,t],orders,g,()=>1,1);assert.equal(ex.attacks.length,2);assert.ok(ex.attacks.every(x=>x.result.individual&&x.volleys[0][0]===6));
 assert.equal(ex.flights.find(x=>x.id==='f').fighters[1].ammunition[p.id],3);assert.deepEqual(shieldAttackEntries({units:[aimed,t],fighterOrders:orders,turn:1}),[]);
});
