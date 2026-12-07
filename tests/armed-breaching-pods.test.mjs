import test from 'node:test';
import assert from 'node:assert/strict';
import {EARTH_BREACHING_POD,NARN_ARMED_BREACHING_POD,NARN_BREACHING_POD,shuttleEffectiveThrust,breachingPodProfileForFaction} from '../shared/breaching-pod-catalog.mjs';
import {boardingPurchase,createBreachingPods,isBreachingPod} from '../shared/breaching-pod-rules.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {armedShuttleProfile,flyerAttackPreview,resolveFlyerShot,isAssaultShuttle} from '../shared/combat-flyers.mjs';
import {activeCombatFlyers,shuttleBoxes,applyShuttleVolleys} from '../shared/flyer-shuttle.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {applyHangar,hangarOptions} from '../shared/vorchan-operations.mjs';
import {PRIMUS} from '../shared/primus.mjs';
const hull=hullProfile('narn-tloth-v3-2e-sf'),ship={id:'n',owner_id:'a',label:"T'Loth",q:4,r:4,facing:1};
test('Lamprey: original 40 CP, 9/9, 18 cells, reduced thrust at 6 and 12 damage',()=>{
 const p=EARTH_BREACHING_POD;
 assert.equal(breachingPodProfileForFaction('Earth Alliance'),p);
 assert.deepEqual([p.cost,p.thrust,p.armour,p.boxes,p.initiativeBonus],[40,6,3,18,9]);
 assert.deepEqual(p.defence,{forward:9,aft:9,port:9,starboard:9});
 assert.equal(p.weapon,undefined);
 const purchase=boardingPurchase({faction:'Earth Alliance',class:'capital',combatPoints:500,hangar:{shuttles:2}},{shuttles:2});
 assert.equal(purchase.points,100);
 const [c]=createBreachingPods(ship,purchase);
 assert.deepEqual([0,5,6,11,12,17].map(damage=>shuttleEffectiveThrust({...c,damage})),[6,6,5,5,4,4]);
 assert.equal(shuttleBoxes(c),18);
});
test('Narn mixed pod purchases share class and slot caps, exact points and Marine allowance',()=>{
 const p=boardingPurchase(hull,{shuttles:1,assault:3,armedCount:2});
 assert.equal(p.points,250);assert.equal(p.marineTotal,12);assert.equal(p.reserve,8);
 const cs=createBreachingPods(ship,p);
 assert.deepEqual(cs.map(c=>c.craftType),[NARN_ARMED_BREACHING_POD.id,NARN_ARMED_BREACHING_POD.id,NARN_BREACHING_POD.id,NARN_BREACHING_POD.id]);
 assert.ok(cs.every(isBreachingPod));assert.equal(new Set(cs.map(c=>c.id)).size,4);
 assert.throws(()=>boardingPurchase(hull,{assault:1,armedCount:2}));
 assert.throws(()=>boardingPurchase(hull,{assault:4,armedCount:5}));
 assert.throws(()=>boardingPurchase(PRIMUS,{shuttles:1,armedCount:1}));
 assert.equal(armedShuttleProfile(cs[0]),NARN_ARMED_BREACHING_POD);assert.equal(isAssaultShuttle(cs[0]),false);
});
test('linked guns have one hit roll, two separate damage dice and one firing history; attached pods cannot fire',()=>{
 const [c]=createBreachingPods(ship,boardingPurchase(hull,{assault:1,armedCount:1}));
 Object.assign(c,{status:'deployed',movement:{turn:3,complete:true,remaining:0}});
 const target={id:'b',owner_id:'b',status:'deployed'};
 const preview=flyerAttackPreview(c,target,{gun:1,turn:3,range:1,baseDefence:9,arcVerified:true,arcAllows:true,lineOfSight:true});
 assert.equal(preview.threshold,9);assert.equal(preview.ready,true);
 const shot=resolveFlyerShot(c,preview,1,[1,6]);assert.deepEqual(shot.result.volleys,[6,11]);assert.equal(shot.craft.weaponHistory[1],3);
 assert.throws(()=>resolveFlyerShot(shot.craft,preview,1,[1,1]));assert.throws(()=>resolveFlyerShot(c,preview,1,[1]));
 assert.equal(resolveFlyerShot(c,preview,20,null).result.volleys.length,0);
 assert.equal(activeCombatFlyers({turn:3,shuttles:[c]}).length,1);
 const attached={...c,podAttachment:{targetId:'b'}};
 assert.equal(activeCombatFlyers({turn:3,shuttles:[attached]}).length,0);assert.throws(()=>resolveFlyerShot(attached,preview,1,[1,1]));
});
test('armed pod launches and returns as a pod from actual T’Loth, not as an assault shuttle',()=>{
 const row=(id,owner,h,boarding)=>({id,owner_id:owner,label:id,q:4,r:4,facing:1,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,4,4,1),libraryId:h.id,shipDataRevision:h.dataRevision,boarding}}});
 const s=initialiseBattle([row('n','a',hull,{assault:1,armedCount:1}),row('b','b',PRIMUS)], [{user_id:'a'},{user_id:'b'}],'standard',{operations:true});
 const p=s.shuttles.find(isBreachingPod),carrier=s.ships[0];assert.equal(p.craftType,NARN_ARMED_BREACHING_POD.id);assert.equal(carrier.public_state.combatPoints,580);
 applyHangar(s,carrier,{launch:[p.id]});assert.equal(p.status,'deployed');
 s.turn=3;s.phase='hangar';assert.ok(hangarOptions(s,carrier).recover.includes(p.id));
 applyHangar(s,carrier,{recover:[p.id]});assert.equal(p.status,'aboard');assert.equal(p.marineLoaded,true);
});

