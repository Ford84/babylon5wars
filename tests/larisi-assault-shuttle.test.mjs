import test from 'node:test';import assert from 'node:assert/strict';
import {LARISI,armedShuttleProfile,armedShuttleArcs,moveCombatFlyer,flyerAttackPreview,resolveFlyerShot,flyerDropout} from '../shared/combat-flyers.mjs';
import {carrierFlyers,combatFlyerPurchase,shuttleBoxes,shuttleDefence,shuttleInitiativeBonus,applyShuttleVolleys,shuttleDamageState,activeCombatFlyers,flyerCombatPivotForShuttle} from '../shared/flyer-shuttle.mjs';
import {combatFlyerTargeting,validateCombatFlyerOrders} from '../shared/flyer-fire.mjs';
const hull={combatPoints:975,hangar:{fighters:0,shuttles:2,assaultShuttles:12},assaultShuttleComplement:{id:'larisi',capacity:12,combatPointsEach:30}};
const ship={id:'sec',owner_id:'a',label:'Secundus',q:5,r:5,facing:0,speed:0};
const deployed=()=>({...carrierFlyers(ship,hull,1)[0],status:'deployed',movement:{turn:2,remaining:0,spent:0,complete:true}});
test('Larisi official card, separate capacity, cost and individual identities',()=>{
 assert.equal(combatFlyerPurchase(hull,12).totalCost,1335);assert.throws(()=>combatFlyerPurchase(hull,13));
 const x=carrierFlyers(ship,hull,12);assert.equal(new Set(x.map(c=>c.id)).size,12);assert.equal(x[0].kind,'shuttle');assert.equal(armedShuttleProfile(x[0]),LARISI);assert.deepEqual(shuttleDefence(x[0]),{forward:8,aft:8,port:8,starboard:8});assert.equal(shuttleBoxes(x[0]),9);assert.equal(shuttleInitiativeBonus(x[0]),9);assert.equal(armedShuttleArcs(x[0])[1].coverageDegrees,60);assert.deepEqual(LARISI.weapon.gunIds,[1]);assert.equal(LARISI.weapon.class,'Particle');
});
test('Larisi thrust, independent gun, attack threshold and damage',()=>{
 const x=deployed(),target={id:'enemy',owner_id:'b',status:'deployed'},args={gun:1,turn:2,range:2,baseDefence:16,arcVerified:true,arcAllows:true,lineOfSight:true};
 const p=flyerAttackPreview(x,target,args);assert.equal(p.threshold,15);assert.equal(p.offensiveBonus,3);
 const shot=resolveFlyerShot(x,p,15,6);assert.equal(shot.result.damage,8);assert.equal(shot.result.class,'Particle');assert.equal(flyerAttackPreview(shot.craft,target,args).ready,false);
 assert.throws(()=>flyerAttackPreview(x,target,{...args,gun:2}));
 assert.throws(()=>validateCombatFlyerOrders({flyers:[x],targets:[target],playerId:'a',turn:2,orders:[{attackerId:x.id,targetId:target.id,gun:2}]}));
 assert.throws(()=>flyerCombatPivotForShuttle(x,3,2));assert.equal(flyerCombatPivotForShuttle(x,2,2).movement.spent,6);
 assert.throws(()=>moveCombatFlyer({...x,movement:{...x.movement,complete:false,started:false}},{type:'jink',levels:1},{turn:2}));
});
test('Larisi damage uses its nine-box track and armour, not Flyer sixteen-box track',()=>{
 const x=deployed(),a=applyShuttleVolleys(x,shuttleDamageState(x),{damage:6});assert.equal(a.state.shuttleDamage,5);
 const b=applyShuttleVolleys(x,a.state,{damage:10});assert.deepEqual(b.state,{shuttleDamage:9,shipDestroyed:true});
 assert.equal(activeCombatFlyers({turn:2,shuttles:[{...x,damage:9}]}).length,0);
 assert.equal(flyerDropout({...x,damage:5,lastDamagedTurn:2},{turn:2,phase:'dropout'}).status,'deployed');
});
