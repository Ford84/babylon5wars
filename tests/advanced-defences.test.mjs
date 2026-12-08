import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {defenceState,shieldForAttack,defensiveDamage,applyDefensiveCritical,applyExposure,commitAdaptiveDecision,adaptiveDecisionRequired,defenceRange,jammerBlocksLink} from '../shared/advanced-defences.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {beamPlan} from '../shared/beam-damage.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const cards=JSON.parse(readFileSync(new URL('../ship-imports/white-star/weapons.source.json',import.meta.url)));
const hull={...raw,weapons:raw.weapons.map(w=>({...w,...cards.find(c=>c.id===w.id)}))};
const unit=()=>({id:'ws',q:4,r:4,facing:1,private_state:{trial:{libraryId:hull.id,advancedSystems:initialiseAdvancedState(hull),condition:{damage:{tracks:{}}},powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}});
const t=u=>u.private_state.trial;
test('actual v3 shield geometry protects port and starboard and respects roll',()=>{
 const target=unit(),port={id:'p',q:4,r:3},starboard={id:'s',q:4,r:5};
 const a=shieldForAttack({attacker:port,target,hull,turn:1}),b=shieldForAttack({attacker:starboard,target,hull,turn:1});assert.equal(a.id,'shield_port');assert.equal(b.id,'shield_starboard');assert.equal(a.strength,2);
 target.public_state={rolled:true};assert.equal(shieldForAttack({attacker:port,target,hull,turn:1}).id,'shield_starboard');
});
test('range-zero fighter passes under a shield; same-hex ship does not',()=>{
 const target=unit(),attacker={id:'a',q:4,r:4,kind:'fighter-flight',sameHexPrevious:{ws:{shooter:{q:4,r:3},target:{q:4,r:4}}}};
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);
 assert.equal(shieldForAttack({attacker:{...attacker,kind:'ship'},target,hull,turn:1}).strength,2);
});
test('shield deactivation and destruction use actual power and damage tracks',()=>{
 const target=unit(),attacker={id:'a',q:4,r:3};t(target).powerAllocation.deactivated=['shield_port'];
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);t(target).powerAllocation.deactivated=[];t(target).condition.damage.tracks.shield_port={marked:6};
 assert.equal(shieldForAttack({attacker,target,hull,turn:1}),null);
});
test('shield critical chart applies loss, no absorption, and both cumulatively',()=>{
 const a=t(unit()).advancedSystems;
 assert.deepEqual(applyDefensiveCritical(a,'shield_port','shield',15),[]);
 applyDefensiveCritical(a,'shield_port','shield',16);assert.equal(a.shields.shield_port.criticalLoss,1);
 applyDefensiveCritical(a,'shield_port','shield',20);assert.equal(a.shields.shield_port.absorptionDisabled,true);
 applyDefensiveCritical(a,'shield_port','shield',25);assert.equal(a.shields.shield_port.criticalLoss,2);
});
test('jammer burnout never reverts to a lesser critical',()=>{
 const a=t(unit()).advancedSystems;applyDefensiveCritical(a,'jammer','jammer',23);applyDefensiveCritical(a,'jammer','jammer',16);assert.equal(a.jammers.jammer.critical,'burnout');
});
test('shield snapshot stays unchanged when live system destroyed',()=>{
 const u=unit(),attacker={id:'a',q:4,r:3};const before=shieldForAttack({attacker,target:u,hull,turn:1});
 t(u).condition.damage.tracks.shield_port={marked:6};
 assert.equal(defensiveDamage({damage:30,shield:before}).damage,28);
 assert.equal(shieldForAttack({attacker,target:u,hull,turn:1}),null);
});
test('raking shield absorption before splitting whole beam',()=>{
 const d=defensiveDamage({damage:30,shield:{id:'shield_port',strength:2}});
 assert.deepEqual(beamPlan({...d,raking:10},hull.id,'forward').map(p=>p.damage),[10,10,8]);
});
test('public jammer full/partial/off changes range, never offensive bonus',()=>{
 const a={id:'a'},u={id:'b',public_state:{advancedDefence:{jammers:{j:{installed:true,powered:true,critical:'none'}}}}};
 const fire=()=>defenceRange({attacker:a,target:u,turn:1,baseRangePenalty:-7,offensiveEW:3});
 assert.equal(fire().rangePenalty,-14);assert.equal(fire().offensiveEW,3);assert.equal(jammerBlocksLink(a,u,1),true);
 u.public_state.advancedDefence.jammers.j.critical='partial';assert.equal(fire().rangePenalty,-11);
 u.public_state.advancedDefence.jammers.j.powered=false;assert.equal(fire().rangePenalty,-7);assert.equal(jammerBlocksLink(a,u,1),false);
});
test('EW allocation public additions independent of sensor budget and delayed until next turn',()=>{
 const a=t(unit());applyExposure(a,{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:8,turn:1});
 applyExposure(a,{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:8,turn:1});
 applyExposure(a,{attackId:'plasma',weaponCategory:'plasma',damageBeforeArmour:0,turn:1});
 assert.equal(adaptiveDecisionRequired(a,1),false);commitAdaptiveDecision(a,1);
 assert.equal(adaptiveDecisionRequired(a,2),true);assert.throws(()=>commitAdaptiveDecision(a,2,{plasma:1}));
 commitAdaptiveDecision(a,2,{laser:1});assert.equal(a.advancedSystems.adaptiveArmour.allocated.laser,1);assert.throws(()=>commitAdaptiveDecision(a,2,{}));
});
test('adaptive protection is independent from matter/plasma armour and raking paid once',()=>{
 const id=HULL_PROFILES[0].id,state=initialVorchanDamage(id);
 // Force a known primary structure hit using verified linked location.
 const args={state,damage:10,incoming:'forward',locationRoll:1,linkedLocation:{section:'primary',token:'primary_structure',systemId:'primary_structure'}};
 const matter=applyVorchanStandardVolley({...args,matter:true,adaptiveArmour:1});
 assert.equal(matter.trace[0].marked,9);assert.equal(matter.trace[0].armour,0);
 const plasma=applyVorchanStandardVolley({...args,plasma:true,adaptiveArmour:1});
 assert.equal(plasma.trace[0].damageIn-plasma.trace[0].armour-1,plasma.trace[0].marked);
 const paid=applyVorchanStandardVolley({...args,adaptiveArmour:1,armourPaid:['primary_structure']});
 assert.equal(paid.trace[0].marked,10);
});

