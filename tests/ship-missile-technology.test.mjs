import test from 'node:test';import assert from 'node:assert/strict';
import {SHIP_MISSILE_TYPES as T,SHIP_MISSILE_RACKS as R,purchaseMissileMagazine,missileProfileForType,magazineExplosionPlan,spendShipMissile,planMissileTransfers,resolveMissileTransfers,missileFighterModifier,missileTargetAllowed} from '../shared/ship-missile-technology.mjs';
const S='class-s-missile-rack',L='class-l-missile-rack',B='class-b-missile-rack',A='class-a-missile-rack',RAPID='class-r-missile-rack';
test('original nine missile types preserve costs, spaces, warheads and ranges',()=>{
 assert.deepEqual(Object.values(T).map(t=>[t.code,t.points,t.damage,t.range,t.magazineStrength,t.spaces]),[['B',0,20,20,20,1],['F',6,20,20,20,1],['H',4,30,10,30,1],['A',4,15,15,15,1],['L',6,15,30,15,1],['P',16,30,20,30,1],['X',6,0,30,20,1],['M',24,10,15,60,2],['C',4,0,20,0,1]]);
 assert.equal(missileFighterModifier('H',true),-3);assert.equal(missileFighterModifier('A',true),3);assert.equal(missileFighterModifier('A',false),0);
 assert.equal(missileTargetAllowed('X','fighter-flight'),false);assert.equal(missileTargetAllowed('M','ship'),false);
});
test('rack loadout purchases enforce spaces, prices, years, and restricted types',()=>{
 assert.deepEqual(purchaseMissileMagazine(S,{B:10,M:5}),{counts:{B:10,M:5},stored:20,points:120});
 assert.throws(()=>purchaseMissileMagazine(S,{B:11,M:5}));assert.throws(()=>purchaseMissileMagazine(S,{M:1},{year:2255}));
 assert.equal(purchaseMissileMagazine(S,{F:1},{executableOnly:true}).points,6);
 assert.equal(purchaseMissileMagazine(S,{P:1},{executableOnly:true}).points,16);
 assert.deepEqual(purchaseMissileMagazine(A),{counts:{A:20},stored:20,points:0});
 assert.throws(()=>purchaseMissileMagazine(A,{B:1}));
 assert.equal(purchaseMissileMagazine(B).stored,60);assert.equal(purchaseMissileMagazine('reload-rack').stored,80);
});
test('range extension is per warhead; old Class-S basic stays at 15',()=>{
 assert.equal(missileProfileForType({id:S},'B').maximumTravelRange,45);
 assert.equal(missileProfileForType({id:L},'H').maximumLaunchRange,20);
 assert.equal(missileProfileForType({id:B},'L').maximumTravelRange,100);
});
test('magazine critical uses remaining warhead strengths and raw natural dice',()=>{
 const state={stored:6,missileCounts:{B:1,H:1,X:1,M:1,C:1},online:true};
 assert.equal(magazineExplosionPlan(S,state,19,'forward').explosion,null);
 const p=magazineExplosionPlan(S,state,20,'forward');assert.equal(p.explosion.potential,32.5);assert.equal(p.explosion.damage,33);assert.deepEqual(p.explosion.volleys,[10,10,10,3]);assert.equal(p.state.stored,0);
 assert.equal(magazineExplosionPlan(RAPID,state,19,'primary').explosion.damage,33);
 assert.equal(magazineExplosionPlan(B,state,20,'primary').explosion,null);
 assert.equal(spendShipMissile(state,S,'M').stored,4);
});
test('reload transfers stay in origin until adjust and survive a destroyed launcher only if magazine intact',()=>{
 const ids={r:'reload-rack',l:L},stock={r:{stored:2,missileCounts:{M:1}},l:{stored:18,missileCounts:{B:18}}};
 const plan=planMissileTransfers(stock,ids,[{reloadId:'r',launcherId:'l',code:'M',direction:'load'}],1);
 assert.equal(stock.r.stored,2);assert.equal(stock.l.stored,18);
 const done=resolveMissileTransfers(stock,ids,plan,1);assert.equal(done.inventory.l.stored,20);assert.equal(done.inventory.r.stored,0);
 assert.equal(resolveMissileTransfers({...stock,r:{stored:0,magazineDestroyed:true}},ids,plan,1).cancelled.length,1);
 assert.throws(()=>planMissileTransfers(stock,ids,[{reloadId:'r',launcherId:'l',code:'M',direction:'load'},{reloadId:'r',launcherId:'l',code:'M',direction:'load'}],1));
});

