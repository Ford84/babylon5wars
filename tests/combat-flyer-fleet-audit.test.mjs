import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fleetDeploymentLimits,combatFlyerPurchase,fighterPurchase} from '../shared/fleet-setup.mjs';
import {newSentriFlight,newRazikFlight} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,finishFighterExchange,advanceFighterExchange,fighterExchangePrompt,stampFighterDamage} from '../shared/fighter-combat.mjs';
import {carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {flyerDropout} from '../shared/combat-flyers.mjs';
const hull=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const lookup=id=>id===hull.id?hull:{id,name:'Other hull'};
const members=[{user_id:'a'},{user_id:'b'}];
const fleet=(n,other=0,service='standard')=>[...Array.from({length:n},()=>({ownerId:'a',catalogId:hull.id,fleetService:service})),...Array.from({length:other},()=>({ownerId:'a',catalogId:'other',fleetService:service})),{ownerId:'b',catalogId:'other'}];
test('White Star source limit applies per fleet, IA exception explicit and uniform',()=>{
 assert.equal(hull.limitedDeploymentPercent,33);
 assert.equal(fleetDeploymentLimits(fleet(1),members,lookup),true);
 assert.equal(fleetDeploymentLimits(fleet(1,2),members,lookup),true);
 assert.throws(()=>fleetDeploymentLimits(fleet(2,1),members,lookup),/Limited Deployment/);
 assert.equal(fleetDeploymentLimits(fleet(2,4),members,lookup),true);
 assert.equal(fleetDeploymentLimits(fleet(4,0,'interstellar-alliance'),members,lookup),true);
 const mixed=fleet(2,1);mixed[0].fleetService='interstellar-alliance';assert.throws(()=>fleetDeploymentLimits(mixed,members,lookup),/one valid service/);
 assert.throws(()=>fleetDeploymentLimits(fleet(0,3,'interstellar-alliance'),members,lookup),/IA service/);
});
test('optional purchases never create free Flyers or permit a fighter flight in Flyer bays',()=>{
 for(let n=0;n<=2;n++){const p=combatFlyerPurchase(hull,n);assert.equal(p.totalCost,750+70*n);assert.equal(carrierFlyers({id:'ws',label:'White Star',owner_id:'a',q:0,r:0,facing:1,speed:0},hull,n).length,n);}
 assert.throws(()=>combatFlyerPurchase(hull,3));assert.throws(()=>fighterPurchase(hull,{'centauri-sentri-v3-2e-sf':1}));
});
test('fighter dropout checks current damage exactly once, not damage from previous turns',()=>{
 const a={...newSentriFlight(),id:'a',owner_id:'a',kind:'fighter-flight',status:'deployed'};
 a.fighters[0].damage=6;a.fighters[0].lastDamagedTurn=2;
 const damaged=structuredClone(a);damaged.fighters[1].damage=3;
 const marked=stampFighterDamage(a,damaged,3);
 const e=prepareFighterExchange([marked],[],()=>null,()=>1,3);let calls=0;
 const r=finishFighterExchange(e,()=>{calls++;return 10;});assert.equal(calls,1);assert.equal(r.flights[0].fighters[0].droppedOut,false);assert.equal(r.flights[0].fighters[1].droppedOut,true);
 assert.equal(finishFighterExchange({...e,flights:r.flights},()=>{throw Error('Repeated dropout')}).checks.length,0);
});
test('Flyer receives same-turn damage stamp and cannot roll twice',()=>{
 const f={...carrierFlyers({id:'ws',label:'White Star',owner_id:'a',q:0,r:0,facing:1,speed:0},hull,1)[0],kind:'combat-flyer',status:'deployed',damage:9,lastDamagedTurn:2};
 assert.equal(flyerDropout(f,{turn:3,phase:'dropout'}).status,'deployed');
 const n=flyerDropout({...f,lastDamagedTurn:3},{turn:3,phase:'dropout',roll:8});assert.equal(n.status,'dropped-out');
});
test('mixed simultaneous exchange retains Flyer return fire even when fighters destroy it first',()=>{
 const a={...newSentriFlight(),id:'a',owner_id:'a',kind:'fighter-flight',status:'deployed',q:3,r:0,facing:4,speed:0};
 const f={...carrierFlyers({id:'ws',label:'White Star',owner_id:'b',q:0,r:0,facing:1,speed:0},hull,1)[0],status:'deployed',q:0,r:0,facing:1,movement:{turn:3,remaining:0,spent:0,started:true}};
 const orders=[{attackerId:a.id,targetId:f.id}],flyerOrders=[{attackerId:f.id,targetId:a.id,gun:1},{attackerId:f.id,targetId:a.id,gun:2}];
 let e=prepareFighterExchange([a],orders,()=>({allowed:true,range:0,direction:'forward'}),n=>n===20?1:n,3,{}, {shuttles:[f],flyerOrders,aspects:[]});
 assert.equal(e.attacks.length,3);assert.equal(e.shuttles[0].status,'destroyed');assert.equal(e.attacks[1].result.hits,1);assert.equal(e.attacks[2].result.hits,1);
 assert.equal(e.shuttles[0].weaponHistory[1],3);assert.equal(e.shuttles[0].weaponHistory[2],3);
 while(fighterExchangePrompt(e)){const p=fighterExchangePrompt(e);e=advanceFighterExchange(e,p.actorId,p.slots[0]);}
 assert.ok(e.flights[0].fighters.some(x=>x.damage>0));assert.equal(a.fighters[0].damage,0);
});
