import test from 'node:test';
import assert from 'node:assert/strict';
import {engineCriticalOutcome,sensorCriticalLoss,commandCriticalOutcome} from '../shared/system-critical-outcomes.mjs';
import {unreliableTurnChecks,unreliableCriticalOutcome,resolveUnreliableTurn,unreliableTurnEffects,offensiveMisfire,preExistingDamagePlan} from '../shared/unreliable-systems.mjs';
import {CENTAURI_STAGE4_CANDIDATES as candidates} from '../shared/centauri-stage4-source.mjs';
const systems=['command','sensor','engine','reactor','hangar','structure','thruster','weapon','jump-engine'].map(kind=>({id:kind,kind,section:'primary',verified:true,boxes:10,armour:kind==='structure'?7:4}));
function fixture(index){
 const hull={...candidates[index],traits:candidates[index].traitsPrinted,scs:{systems}};
 const trial={libraryId:hull.id,condition:{damage:{tracks:Object.fromEntries(systems.map(s=>[s.id,{marked:0}]))},effects:{engineLoss:3,sensorLoss:2},repairableCriticals:[]}};
 return {hull,trial};
}
test('ordinary charts retain threshold and combined critical outcomes',()=>{
 assert.deepEqual([14,15,20,21,27,28].map(engineCriticalOutcome),[{engineLoss:0,requiresSecondary:false},{engineLoss:2,requiresSecondary:false},{engineLoss:2,requiresSecondary:false},{engineLoss:0,requiresSecondary:true},{engineLoss:0,requiresSecondary:true},{engineLoss:2,requiresSecondary:true}]);
 assert.deepEqual([14,15,18,19,22,23,26,27].map(sensorCriticalLoss),[0,1,1,2,2,3,3,4]);
 assert.equal(commandCriticalOutcome(8).ewLock,true);assert.equal(commandCriticalOutcome(9).initiativeLoss,1);assert.equal(commandCriticalOutcome(14).fireControlLoss,1);assert.equal(commandCriticalOutcome(17).sensorLoss,2);assert.equal(commandCriticalOutcome(20).sensorLoss,0);assert.equal(commandCriticalOutcome(23).majorCommunications,true);assert.equal(commandCriticalOutcome(24).disabled,true);
});
test('only the printed primary systems fluctuate; base, marked and vulnerability modifiers stack',()=>{
 for(const [i,kinds] of [[0,['command','sensor']],[1,[]],[2,['engine']]]){
  const {hull,trial}=fixture(i);trial.condition.damage.tracks.command.marked=3;
  const checks=unreliableTurnChecks(hull,trial,1);assert.deepEqual(checks.map(c=>c.kind),kinds);
  if(i===0){assert.equal(checks[0].modifier,5);assert.equal(checks[1].modifier,2);}
  if(i===2){trial.condition.damage.tracks.engine.marked=10;assert.deepEqual(unreliableTurnChecks(hull,trial,1),[]);}
 }
});
test('temporary critical overlays stack only for their turn and never alter permanent damage or repair records',()=>{
 const {hull,trial}=fixture(0),before=structuredClone(trial);
 const dice=[20,17];const r=resolveUnreliableTurn(hull,trial,4,()=>dice.shift());
 assert.deepEqual(trial,before);assert.deepEqual(r.trial.condition,before.condition);
 assert.deepEqual(unreliableTurnEffects(r.trial,4),{engineLoss:0,sensorLoss:4,initiativeLoss:4,fireControlLoss:0,ewLock:false,offensiveLimited:true,commandDisabled:false,engineShort:null});
 assert.equal(unreliableTurnEffects(r.trial,5).sensorLoss,0);
 assert.deepEqual(resolveUnreliableTurn(hull,r.trial,4,()=>{throw Error('rerolled')}).results,[]);
 assert.equal(unreliableTurnEffects(JSON.parse(JSON.stringify(r.trial)),4).initiativeLoss,4);
});
test('engine secondary roll is unmodified and takes effect only on current turn',()=>{
 const {hull,trial}=fixture(2);trial.condition.damage.tracks.engine.marked=6;
 const [check]=unreliableTurnChecks(hull,trial,2);assert.equal(check.modifier,8);
 assert.equal(unreliableCriticalOutcome(check,20).requiresSecondary,true);
 assert.deepEqual(unreliableCriticalOutcome(check,20,14).effects,{engineLoss:2,engineShort:'off'});
 assert.deepEqual(unreliableCriticalOutcome(check,20,15).effects,{engineLoss:2,engineShort:'runaway'});
 const values=[20,14];const r=resolveUnreliableTurn(hull,trial,2,()=>values.shift());assert.equal(unreliableTurnEffects(r.trial,2).engineShort,'off');assert.equal(unreliableTurnEffects(r.trial,3).engineShort,null);
 assert.deepEqual(r.trial.condition,trial.condition);
});
test('only offensive fire rolls misfire; each twin or sustained firing event uses fresh dice',()=>{
 const {hull}=fixture(1);const shot={role:'offensive',mountId:'weapon',gun:1};const dice=[1,2,1,10];const die=s=>{assert.equal(s,10);return dice.shift();};
 assert.deepEqual(offensiveMisfire(hull,shot,die),{roll:1,misfired:true});
 assert.deepEqual(offensiveMisfire(hull,{...shot,gun:2},die),{roll:2,misfired:false});
 assert.deepEqual(offensiveMisfire(hull,{...shot,mode:'Sustained'},die),{roll:1,misfired:true});
 assert.deepEqual(offensiveMisfire(hull,{...shot,mode:'Sustained',followUp:true},die),{roll:10,misfired:false});
 for(const [h,s] of [[hull,{role:'defensive'}],[fixture(0).hull,shot]])assert.deepEqual(offensiveMisfire(h,s,()=>{throw Error('unexpected roll')}),{roll:null,misfired:false});
});
test('pre-existing damage plan exempts printed systems, includes structure and applies six minimum without editing tracks',()=>{
 const {hull,trial}=fixture(1),damage=trial.condition.damage,before=structuredClone(damage);const values=[6,3,5,6];
 const plan=preExistingDamagePlan(hull,damage,s=>{assert.equal(s,6);return values.shift();});
 assert.deepEqual(plan.map(p=>p.systemId),['structure','thruster','weapon','jump-engine']);
 assert.deepEqual(plan.map(p=>p.netBeforeCapacity),[1,0,1,2]);assert.equal(plan[0].volley,8);
 assert.deepEqual(damage,before);assert.deepEqual(preExistingDamagePlan(hull,{...damage,preExistingDamageRolls:[]},()=>{throw Error('rerolled')}),[]);
 assert.deepEqual(preExistingDamagePlan(fixture(2).hull,damage,()=>{throw Error('unexpected roll')}),[]);
});

