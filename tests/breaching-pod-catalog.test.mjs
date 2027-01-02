import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_BREACHING_POD,LEGACY_CENTAURI_POD,NARN_BREACHING_POD,MINBARI_BREACHING_POD,EARTH_BREACHING_POD,NARN_ARMED_BREACHING_POD,RAIDER_MAKO_POD,DRAZI_SHALLANA_POD,shuttleEffectiveThrust,podCannotCombatPivot,BREACHING_POD_PROFILES,breachingPodProfileById,breachingPodProfileForFaction} from '../shared/breaching-pod-catalog.mjs';
import {boardingPurchase,createBreachingPods,isBreachingPod,podProfile} from '../shared/breaching-pod-rules.mjs';
import {shuttleBoxes,shuttleDefence,shuttleInitiativeBonus,applyShuttleVolleys} from '../shared/flyer-shuttle.mjs';
import {interruptHangarOperations,fullHangarTurns} from '../shared/hangar-duration.mjs';
import {boardingScsCards} from '../shared/boarding-scs.mjs';
import {SECUNDUS} from '../shared/secundus.mjs';
import {WHITE_STAR} from '../shared/white-star.mjs';
const ship={id:'s',owner_id:'a',label:'Secundus',q:4,r:4,facing:0};

test('official Decurion SCS statistics and standard shuttle turning rules',()=>{
 const p=CENTAURI_BREACHING_POD;
 assert.deepEqual([p.cost,p.thrust,p.boxes,p.armour,p.initiativeBonus,p.offensiveBonus,p.turnFraction,p.turnDelayFraction,p.provisional],[40,9,16,2,9,0,1/3,1/3,false]);
 assert.deepEqual(p.defence,{forward:9,aft:9,port:8,starboard:8});
 assert.equal(p.source.sha256,'ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25');
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.defence));
});
test('race lookup is data-driven, exact and fails closed for unreviewed races',()=>{
 assert.deepEqual(BREACHING_POD_PROFILES,[CENTAURI_BREACHING_POD,NARN_BREACHING_POD,MINBARI_BREACHING_POD,EARTH_BREACHING_POD,NARN_ARMED_BREACHING_POD,RAIDER_MAKO_POD,DRAZI_SHALLANA_POD]);
 assert.equal(breachingPodProfileForFaction('Raiders'),RAIDER_MAKO_POD);
 assert.equal(breachingPodProfileForFaction('Drazi'),DRAZI_SHALLANA_POD);
 assert.equal(breachingPodProfileForFaction(' CENTAURI Republic '),CENTAURI_BREACHING_POD);
 assert.equal(breachingPodProfileForFaction('Centauri'),CENTAURI_BREACHING_POD);
 assert.equal(breachingPodProfileForFaction('non-Centauri'),null);
 assert.equal(podProfile(WHITE_STAR),MINBARI_BREACHING_POD);
 assert.throws(()=>boardingPurchase(WHITE_STAR,{shuttles:1}));
 assert.equal(podProfile({...SECUNDUS,hangar:{lifeboats:8}}),null);
 assert.throws(()=>boardingPurchase({...SECUNDUS,faction:'Unverified Race'},{shuttles:1}));
 assert.equal(breachingPodProfileById('unknown'),null);
});
test('new pods use verified stats, cost and damage track; old saved pods remain recognisable with unchanged stats',()=>{
 const purchase=boardingPurchase(SECUNDUS,{shuttles:1,assault:1});
 assert.equal(purchase.points,90);assert.equal(purchase.marineTotal,8);
 const pods=createBreachingPods(ship,purchase);
 for(const pod of pods){
  assert.equal(pod.craftType,CENTAURI_BREACHING_POD.id);
  assert.ok(isBreachingPod(pod));assert.equal(shuttleBoxes(pod),16);
  assert.deepEqual(shuttleDefence(pod),CENTAURI_BREACHING_POD.defence);
  assert.equal(shuttleInitiativeBonus(pod),9);
  assert.equal(applyShuttleVolleys(pod,{shuttleDamage:0},{damage:5}).state.shuttleDamage,3);
 }
 const legacy=JSON.parse(JSON.stringify({...pods[0],id:'legacy',craftType:LEGACY_CENTAURI_POD.id,stats:LEGACY_CENTAURI_POD,damage:4,marineLoaded:false}));
 assert.ok(isBreachingPod(legacy));assert.equal(shuttleBoxes(legacy),10);
 assert.equal(breachingPodProfileById(legacy.craftType),LEGACY_CENTAURI_POD);
 assert.equal(applyShuttleVolleys(legacy,{shuttleDamage:4},{damage:5}).state.shuttleDamage,6);
 assert.deepEqual(boardingScsCards([pods[0],legacy]).map(c=>[c.boxes,c.damage]),[[16,0],[10,4]]);
 assert.equal(legacy.marineLoaded,false);
 assert.equal(podProfile(SECUNDUS),CENTAURI_BREACHING_POD);
 assert.equal(isBreachingPod({craftType:'minbari-combat-flyer'}),false);
});

