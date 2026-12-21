import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGED_WEAPON_CATALOG,WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {rateReadiness,selectedFiringOption,firingInterval} from '../shared/weapon-rate-of-fire.mjs';
import {buildPulseDamage,advancedFireReadiness,sustainedDamage,commitAdvancedFire,verifiedSustainedConditions,advancedModeForCard} from '../shared/advanced-fire-resolution.mjs';
import {beamPlan,applyBeamPart} from '../shared/beam-damage.mjs';
import {initialVorchanDamage} from '../shared/vorchan-damage.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {createAdaptiveArmour,adaptiveOptions} from '../shared/adaptive-armour.mjs';
import {applyExposure} from '../shared/advanced-defences.mjs';
import {initialSustainedState,beginSustainedTurn,endSustainedWithoutShot,sustainedConfig} from '../shared/sustained-fire.mjs';
const pulsar=STAGED_WEAPON_CATALOG['molecular-pulsar'],laser=STAGED_WEAPON_CATALOG['improved-neutron-laser'],plasma=WEAPON_CATALOG['plasma-accelerator'];
const cfg=sustainedConfig({power:7,armingTurns:3,maxTurns:3});
const hist={lastFiredTurn:2,lastActivatedTurn:1};
const readyLaser=()=>{let s=initialSustainedState();for(let turn=1;turn<=3;turn++){s=beginSustainedTurn(cfg,s,{turn,power:14});if(turn<3)s=endSustainedWithoutShot(s);}return {advancedSystems:{sustained:{laser_1:s}},weaponReadiness:{laser_1:{1:{lastFiredTurn:-2,lastActivatedTurn:-1}}}}};
const cond={targetId:'enemy',inArc:true,lineOfSight:true,movementQualified:true};
test('the existing plasma charge and new rate of fire names select the same printed option',()=>{
 for(const n of [1,2,3])assert.deepEqual(selectedFiringOption(plasma,{chargeTurns:n}),selectedFiringOption(plasma,{rateOfFireTurns:n}));
 assert.throws(()=>firingInterval(plasma,{chargeTurns:1,rateOfFireTurns:2}),/Conflicting/);
 assert.throws(()=>firingInterval(plasma,{rateOfFireTurns:4}),/Invalid/);
 assert.equal(rateReadiness({weapon:plasma,history:hist,turn:3,order:{rateOfFireTurns:1}}).ready,true);
 assert.equal(rateReadiness({weapon:plasma,history:hist,turn:3,order:{rateOfFireTurns:3}}).ready,false);
});
test('molecular pulse mode remains one mode with two rates; consecutive fire selects 1 turn',()=>{
 assert.deepEqual(pulsar.modes,['Pulse']);
 const r=rateReadiness({weapon:pulsar,history:hist,turn:3,order:{rateOfFireTurns:2}});
 assert.equal(r.ready,true);assert.equal(r.turns,1);assert.equal(r.option.pulse.baseDice.sides,3);
 assert.equal(rateReadiness({weapon:pulsar,history:hist,turn:4,order:{rateOfFireTurns:2}}).turns,2);
 assert.equal(rateReadiness({weapon:pulsar,history:{...hist,lastActivatedTurn:3},turn:3,order:{rateOfFireTurns:1}}).ready,true);
 assert.equal(rateReadiness({weapon:pulsar,history:hist,turn:2,order:{rateOfFireTurns:1}}).ready,false);
});
test('pulse accuracy bonus and shield absorption are independent per pulse',()=>{
 const d=buildPulseDamage({weapon:pulsar,rateOfFireTurns:2,targetNumber:20,attackRoll:8,volleyRoll:5,shield:{id:'s',strength:2}});
 assert.equal(d.pulseCount,7);assert.equal(d.bonus,4);assert.deepEqual(d.pulseVolleys,Array(7).fill(8));assert.equal(d.shieldAbsorbed,14);
 const rapid=buildPulseDamage({weapon:pulsar,rateOfFireTurns:1,targetNumber:20,attackRoll:1,volleyRoll:3});
 assert.equal(rapid.pulseCount,3);assert.equal(rapid.bonus,0);
 const miss=buildPulseDamage({weapon:pulsar,rateOfFireTurns:2,targetNumber:5,attackRoll:6});assert.equal(miss.damage,0);
});
test('pulse critical damage reduction applies to each pulse, minimum one',()=>{
 const d=buildPulseDamage({weapon:pulsar,rateOfFireTurns:1,targetNumber:10,attackRoll:5,volleyRoll:3,damageLoss:2});
 assert.deepEqual(d.pulseVolleys,[8,8,8]);
 assert.deepEqual(buildPulseDamage({weapon:pulsar,rateOfFireTurns:1,targetNumber:10,attackRoll:5,volleyRoll:1,damageLoss:20}).pulseVolleys,[1]);
});
test('pulse damage plan pays conventional and adaptive armour again on the same system',()=>{
 const d=buildPulseDamage({weapon:pulsar,rateOfFireTurns:1,targetNumber:20,attackRoll:10,volleyRoll:2,adaptiveArmour:{allocated:{molecular:1}}});
 const plan=beamPlan(d,LIB.id,'forward');assert.equal(plan.length,2);
 const original=initialVorchanDamage(LIB.id);
 const args={state:original,damage:d,part:plan[0],location:{locationRoll:20,primaryRoll:1},incoming:'forward',armourPaid:[]};
 const a=applyBeamPart(args);assert.equal(a.requiresChoice,false);
 const b=applyBeamPart({...args,state:a.state,part:plan[1],armourPaid:a.trace.map(x=>x.systemId)});
 assert.equal(b.requiresChoice,false);assert.equal(a.trace[0].armour,b.trace[0].armour);assert.equal(b.trace[0].adaptiveArmour,1);
});
test('sustained arming validates server target conditions and normal fire cannot interrupt',()=>{
 const t=readyLaser(),args={weapon:laser,trial:t,mountId:'laser_1',turn:3,order:{mode:'Sustained'},conditions:cond};
 assert.equal(advancedFireReadiness(args).ready,true);
 assert.equal(advancedFireReadiness({...args,conditions:{...cond,inArc:false}}).ready,false);
 commitAdvancedFire(t,{weapon:laser,mountId:'laser_1',mode:'Sustained',targetId:'enemy',conditions:cond,hit:true,damage:{},trace:[]});
 t.advancedSystems.sustained.laser_1=beginSustainedTurn(cfg,t.advancedSystems.sustained.laser_1,{turn:4,power:14});
 assert.equal(advancedFireReadiness({...args,turn:4}).automaticHit,true);
 assert.equal(advancedFireReadiness({...args,turn:4,conditions:{...cond,movementQualified:false}}).ready,false);
 assert.throws(()=>advancedFireReadiness({...args,turn:4,conditions:{...cond,targetId:'other'}}),/switch/);
 assert.equal(advancedFireReadiness({...args,turn:4,order:{mode:'Raking'}}).ready,false);
});
test('sustained continuation suppresses already paid shield and armour but retains others',()=>{
 const t=readyLaser();
 const first=sustainedDamage({weapon:laser,trial:t,mountId:'laser_1',targetId:'enemy',damage:{damage:30,raking:10},shield:{id:'s',strength:2},adaptiveArmour:{allocated:{laser:1}}});
 assert.equal(first.damage,28);
 commitAdvancedFire(t,{weapon:laser,mountId:'laser_1',mode:'Sustained',targetId:'enemy',conditions:cond,hit:true,damage:first,trace:[{systemId:'primary_structure',armour:4}]});
 t.advancedSystems.sustained.laser_1=beginSustainedTurn(cfg,t.advancedSystems.sustained.laser_1,{turn:4,power:14});
 const next=sustainedDamage({weapon:laser,trial:t,mountId:'laser_1',targetId:'enemy',damage:{damage:30,raking:10},shield:{id:'s',strength:2},adaptiveArmour:{allocated:{laser:1}}});
 assert.equal(next.damage,30);assert.deepEqual(next.previousArmourPaid,['primary_structure']);assert.equal(next.exposureTurn,3);
 const newShield=sustainedDamage({weapon:laser,trial:t,mountId:'laser_1',targetId:'enemy',damage:{damage:30,raking:10},shield:{id:'other',strength:2}});
 assert.equal(newShield.damage,28);
});
test('a later first sustained hit releases exposure on that turn, only once',()=>{
 const t={advancedSystems:{adaptiveArmour:createAdaptiveArmour()}};
 const event={attackId:'laser',weaponCategory:'laser',continuationId:'laser-start-3'};
 applyExposure(t,{...event,turn:3,damageBeforeArmour:0});
 applyExposure(t,{...event,turn:4,damageBeforeArmour:12});
 applyExposure(t,{...event,turn:5,damageBeforeArmour:12});
 assert.equal(Object.keys(t.advancedSystems.adaptiveArmour.seen).length,1);
 assert.equal(adaptiveOptions(t.advancedSystems.adaptiveArmour,4).available.laser,0);
 assert.equal(adaptiveOptions(t.advancedSystems.adaptiveArmour,5).available.laser,1);
});
test('missing server movement history never qualifies continuation',()=>{
 const source={id:'a',q:0,r:0,facing:1,private_state:{trial:readyLaser()}},target={id:'enemy',q:3,r:0,facing:4},mount={id:'laser_1',arc:{start:330,end:30,verified:true}};
 const args={source,target,mount,turn:4};
 assert.equal(verifiedSustainedConditions(args).inArc,true);assert.equal(verifiedSustainedConditions(args).movementQualified,false);
 source.private_state.trial.advancedSystems.sustainedMovement={laser_1:{turn:4,targetId:'enemy',qualified:true}};
 assert.equal(verifiedSustainedConditions(args).movementQualified,true);
 assert.equal(verifiedSustainedConditions({...args,turn:5}).movementQualified,false);
});
test('staged resolution adapters cannot add a fake firing mode to a card',()=>{
 assert.equal(advancedModeForCard(pulsar,'Pulse').resolution,'pulse');
 assert.equal(advancedModeForCard(pulsar,'Rapid'),null);
 assert.equal(advancedModeForCard(laser,'Sustained').resolution,'sustained');
 assert.equal(advancedModeForCard(plasma,'Pulse'),null);
});