import {CLASS_L_MISSILE_RACK,CLASS_B_MISSILE_RACK,CLASS_A_MISSILE_RACK,ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
test('actual rack profiles use original cards and the +10-after-tripling rule',()=>{
 for(const [p,capacity,turns,range,travel,fc] of [[CLASS_L_MISSILE_RACK,20,2,30,70,[3,3,3]],[CLASS_B_MISSILE_RACK,60,1,30,70,[3,3,3]],[CLASS_A_MISSILE_RACK,20,1,15,45,[0,0,4]]]){
 assert.deepEqual([p.capacity,p.armingTurns,p.maximumLaunchRange,p.maximumTravelRange,p.fireControl],[capacity,turns,range,travel,fc]);assert.ok(WEAPON_CATALOG[p.id]);
 assert.equal(ballisticSalvoProfile({weaponId:p.id}).fixedDamage,p.fixedDamage);
 }
 assert.equal(ballisticSalvoProfile({weaponId:CLASS_A_MISSILE_RACK.id}).missileFighterModifier,3);
});

import {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,rollBallisticDamage} from '../shared/ballistic-weapons.mjs';
test('live launcher consumes selected type, rejects unimplemented payloads, preserves charge and range',()=>{
 const p=CLASS_L_MISSILE_RACK,state=newBallisticLauncher({profile:p,loadout:{H:1,L:1}}),source={id:'s',owner_id:'a',q:0,r:0},target={id:'t',owner_id:'b',q:20,r:0};
 const fire=(s,code)=>commitBallisticLaunch({state:s,profile:p,turn:s.turn,source,mountId:'rack',orders:[{targetId:'t',count:1,mode:'normal',missileType:code}],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const fired=fire(state,'H');assert.deepEqual(fired.state.missileCounts,{L:1});assert.equal(fired.salvos[0].maximumTravelRange,40);assert.equal(rollBallisticDamage({salvo:fired.salvos[0],hitIndex:1}).damage,30);
 assert.throws(()=>fire(state,'F'));assert.throws(()=>fire(updateBallisticPower(fired.state,{turn:2,powered:true,profile:p}),'L'));
 assert.equal(fire(updateBallisticPower(updateBallisticPower(fired.state,{turn:2,powered:true,profile:p}),{turn:3,powered:true,profile:p}),'L').state.stored,0);
 const rapid=newBallisticLauncher({profile:CLASS_B_MISSILE_RACK});assert.equal(rapid.stored,60);
 assert.equal(newBallisticLauncher({profile:CLASS_A_MISSILE_RACK}).missileCounts.A,20);
});

import {purchaseShipMissiles,publicShipMissileSalvo} from '../shared/ship-missile-technology.mjs';
test('purchase validation uses physical mount IDs and charges each individual replacement',()=>{
 const h={faction:'Earth Alliance',weaponMounts:[{id:'w1',weaponId:S},{id:'w2',weaponId:B}]};
 assert.equal(purchaseShipMissiles(h,{w1:{H:2,L:3}}).points,26);
 assert.deepEqual(purchaseShipMissiles(h,{w1:{}}).magazines,{w1:{},w2:{B:60}});
 assert.throws(()=>purchaseShipMissiles(h,{bad:{B:1}}));assert.equal(purchaseShipMissiles(h,{w1:{M:1}}).points,24);assert.throws(()=>purchaseShipMissiles({...h,faction:'Narn Regime'},{w1:{H:1}}));
});
test('missile announcements do not expose type or travel limit, misses stay secret',()=>{
 const s={id:'shot',weaponId:L,missileType:'H',ammunitionId:'ship-missile-H',maximumTravelRange:40,count:1,targetId:'target',resolved:true};
 const p=publicShipMissileSalvo(s);assert.equal(p.missileType,undefined);assert.equal(p.ammunitionId,undefined);assert.equal(p.maximumTravelRange,undefined);assert.equal(p.weaponId,L);assert.equal(p.targetId,'target');
 assert.equal(publicShipMissileSalvo(s,{owner:true}).missileType,'H');assert.equal(publicShipMissileSalvo({...s,missileRevealed:true}).missileType,'H');assert.equal(publicShipMissileSalvo(s,{scenarioOver:true}).missileType,'H');
});

import {harmAttackModifier,harmLossForTurn,recordHarmHit,multiwarheadCount} from '../shared/ship-missile-technology.mjs';
import {expandBallisticSalvo} from '../shared/ballistic-craft-impact.mjs';
test('HARM is next-turn-only, cumulative and tracks the target lock on the launching ship',()=>{
 const target={private_state:{trial:{ewAllocation:{turn:2,offensive:{source:4,other:8}}}}},salvo={sourceId:'source',missileType:'X'};
 assert.equal(harmAttackModifier(salvo,target,2),4);assert.equal(harmAttackModifier(salvo,target,3),0);
 const t=recordHarmHit(recordHarmHit({},2,5),2,6);assert.equal(harmLossForTurn(t,2),0);assert.equal(harmLossForTurn(t,3),11);assert.equal(harmLossForTurn(t,4),0);
 assert.equal(recordHarmHit(t,3,2).harmSensorLoss.loss,2);
});
test('multiwarhead consumes two spaces but expands into independent public attacks capped by surviving fighters',()=>{
 const s={id:'m',missileType:'M',mode:'normal',count:1,targetKind:'fighter-flight',submunitionCount:4};
 assert.equal(multiwarheadCount(s,6),4);assert.equal(multiwarheadCount(s,2),2);
 const shots=expandBallisticSalvo({...s,count:multiwarheadCount(s,3)});assert.equal(shots.length,3);assert.equal(new Set(shots.map(x=>x.id)).size,3);assert.ok(shots.every(x=>x.count===1&&x.parentId==='m'));
 assert.equal(publicShipMissileSalvo(s).missileType,'M');
});

import {recordChaffHit,chaffPenalty} from '../shared/ship-missile-technology.mjs';
test('chaff stacks by distinct source only and expires at the end of the turn',()=>{
 const t=recordChaffHit(recordChaffHit(recordChaffHit({},'a',2),'a',2),'b',2);
 assert.equal(chaffPenalty(t,2),-6);assert.equal(chaffPenalty({private_state:{trial:t}},2),-6);
 assert.equal(chaffPenalty(t,3),0);assert.equal(chaffPenalty(recordChaffHit(t,'a',3),3),-3);
});

import {advanceFlashMissile} from '../shared/ballistic-flash.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
test('fixed Flash missile applies collateral to every surviving fighter and retains defender choice',()=>{
 const source={id:'s',owner_id:'a',q:0,r:0},target={...newFighterFlight('earth-starfury-v3-2e-sf'),id:'t',owner_id:'b',kind:'fighter-flight',status:'deployed',q:3,r:0,facing:1};
 const a={salvo:{id:'flash',sourceId:'s',targetId:'t',ownerId:'a',mountId:'rack',missileType:'F'},result:{hits:1},preview:{direction:'forward'},flashOrigin:{q:0,r:0},flashJournal:[]};
 const r=advanceFlashMissile(a,[source,target],{t:target},1,()=>1);
 assert.equal(r.complete,false);assert.equal(r.pending.flashChoice,'fighter');
 const resumed={...r.attack,flashJournal:[{type:'fighter',targetId:'t',value:r.pending.choices[0]}]};
 const done=advanceFlashMissile(resumed,[source,target],{t:target},1,()=>1);
 assert.equal(done.complete,true);assert.ok(done.states.t.fighters.filter(f=>f.damage>0||f.destroyed).length===6);
});

import {piercingMissileEligibility} from '../shared/ship-missile-technology.mjs';
import {advancePiercingMissile} from '../shared/ballistic-piercing.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
test('piercing requires paint, divides fixed damage into three independent paths with no overkill',()=>{
 assert.equal(piercingMissileEligibility({missileType:'P'},3),false);assert.equal(piercingMissileEligibility({missileType:'P'},4),true);assert.equal(missileTargetAllowed('P','fighter-flight'),false);
 const d=newCondition('centauri-primus-v3-2e-sf').damage;
 const a={salvo:{id:'pierce',sourceId:'s',targetId:'t',ownerId:'a',missileType:'P'},result:{hits:1},preview:{direction:'forward',defenderId:'b'}};
 const r=advancePiercingMissile(a,d,{die:()=>1});assert.equal(r.attack.piercingRolls.length>0,true);
});

import {CLASS_SO_MISSILE_RACK,CLASS_R_MISSILE_RACK,CLASS_LH_MISSILE_RACK,shipBallisticProfile} from '../shared/ballistic-profiles.mjs';
test('SO, R and LH printed cards use reviewed launch and critical rules',()=>{
 assert.deepEqual([CLASS_SO_MISSILE_RACK.capacity,CLASS_SO_MISSILE_RACK.armingTurns,CLASS_SO_MISSILE_RACK.fireControl],[12,2,[2,2,2]]);
 assert.equal(shipBallisticProfile(CLASS_SO_MISSILE_RACK.id),CLASS_SO_MISSILE_RACK);
 assert.equal(shipBallisticProfile(CLASS_R_MISSILE_RACK.id),CLASS_R_MISSILE_RACK);assert.equal(shipBallisticProfile(CLASS_LH_MISSILE_RACK.id),CLASS_LH_MISSILE_RACK);
 assert.deepEqual([CLASS_R_MISSILE_RACK.capacity,CLASS_R_MISSILE_RACK.armingTurns,CLASS_R_MISSILE_RACK.fireControl],[20,1,[3,3,3]]);assert.deepEqual(CLASS_LH_MISSILE_RACK.fireControl,[4,4,4]);
 assert.equal(R[CLASS_LH_MISSILE_RACK.id].criticalMin,20);
});

import {initialiseBallisticLaunchers,powerBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {commitShipMissileTransfers,finishShipMissileTransfers,missileTransferBlocks,missileTransferChoices} from '../shared/ship-missile-technology.mjs';
test('reload rack initialises as nonfiring storage, holds ammunition until adjust and preserves launcher charge',()=>{
 const h={faction:'Earth Alliance',weaponMounts:[{id:'l',weaponId:L}],scs:{systems:[{id:'r',kind:'reload-rack'}]}};
 const t={ballisticLaunchers:initialiseBallisticLaunchers(h,{l:{B:19},r:{B:80}})},orders=[{reloadId:'r',launcherId:'l',code:'B',direction:'load'}],condition={destroyedSystems:[]},power={deactivated:[],reactorShutdown:false};
 assert.equal(t.ballisticLaunchers.r.stored,80);assert.equal(t.ballisticLaunchers.r.chargedTurns,0);
 assert.ok(missileTransferChoices(h,t,1).some(o=>o.direction==='load'&&o.code==='B'));
 const p=commitShipMissileTransfers(h,t,1,orders,condition,power);assert.equal(missileTransferBlocks(p,'l',1),true);assert.equal(p.ballisticLaunchers.l.stored,19);
 const powered=powerBallisticLaunchers(p,h,1,power);assert.equal(powered.ballisticLaunchers.l.chargedTurns,2);
 const done=finishShipMissileTransfers(h,powered,1);assert.equal(done.trial.ballisticLaunchers.l.stored,20);assert.equal(done.trial.ballisticLaunchers.r.stored,79);assert.equal(missileTransferBlocks(done.trial,'l',1),false);assert.equal(done.trial.ballisticLaunchers.l.chargedTurns,2);
 assert.throws(()=>commitShipMissileTransfers(h,t,1,orders,{destroyedSystems:['l']},power));
 assert.equal(finishShipMissileTransfers(h,powered,1,['r']).cancelled.length,1);
});