test('docking-link interruptions recognise both verified and legacy pods, but not ordinary shuttles',()=>{
 const craft=[CENTAURI_BREACHING_POD,LEGACY_CENTAURI_POD,{id:'ordinary-shuttle'}].map(p=>({carrierId:'s',status:'aboard',marineLoaded:false,craftType:p.id,recoveredTurn:1}));
 const state={shuttles:craft,turn:2};interruptHangarOperations(state,ship);interruptHangarOperations(state,ship);
 assert.deepEqual(craft.map(c=>c.hangarInterruptedTurns??0),[1,1,0]);
 assert.deepEqual(craft.map(c=>fullHangarTurns(c,3)),[1,1,2]);
});

import {hullProfile} from '../shared/hull-registry.mjs';
import {jammerBlocksLink} from '../shared/advanced-defences.mjs';
import {moveShuttle,newShuttleMovement,shuttleMovementOptions} from '../shared/small-craft-movement.mjs';
test('Atlas of EA Wars pp 9–10: racial profiles, purchase costs, limits and damage tracks',()=>{
 const n=hullProfile('narn-tloth-v3-2e-sf'),m=hullProfile('minbari-torotha-v2-2e-sf');
 assert.equal(podProfile(n),NARN_BREACHING_POD);assert.equal(podProfile(m),MINBARI_BREACHING_POD);
 for(const [h,p,limit,price,track,armour,thrust,init,def] of [[n,NARN_BREACHING_POD,4,40,19,4,5,8,10],[m,MINBARI_BREACHING_POD,2,60,21,4,8,10,8]]){
  const purchase=boardingPurchase(h,{assault:limit});
  assert.equal(purchase.capacity,limit);assert.equal(purchase.points,price*limit);assert.equal(purchase.profile,p);
  assert.throws(()=>boardingPurchase(h,{assault:limit+1}));
  const craft=createBreachingPods(ship,purchase);
  assert.equal(craft.length,limit);
  for(const c of craft){assert.ok(isBreachingPod(c));assert.equal(shuttleBoxes(c),track);assert.equal(shuttleEffectiveThrust(c),thrust);assert.equal(shuttleInitiativeBonus(c),init);assert.equal(shuttleDefence(c).port,def);assert.equal(applyShuttleVolleys(c,{shuttleDamage:0},{damage:armour+1}).state.shuttleDamage,1);}
 }
 assert.equal(boardingPurchase(n,{shuttles:1}).points,50);
 assert.equal(breachingPodProfileForFaction(' Minbari Federation '),MINBARI_BREACHING_POD);
 assert.equal(breachingPodProfileForFaction('Narn'),NARN_BREACHING_POD);
});
test('damage thresholds apply to movement without changing serialized base statistics',()=>{
 for(const [p,marks,expected] of [[CENTAURI_BREACHING_POD,[0,2,3,6,9,12,15],[9,9,8,7,6,5,4]],[MINBARI_BREACHING_POD,[0,7,8,15,16,20],[8,8,7,7,6,6]],[NARN_BREACHING_POD,[0,8,16,18],[5,5,5,5]],[LEGACY_CENTAURI_POD,[0,8],[6,6]]]){
  assert.deepEqual(marks.map(damage=>shuttleEffectiveThrust({craftType:p.id,stats:p,damage})),expected);
 }
 const c={craftType:MINBARI_BREACHING_POD.id,stats:MINBARI_BREACHING_POD,status:'deployed',damage:16,q:0,r:0,speed:3,facing:1,motionFacing:0};
 newShuttleMovement(c,3);
 assert.equal(moveShuttle(c,{type:'speed',change:6}).speed,9);
 assert.throws(()=>moveShuttle(c,{type:'speed',change:7}));
 assert.ok(shuttleMovementOptions(c).some(o=>o.action.type==='turn'&&o.action.retainPivot));
 assert.equal(moveShuttle(c,{type:'turn',direction:1,retainPivot:true}).facing,2);
 assert.throws(()=>moveShuttle({...c,craftType:NARN_BREACHING_POD.id,stats:NARN_BREACHING_POD},{type:'speed',change:1}));
 assert.equal(podCannotCombatPivot(c),true);
 assert.equal(c.stats.thrust,8);
});
test('Ronati jammer blocks conventional opponents but not Minbari or fellow pods',()=>{
 const c={kind:'shuttle',craftType:MINBARI_BREACHING_POD.id,stats:MINBARI_BREACHING_POD,status:'deployed'};
 const n={kind:'shuttle',craftType:NARN_BREACHING_POD.id,stats:NARN_BREACHING_POD,status:'deployed'};
 assert.equal(jammerBlocksLink(n,c,1),true);assert.equal(jammerBlocksLink(c,c,1),false);
 assert.equal(jammerBlocksLink({libraryId:'minbari-torotha-v2-2e-sf'},c,1),false);
 assert.equal(jammerBlocksLink({libraryId:'narn-tloth-v3-2e-sf'},c,1),true);
 assert.equal(jammerBlocksLink(n,{...c,status:'destroyed'},1),false);
});