test('linked pulse guns multiply the shared count before independent protection',()=>{
 const weapon={...pulsar,linkedGuns:2};
 const d=buildPulseDamage({weapon,rateOfFireTurns:2,targetNumber:20,attackRoll:8,volleyRoll:5,shield:{id:'s',strength:2}});
 assert.equal(d.pulseCount,14);
 assert.deepEqual(d.pulseVolleys,Array(14).fill(8));
 assert.equal(d.shieldAbsorbed,28);
 assert.equal(beamPlan(d,LIB.id,'forward').length,14);
 assert.throws(()=>buildPulseDamage({weapon:{...weapon,linkedGuns:0},rateOfFireTurns:2,targetNumber:20,attackRoll:8,volleyRoll:5}),/linked gun/);
});

test('reviewed tri-phasic cards journal each linked pulse and bypass shield protection',async()=>{
 const {confederationTriPhasicCard}=await import('../shared/confederation-weapon-profiles.mjs');
 const {shipDamageDice}=await import('../shared/ship-damage-dice.mjs');
 for(const [mark,base,maximum] of [['XV',14,6],['XXI',20,7]]){
  const weapon=confederationTriPhasicCard(mark);
  const rolls=[];
  const journal=shipDamageDice(weapon,{mode:'Pulse',rateOfFireTurns:2,targetNumber:30,roll:1},sides=>{rolls.push(sides);return 1;});
  assert.equal(journal.pulseDamageDice.length,maximum*2);
  assert.equal(rolls.length,1+maximum*2);
  const result=buildPulseDamage({weapon,rateOfFireTurns:2,targetNumber:30,attackRoll:1,...journal,shield:{strength:100},damageLoss:2});
  assert.deepEqual(result.pulseVolleys,Array(maximum*2).fill(base+1));
  assert.throws(()=>buildPulseDamage({weapon,rateOfFireTurns:2,targetNumber:30,attackRoll:1,volleyRoll:1,pulseDamageDice:[]}),/journal/);
 }
 assert.throws(()=>confederationTriPhasicCard('unknown'),/Unreviewed/);
});
