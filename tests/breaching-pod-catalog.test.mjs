import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_BREACHING_POD,LEGACY_CENTAURI_POD,BREACHING_POD_PROFILES,breachingPodProfileById,breachingPodProfileForFaction} from '../shared/breaching-pod-catalog.mjs';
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
 assert.deepEqual(BREACHING_POD_PROFILES,[CENTAURI_BREACHING_POD]);
 assert.equal(breachingPodProfileForFaction(' CENTAURI Republic '),CENTAURI_BREACHING_POD);
 assert.equal(breachingPodProfileForFaction('Centauri'),CENTAURI_BREACHING_POD);
 assert.equal(breachingPodProfileForFaction('non-Centauri'),null);
 assert.equal(podProfile(WHITE_STAR),null);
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