import {graviticShieldConfig,initialiseGraviticGenerators,graviticShieldPowerPlan,graviticGeneratorCritical,commitShieldProjectors,strongestShieldProjection,enhanceShieldSnapshot} from '../shared/gravitic-shields.mjs';
import {calculateReactorBudget,prepareShipPower,advancedDefenceCondition,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
const generatorHull=()=>{
 const h=hullProfile('minbari-white-star-v3-2e-sf'),arc=h.scs.systems.find(s=>s.id==='shield_port').arc;
 const gen={id:'fixture_generator',kind:'shield-generator',section:'primary',verified:true,boxes:8,armour:0,iconValue:1,powerRequired:4};
 const emitter=(id,kind='shield')=>({id,kind,section:'primary',verified:true,boxes:4,armour:0,shieldFactor:2,arc});
 return {...h,id:'fixture-gravitic',extraPower:12,adaptiveArmour:undefined,weaponMounts:[],weapons:[],initialSustainedMountIds:[],scs:{...h.scs,systems:[gen,emitter('g1'),emitter('g2'),emitter('g3')]}};
};
test('gravitic generator purchases extra emitters from the shared reactor and never releases emitter power',()=>{
 const h=generatorHull(),a=initialiseAdvancedState(h),t={advancedSystems:a,condition:{damage:{tracks:{}}}};
 const result=prepareShipPower({hull:h,trial:t,turn:1,activeGraviticShields:['g1','g2'],purchasedThrust:0});
 assert.equal(result.budget.shieldPower,4);assert.equal(result.budget.unusedPower,8);
 assert.deepEqual(result.allocation.activeGraviticShields,['g1','g2']);
 assert.ok(!Object.hasOwn(fixedSystemPower(h),'g1'));
 const snapshot=advancedDefenceCondition(h,{advancedSystems:result.advancedSystems,powerAllocation:result.allocation},1);
 assert.deepEqual(snapshot.shields.map(x=>x.strength),[2,2,0]);
 assert.deepEqual(advancedDefenceCondition(h,{advancedSystems:result.advancedSystems,powerAllocation:result.allocation},1,['fixture_generator']).shields.map(x=>x.strength),[0,0,0]);
 assert.throws(()=>prepareShipPower({hull:{...h,extraPower:3},trial:t,turn:1,activeGraviticShields:['g1','g2']}),/Insufficient reactor power/);
 assert.throws(()=>prepareShipPower({hull:h,trial:t,turn:1,deactivated:['g1']}),/emitters|deactivation/);
 assert.throws(()=>prepareShipPower({hull:h,trial:t,turn:1,deactivated:['fixture_generator'],activeGraviticShields:['g1']}),/powered gravitic/);
});
test('generator criticals accumulate both rated capacity and additional power demand',()=>{
 const h=generatorHull(),c=graviticShieldConfig(h),a={graviticGenerators:initialiseGraviticGenerators(c)};
 assert.deepEqual(graviticGeneratorCritical(a,'fixture_generator',15),[]);
 graviticGeneratorCritical(a,'fixture_generator',16);graviticGeneratorCritical(a,'fixture_generator',22);graviticGeneratorCritical(a,'fixture_generator',27);
 assert.deepEqual(a.graviticGenerators.fixture_generator,{powerLoss:4,capacityLoss:2});
 const p=graviticShieldPowerPlan(c,a,{turn:2,selected:['g1']});
 assert.equal(p.byGenerator.fixture_generator.capacity,0);assert.equal(p.totalPower,12);
 assert.equal(graviticShieldPowerPlan(c,a,{turn:2,deactivated:['fixture_generator']}).totalPower,0);
});
test('projector EW assignment and fire-time geometry apply only strongest bonus to existing shields',()=>{
 const h={...generatorHull(),class:'osat'},gen=h.scs.systems[0],c=graviticShieldConfig({...h,scs:{systems:[gen,{...h.scs.systems[1],kind:'shield-projector',id:'projector'}]}});
 const target={id:'target',owner_id:'p1',q:4,r:0},enemy={...target,id:'enemy',owner_id:'p2'},power={turn:1,deactivated:[],reactorShutdown:false};
 const source=(id,factor,range)=>{const cfg={...c,emitters:{projector:{...c.emitters.projector,factor}}};let a={graviticGenerators:initialiseGraviticGenerators(cfg),shields:{projector:{criticalLoss:0,absorptionDisabled:false}}};a.graviticPower=graviticShieldPowerPlan(cfg,a,{turn:1,selected:['projector']});const u={id,owner_id:'p1',q:4-range,r:0,cfg};a=commitShieldProjectors(cfg,a,power,{turn:1,orders:{projector:target.id},source:u,targets:[target]});return {...u,private_state:{trial:{advancedSystems:a,powerAllocation:power,condition:{destroyedSystems:[]}}}};};
 const sources=[source('weak',2,1),source('strong',4,5),source('far',8,6)];
 const opts={configFor:u=>u.cfg,trialFor:u=>u.private_state.trial,live:()=>true,range:(a,b)=>Math.abs(a.q-b.q),arc:()=>true};
 assert.deepEqual(strongestShieldProjection(target,sources,1,opts),{strength:4,absorption:4});
 assert.deepEqual(strongestShieldProjection(target,sources,1,{...opts,arc:a=>a.id!=='strong'}),{strength:2,absorption:2});
 assert.deepEqual(strongestShieldProjection({...target,enormous:true},sources,1,opts),{strength:0,absorption:0});
 assert.deepEqual(strongestShieldProjection(enemy,sources,1,opts),{strength:0,absorption:0});
 const boosted=enhanceShieldSnapshot([{id:'em',strength:2,absorptionDisabled:false},{id:'off',strength:0,absorptionDisabled:false}],{strength:4,absorption:4});
 assert.equal(boosted[0].strength,6);assert.equal(defensiveDamage({damage:10,shield:boosted[0]}).damage,4);assert.equal(boosted[1].strength,0);
 assert.deepEqual(enhanceShieldSnapshot([],{strength:4,absorption:4}),[]);
 const state=sources[1].private_state.trial.advancedSystems;
 assert.throws(()=>commitShieldProjectors(c,state,power,{turn:1,orders:{projector:'enemy'},source:sources[1],targets:[enemy]}));
 sources[1].private_state.trial.condition.destroyedSystems=['fixture_generator'];
 assert.deepEqual(strongestShieldProjection(target,sources,1,opts),{strength:2,absorption:2});
});

test('a powered projector protects its platform only until an EW projection order',()=>{
 const h0=generatorHull(),h={...h0,class:'osat',scs:{systems:[h0.scs.systems[0],{...h0.scs.systems[1],kind:'shield-projector'}]}},g=graviticShieldConfig(h),a=initialiseAdvancedState(h);
 const p={turn:1,deactivated:[],reactorShutdown:false};a.graviticPower=graviticShieldPowerPlan(g,a,{turn:1});
 const t={advancedSystems:a,powerAllocation:p},source={id:'platform',owner_id:'p1'},target={id:'friend',owner_id:'p1'};
 assert.equal(advancedDefenceCondition(h,t,1).shields[0].strength,2);
 t.advancedSystems=commitShieldProjectors(g,a,p,{turn:1,source,targets:[target],orders:{g1:'friend'}});
 assert.equal(advancedDefenceCondition(h,t,1).shields[0].strength,0);
});
test('projector shuttle groups are limited to six and must remain in a single hex at fire',()=>{
 const h0=generatorHull(),h={...h0,class:'osat',scs:{systems:[h0.scs.systems[0],{...h0.scs.systems[1],kind:'shield-projector'}]}},g=graviticShieldConfig(h),a=initialiseAdvancedState(h);
 const p={turn:1,deactivated:[],reactorShutdown:false};a.graviticPower=graviticShieldPowerPlan(g,a,{turn:1});
 const source={id:'platform',owner_id:'p1',q:0,r:0},craft=Array.from({length:7},(_,i)=>({id:'s'+i,kind:'shuttle',owner_id:'p1',q:2,r:0,status:'deployed'}));
 const commit=ids=>commitShieldProjectors(g,a,p,{turn:1,source,targets:craft,orders:{g1:ids}});
 assert.throws(()=>commit(craft.map(x=>x.id)),/Invalid shield projector/);
 const t={advancedSystems:commit(['s0','s1']),powerAllocation:p,condition:{destroyedSystems:[]}};
 const opts={configFor:()=>g,trialFor:()=>t,live:()=>true,range:()=>2,arc:()=>true,units:craft};
 assert.equal(strongestShieldProjection(craft[0],[source],1,opts).strength,2);
 craft[1].q=3;
 assert.equal(strongestShieldProjection(craft[0],[source],1,opts).strength,0);
});

import {concealUnannouncedProjectorOrders} from '../shared/gravitic-shields.mjs';
import {passivePowerChoices} from '../shared/advanced-ship-state.mjs';
test('projector EW choices are not visible early through apparent local shield loss',()=>{
 const h0=generatorHull(),h={...h0,class:'osat',scs:{systems:[h0.scs.systems[0],{...h0.scs.systems[1],kind:'shield-projector'}]}},g=graviticShieldConfig(h),a=initialiseAdvancedState(h);
 const p={turn:1,deactivated:[],reactorShutdown:false};a.graviticPower=graviticShieldPowerPlan(g,a,{turn:1});
 const source={id:'platform',owner_id:'p1',q:4,r:4,facing:1},target={id:'friend',owner_id:'p1'};
 const t={advancedSystems:commitShieldProjectors(g,a,p,{turn:1,source,targets:[target],orders:{g1:'friend'}}),powerAllocation:p,condition:{damage:{tracks:{}}}};
 const u={...source,private_state:{trial:t}},before=JSON.stringify(u);
 const enemy=concealUnannouncedProjectorOrders(u,'p2',false);
 assert.equal(defenceState(enemy,1,h).shields[0].strength,2);
 assert.equal(defenceState(concealUnannouncedProjectorOrders(u,'p1',false),1,h).shields[0].strength,0);
 assert.equal(defenceState(concealUnannouncedProjectorOrders(u,'p2',true),1,h).shields[0].strength,0);
 assert.equal(JSON.stringify(u),before);
});
test('actual White Star shield targeting consumes an external projector bonus without changing base EM rating',()=>{
 const target=unit(),attacker={id:'a',q:4,r:3};target.projectedShieldBonus={turn:1,strength:3,absorption:3};
 const boosted=shieldForAttack({attacker,target,hull,turn:1});assert.equal(boosted.strength,5);assert.equal(defensiveDamage({damage:10,shield:boosted}).damage,5);
 assert.equal(shieldForAttack({attacker,target:{...target,projectedShieldBonus:{...target.projectedShieldBonus,turn:2}},hull,turn:1}).strength,2);
 assert.equal(advancedDefenceCondition(hull,t(target),1,[],'nebula').shields[0].strength,2);
 const h=generatorHull(),a=initialiseAdvancedState(h),p={turn:1,deactivated:[],reactorShutdown:false};
 a.graviticPower=graviticShieldPowerPlan(graviticShieldConfig(h),a,{turn:1});
 assert.equal(advancedDefenceCondition(h,{advancedSystems:a,powerAllocation:p},1,[],'nebula').shields[0].strength,1);
});
test('passive generator power pays deficiency or deactivates the generator',()=>{
 const h={...generatorHull(),extraPower:0},a=initialiseAdvancedState(h);graviticGeneratorCritical(a,'fixture_generator',16);
 const trial={advancedSystems:a,condition:{damage:{tracks:{}},effects:{}}};
 const choice=passivePowerChoices(h,trial,1,[],0);
 assert.ok(choice.deactivated.includes('fixture_generator'));assert.equal(choice.shutdown,false);
});
