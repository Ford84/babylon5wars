import test from 'node:test';
import assert from 'node:assert/strict';
import {ASSAULT_FLYER,COMBAT_FLYER,LARISI,armedShuttleProfile,armedShuttleArcs,armedShuttleName,isAssaultShuttle,flyerAttackPreview,resolveFlyerShot,moveCombatFlyer,flyerDropout} from '../shared/combat-flyers.mjs';
import {carrierFlyers,combatFlyerPurchase,combatFlyerCapacity,shuttleBoxes,shuttleDefence,shuttleInitiativeBonus,applyShuttleVolleys,shuttleDamageState,flyerCombatPivotForShuttle} from '../shared/flyer-shuttle.mjs';
import {crashLandingResult} from '../shared/boarding-rules.mjs';
const hull={id:'test-torotha-complement',faction:'Minbari',combatPoints:550,assaultShip:true,shuttles:0,hangar:{fighters:0,shuttles:0,assaultShuttles:2},assaultShuttleComplement:{id:'minbari-assault-flyer',capacity:2,combatPointsEach:40,damageBoxesEach:16}};
const ship={id:'torotha-fixture',owner_id:'a',label:'Torotha fixture',q:5,r:5,facing:0,speed:0};
const deployed=()=>({...carrierFlyers(ship,hull,1)[0],status:'deployed',movement:{turn:2,remaining:0,spent:0,complete:true,history:[]}});
test('Torotha source card: two optional 40-point independent 16-box craft',()=>{
 assert.equal(combatFlyerCapacity(hull),2);assert.equal(combatFlyerPurchase(hull,0).totalCost,550);assert.equal(combatFlyerPurchase(hull,1).totalCost,590);assert.equal(combatFlyerPurchase(hull,2).totalCost,630);
 for(const n of [3,-1,1.5,'2'])assert.throws(()=>combatFlyerPurchase(hull,n));
 const c=carrierFlyers(ship,hull,2);assert.equal(c.length,2);assert.notEqual(c[0].id,c[1].id);assert.equal(c[0].kind,'shuttle');assert.equal(armedShuttleProfile(c[0]),ASSAULT_FLYER);assert.equal(armedShuttleName(c[0]),'Assault Flyer');
 assert.equal(shuttleBoxes(c[0]),16);assert.deepEqual(shuttleDefence(c[0]),{forward:9,aft:9,port:7,starboard:7});assert.equal(shuttleInitiativeBonus(c[0]),10);assert.equal(ASSAULT_FLYER.thrust,8);assert.equal(ASSAULT_FLYER.armour,1);
 assert.deepEqual(ASSAULT_FLYER.weapon.gunIds,[1]);assert.equal(ASSAULT_FLYER.weapon.damage,'1d6+4');assert.equal(ASSAULT_FLYER.weapon.rangePenaltyPerHex,-2);assert.equal(ASSAULT_FLYER.weapon.rechargeTurns,1);assert.equal(armedShuttleArcs(c[0])[1].coverageDegrees,60);
});
test('wrong faction, wrong source cost or track count cannot purchase a Minbari assault complement',()=>{
 assert.throws(()=>combatFlyerCapacity({...hull,faction:'Centauri Republic'}));
 assert.throws(()=>combatFlyerCapacity({...hull,assaultShuttleComplement:{...hull.assaultShuttleComplement,combatPointsEach:70}}));
 assert.throws(()=>combatFlyerCapacity({...hull,assaultShuttleComplement:{...hull.assaultShuttleComplement,damageBoxesEach:9}}));
 assert.throws(()=>combatFlyerCapacity({...hull,hangar:{...hull.hangar,assaultShuttles:1}}));
});
test('one Light Fusion Cannon: correct offence, damage and per-turn readiness',()=>{
 const c=deployed(),target={id:'enemy',owner_id:'b',status:'deployed'},args={gun:1,turn:2,range:2,baseDefence:16,arcVerified:true,arcAllows:true,lineOfSight:true};
 const p=flyerAttackPreview(c,target,args);assert.equal(p.threshold,15);assert.equal(p.offensiveBonus,3);
 const r=resolveFlyerShot(c,p,15,6);assert.equal(r.result.damage,10);assert.equal(r.result.class,'Molecular');assert.equal(flyerAttackPreview(r.craft,target,args).ready,false);assert.throws(()=>flyerAttackPreview(c,target,{...args,gun:2}));assert.equal(flyerAttackPreview({...r.craft,movement:{...c.movement,turn:3}},target,{...args,turn:3}).ready,true);
});
test('ordinary armed shuttle movement, eight thrust, no jinking, three thrust per combat pivot',()=>{
 const c=deployed(),x={...c,movement:{...c.movement,complete:false,started:false}};
 assert.equal(moveCombatFlyer(x,{type:'speed',change:8},{turn:2}).speed,8);assert.throws(()=>moveCombatFlyer(x,{type:'speed',change:9},{turn:2}));assert.throws(()=>moveCombatFlyer(x,{type:'jink',levels:1},{turn:2}));assert.equal(flyerCombatPivotForShuttle(c,2,2).movement.spent,6);assert.throws(()=>flyerCombatPivotForShuttle(c,3,2));
});
test('armour per volley, distinct assault profile, ordinary shuttle dropout handling',()=>{
 const c=deployed(),r=applyShuttleVolleys(c,shuttleDamageState(c),{pulse:true,pulseVolleys:[8,5]});assert.equal(r.state.shuttleDamage,11);assert.deepEqual(r.trace.map(x=>x.marked),[7,4]);
 assert.equal(flyerDropout({...c,damage:11,lastDamagedTurn:2},{turn:2,phase:'dropout'}).status,'deployed');
 assert.equal(isAssaultShuttle(c),true);assert.equal(isAssaultShuttle({craftType:LARISI.id}),true);assert.equal(isAssaultShuttle({craftType:COMBAT_FLYER.id}),false);
});
test('crash landing factor is remaining structure plus armour; failed attempt does no damage',()=>{
 const craft={boxes:ASSAULT_FLYER.boxes,armour:ASSAULT_FLYER.armour,damage:3},target={class:'medium',speed:0};
 assert.equal(crashLandingResult(craft,target,1).success,false);const r=crashLandingResult(craft,target,20,20);assert.equal(r.success,true);assert.equal(r.hangarDamage,14);assert.equal(r.shuttleDestroyed,true);
});
