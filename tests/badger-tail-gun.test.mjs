import test from 'node:test';import assert from 'node:assert/strict';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire} from '../shared/fighter-weapons.mjs';
import {fighterTargeting} from '../shared/fighter-targeting.mjs';
import {commitFighterOrders} from '../shared/fighter-orders.mjs';
import {prepareFighterExchange} from '../shared/fighter-combat.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from '../shared/fighter-defensive-fire.mjs';
const id='earth-badger-v2-2e-sf',data=fighterFlightData(id);
const make=(id,owner,q,r,facing,type='earth-starfury-v3-2e-sf')=>({...newFighterFlight(type),id,owner_id:owner,q,r,facing,kind:'fighter-flight',status:'deployed'});
test('Badger reverse arc is independent, both groups may fire in one turn',()=>{
 const f=make('f','a',0,0,0,id),front=make('front','b',1,-1,3),rear=make('rear','b',-1,1,0);
 assert.equal(data.tailWeapon.guns,1);assert.equal(data.tailWeapon.linked,false);
 assert.equal(fighterTargeting(f,front,{weaponId:'primary'}).allowed,true);assert.equal(fighterTargeting(f,rear,{weaponId:'tail'}).allowed,true);
 assert.equal(fighterTargeting(f,rear,{weaponId:'primary'}).allowed,false);assert.equal(fighterTargeting(f,front,{weaponId:'tail'}).allowed,false);
 const fired=recordFighterWeaponFire(data,f,1);assert.equal(fighterWeaponReadiness(data,fired,1).find(w=>w.id==='tail').ready,true);
 const both=recordFighterWeaponFire(data,fired,1,'tail');assert.deepEqual(both.weaponHistory,{primary:1,tail:1});
 const orders=[{attackerId:f.id,targetId:front.id,weaponId:'primary'},{attackerId:f.id,targetId:rear.id,weaponId:'tail'}],units=[f,front,rear],g=(a,b,o)=>fighterTargeting(a,b,{weaponId:o.weaponId});
 assert.equal(commitFighterOrders(units,{},'a',orders,g).a.length,2);
 assert.throws(()=>commitFighterOrders(units,{},'a',[orders[0],orders[0]],g));
 const ex=prepareFighterExchange(units,orders,g,()=>1,1);assert.equal(ex.attacks.length,2);assert.equal(ex.attacks[0].result.linked,true);assert.equal(ex.attacks[1].result.linked,false);assert.deepEqual(ex.flights.find(x=>x.id==='f').weaponHistory,{primary:1,tail:1});
});
test('Badger tail reserve is separate and may intercept rear attack when forward guns fire',()=>{
 const f=make('f','a',0,0,0,id),rear=make('rear','b',-1,1,0),front=make('front','b',1,-1,3);
 const primary=fighterDefensiveReserve(f,1),tail=fighterDefensiveReserve(f,1,'tail');assert.equal(primary.total,-12);assert.equal(tail.total,-6);assert.notEqual(primary.groups[0].id,tail.groups[0].id);
 const assignments=[{groupId:tail.groups[0].id,attackId:'a'}],attacks=[{id:'a',source:rear,target:f,interceptable:true}],offensiveOrders=[{attackerId:f.id,weaponId:'primary',targetId:front.id}];
 const result=resolveFighterDefensiveFire({flight:f,turn:1,weaponId:'tail',assignments,attacks,offensiveOrders});assert.equal(result.modifiers.a.total,-1);assert.equal(result.flight.weaponHistory.tail,1);
 assert.throws(()=>resolveFighterDefensiveFire({flight:f,turn:1,weaponId:'tail',assignments,attacks:[{...attacks[0],source:front}]}));
});