import {newCondition,effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
test('actual condition projection applies current-turn effects independently of permanent criticals',()=>{
 const libraryId='centauri-vorchan-v3-2e-sf',hull={...hullProfile(libraryId),traits:['vulnerable-to-criticals','communications-problems','sensor-fluctuations']};
 const trial={libraryId,condition:newCondition(libraryId),ewAllocation:{turn:1,defensive:2,offensive:{b:3},elint:{}}};
 trial.condition.effects.sensorLoss=1;
 trial.condition.effects.initiativeLoss=1;
 const before=structuredClone(trial),baseline=effectiveCondition(trial,2),rolls=[20,17];
 const r=resolveUnreliableTurn(hull,trial,2,()=>rolls.shift());
 const current=effectiveCondition(r.trial,2);assert.equal(current.sensorStrength,baseline.sensorStrength-4);assert.equal(current.initiativeModifier,baseline.initiativeModifier-4);assert.equal(current.offensiveLimited,true);
 assert.deepEqual(projectTrial(r.trial,2).condition,before.condition);
 assert.deepEqual(effectiveCondition(r.trial,3),effectiveCondition(before,3));
 const locked=resolveUnreliableTurn(hull,trial,2,()=>1).trial;
 assert.deepEqual(effectiveCondition(locked,2).ewLock,{turn:2,defensive:2,offensive:{b:3},elint:{}});
 trial.ewAllocation.offensive.b=5;assert.equal(effectiveCondition(locked,2).ewLock.offensive.b,3);
 assert.equal(effectiveCondition(locked,3).ewLock,null);
 assert.equal(effectiveCondition(resolveUnreliableTurn(hull,trial,1,()=>1).trial,1).ewLock,null);
});
test('temporary engine reduction and short combine with permanent effects; off takes precedence',()=>{
 const libraryId='centauri-vorchan-v3-2e-sf',hull={...hullProfile(libraryId),traits:['vulnerable-to-criticals','engine-fluctuations']};
 const trial={libraryId,condition:newCondition(libraryId)};trial.condition.effects.engineLoss=1;
 const baseline=effectiveCondition(trial,2);
 const r=resolveUnreliableTurn(hull,trial,2,()=>13);assert.equal(effectiveCondition(r.trial,2).freeThrust,baseline.freeThrust-2);
 assert.equal(effectiveCondition(r.trial,3).freeThrust,baseline.freeThrust);
 const sys=hull.scs.systems.find(s=>s.kind==='engine');trial.condition.damage.tracks[sys.id].marked=6;
 trial.condition.effects.engineShort={turn:2,mode:'runaway'};
 const rolls=[20,14];const short=resolveUnreliableTurn(hull,trial,2,()=>rolls.shift()).trial;
 assert.equal(effectiveCondition(short,2).engineShort,'off');assert.equal(effectiveCondition(short,2).freeThrust,0);
 assert.equal(effectiveCondition(short,3).engineShort,null);
 assert.equal(short.condition.effects.engineShort.mode,'runaway');
});