import {prepareCombatFlyerShipAttack,prepareCombatFlyerSmallCraftAttack,validateCombatFlyerOrders} from '../shared/flyer-fire.mjs';
import {prepareFighterExchange} from '../shared/fighter-combat.mjs';
function armedAttackFixture(){
 const [craft]=createBreachingPods(ship,boardingPurchase(hull,{assault:1,armedCount:1}));
 Object.assign(craft,{status:'deployed',speed:0,movement:{turn:3,remaining:0,spent:0}});
 const target={id:'enemy',owner_id:'b',kind:'shuttle',status:'deployed',q:5,r:4,facing:4,motionFacing:4,speed:0,damage:0,craftType:EARTH_BREACHING_POD.id,stats:EARTH_BREACHING_POD};
 return {craft,target,order:{attackerId:craft.id,targetId:target.id,gun:1}};
}
test('actual linked shuttle attack rolls once, delivers both volleys and applies armour separately',()=>{
 const {craft,target,order}=armedAttackFixture();
 const inputs={flyers:[craft],targets:[target],playerId:'a',turn:3};
 assert.deepEqual(validateCombatFlyerOrders({...inputs,orders:[order]}),[order]);
 assert.throws(()=>validateCombatFlyerOrders({...inputs,orders:[order,order]}));
 assert.throws(()=>validateCombatFlyerOrders({...inputs,orders:[{...order,gun:2}]}));
 const rolls=[];const die=sides=>{rolls.push(sides);return sides===20?1:rolls.length===2?1:6;};
 const attack=prepareCombatFlyerSmallCraftAttack(craft,target,order,3,die);
 assert.deepEqual(rolls,[20,6,6]);assert.deepEqual(attack.volleys,[[6,11]]);assert.equal(attack.result.linked,true);
 const exchange=prepareFighterExchange([],[],()=>{throw Error('Unexpected fighter-flight attack');},sides=>sides===20?1:6,3,{}, {shuttles:[craft,target],flyerOrders:[order]});
 assert.equal(exchange.shuttles.find(x=>x.id===target.id).damage,16);
 assert.equal(exchange.shuttles.find(x=>x.id===craft.id).weaponHistory[1],3);
 assert.equal(target.damage,0);
});
test('actual linked ship attack uses one damage group and common location dice',()=>{
 const {craft,target,order}=armedAttackFixture();
 const enemy={id:target.id,owner_id:'b',kind:'ship',q:target.q,r:target.r,facing:target.facing,speed:0,public_state:{libraryId:PRIMUS.id}};
 const rolls=[];const attack=prepareCombatFlyerShipAttack(craft,enemy,order,3,sides=>{rolls.push(sides);return sides===6?4:1;});
 assert.deepEqual(rolls,[20,6,6,20,20]);
 assert.equal(attack.result.linked,true);assert.equal(attack.shots.length,1);
 assert.deepEqual(attack.shots[0].volleys,[{damage:9,locationRoll:1,primaryRoll:1},{damage:9,locationRoll:1,primaryRoll:1}]);
 assert.equal(attack.flyer.weaponHistory[1],3);
});
