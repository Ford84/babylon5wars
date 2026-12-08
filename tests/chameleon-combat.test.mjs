import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory,resolveVorchanShipFire} from '../shared/weapon-resolution.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {compareCSSAttack,queueCSSStandardHidden,feedCSSPublicDice,finishCSSStandardHidden,chameleonCombatTarget} from '../shared/chameleon-combat.mjs';
import {newSentriFlight,resolveFlightAttack} from '../shared/centauri-combat-data.mjs';
import {compareFighterShipCSS,replayFighterShipCSS} from '../shared/fighter-ship-combat.mjs';
import {compareBallisticShipCSS,replayBallisticShipCSS} from '../shared/ballistic-ship-impact.mjs';
import {commitBallisticLaunch,newBallisticLauncher,saturationHits} from '../shared/ballistic-weapons.mjs';
import {ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
const real=hullProfile('centauri-centurion-v2-2e-sf');
const make=(id,owner,q,facing,hull)=>({id,owner_id:owner,q,r:0,facing,speed:0,public_state:{libraryId:hull.id},private_state:{trial:{libraryId:hull.id,condition:newCondition(hull.id),weaponReadiness:initialWeaponHistory(1,hull.id),powerAllocation:{turn:1,deactivated:[]},ewAllocation:{turn:1,offensive:{},defensive:0}}}});
function setup(){
 const source=make('a','p1',0,1,LIB),target=make('b','p2',4,4,real),t=target.private_state.trial;
 const sensor=real.scs.systems.find(s=>s.kind==='sensor');
 t.chameleon=initialiseChameleon({...real,elint:true,chameleonSensors:{sensorSystemId:sensor.id}},LIB,newCondition(LIB.id).damage);
 source.private_state.trial.ewAllocation.offensive.b=2;
 return {source,target,ships:[source,target]};
}
const id='a:twin_nose_port:1';
const shot={id,shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,mode:'Standard',order:1,roll:7,blockers:[]};
const rolls={attackId:id,roll:7,locationRoll:12,primaryRoll:1,damageDice:[9]};
const pair=(actual,apparent)=>compareCSSAttack({...shot,targetNumber:actual,hit:7<=actual},{...shot,targetNumber:apparent,hit:7<=apparent});
const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
test('ordinary ship targeting calculates both thresholds from the canonical profiles using one roll',()=>{
 const {ships,target}=setup();
 const args={turn:1,ships,declarations:[{playerId:'p1',fire:{shots:[{...shot,role:'offensive'}]}}],defences:[],rolls:[{attackId:id,roll:7}],terrainVerified:true};
 assert.equal(resolveVorchanShipFire(args).complete,false);
 const result=resolveVorchanShipFire({...args,compareChameleon:true});
 assert.equal(result.complete,true,result.results[0].blockers.join('; '));
 const p=result.results[0].cssComparison;
 assert.equal(p.actual.roll,p.apparent.roll);
 assert.equal(p.actual.breakdown.baseDefence,15);assert.equal(p.apparent.breakdown.baseDefence,12);
 assert.equal(p.actual.targetNumber-p.apparent.targetNumber,3);
 assert.equal(chameleonCombatTarget(target).private_state.trial.libraryId,LIB.id);
 assert.equal(target.public_state.libraryId,real.id);
});
test('simultaneous ship-tier replay uses both canonical SCS charts and does not mutate the snapshot',()=>{
 for(const [a,b] of [[9,9],[6,9],[9,6],[6,6]]){
  const {ships,target}=setup(),before=JSON.stringify(ships),comparison=pair(a,b);
  const args={ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[rolls],cssDamageJournal:{[id]:rolls}};
  const result=adjudicateVorchanShipTier(args);
  assert.equal(result.complete,true,JSON.stringify(result.pending));
  assert.equal(marked(result.states.b)>0,a>=7);
  assert.equal(marked(result.cssStates.b?.apparentDamage??target.private_state.trial.chameleon.apparentDamage)>0,b>=7);
  assert.equal(JSON.stringify(ships),before);
 }
});
test('hidden-only standard hits wait for separate recorded dice and reuse later public rolls',()=>{
 const {ships,target}=setup(),comparison=pair(9,6);
 const args={ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[{attackId:id,roll:7}]};
 const waiting=adjudicateVorchanShipTier(args);
 assert.equal(waiting.complete,false);assert.equal(waiting.pending[0].privateCSS,true);
 assert.equal(marked(waiting.states.b),0);
 const mount=LIB.weaponMounts.find(m=>m.id===shot.mountId),weapon=LIB.weapons.find(w=>w.id===mount.weaponId);
 let css=queueCSSStandardHidden(target.private_state.trial.chameleon,comparison,weapon,1);
 css=feedCSSPublicDice(css,[{turn:1,sides:20,value:12},{turn:1,sides:20,value:1},{turn:1,sides:10,value:9}]);
 const done=finishCSSStandardHidden(css,id);
 assert.deepEqual(done.journal,{attackId:id,locationRoll:12,primaryRoll:1,damageDice:[9]});
 const result=adjudicateVorchanShipTier({...args,cssDamageJournal:{[id]:done.journal}});
 assert.equal(result.complete,true);assert.ok(marked(result.states.b)>0);assert.equal(marked(result.cssStates.b.apparentDamage),0);
});
test('grouped fighter attacks calculate two hit counts and replay linked damage separately',()=>{
 const {target}=setup();
 const flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
 const options={turn:1};const p=compareFighterShipCSS(flight,target,options,10);
 assert.equal(p.actual.hits,resolveFlightAttack(flight,p.actualPreview.chanceToHit,10,p.actualPreview.weapon).hits);
 assert.equal(p.apparent.hits,resolveFlightAttack(flight,p.apparentPreview.chanceToHit,10,p.apparentPreview.weapon).hits);
 const groups=(preview,hits)=>Array.from({length:hits},()=>({volleys:Array.from({length:preview.weapon.guns},()=>({damage:9,locationRoll:12,primaryRoll:1}))}));
 const state=target.private_state.trial.condition.damage;
 const result=replayFighterShipCSS({ship:target,comparison:p,realDamage:state,publicGroups:groups(p.apparentPreview,p.apparent.hits),privateGroups:groups(p.actualPreview,p.actual.hits)});
 assert.equal(result.complete,true,JSON.stringify(result));assert.equal(marked(result.realDamage)>0,p.actual.hits>0);assert.equal(marked(result.css.apparentDamage)>0,p.apparent.hits>0);
});
test('ballistic saturation uses the same roll and separate impact journals',()=>{
 const {source,target,ships}=setup();
 const launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'fixture',targets:[target],orders:[{targetId:target.id,count:2,mode:'saturation'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo=launch.salvos[0],p=compareBallisticShipCSS({salvo,source,target,units:ships,turn:1},10);
 for(const x of [p.actual,p.apparent])assert.equal(x.result.hits,saturationHits({count:salvo.count,targetNumber:x.preview.targetNumber,roll:10,step:ballisticSalvoProfile(salvo).saturationStep}));
 const volleys=x=>Array.from({length:x.result.hits},(_,i)=>({hitIndex:i+1,damage:12,locationRoll:12,primaryRoll:1}));
 const r=replayBallisticShipCSS({target,comparison:p,realDamage:target.private_state.trial.condition.damage,publicVolleys:volleys(p.apparent),privateVolleys:volleys(p.actual),turn:1});
 assert.equal(r.complete,true,JSON.stringify(r));assert.equal(marked(r.realDamage)>0,p.actual.result.hits>0);assert.equal(marked(r.css.apparentDamage)>0,p.apparent.result.hits>0);
});

import {initialiseCSSDefences,commitCSSDefencePower,apparentDefenceTrial,finishCSSDefenceCriticals} from '../shared/chameleon-defences.mjs';
import {advancedDefenceCondition} from '../shared/advanced-ship-state.mjs';
import {shieldForAttack,defensiveDamage} from '../shared/advanced-defences.mjs';
import {cssPublicEvents} from '../shared/chameleon-privacy.mjs';
// The White Star fixture uses its verified EM shield/jammer geometry, with
// adaptive armour omitted to exercise this deliberately narrower adapter.
const defenceFixture=()=>{
 const {target}=setup(),h={...hullProfile('minbari-white-star-v3-2e-sf'),adaptiveArmour:undefined},t=target.private_state.trial;
 t.chameleon={...t.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage};
 t.chameleon=initialiseCSSDefences(t.chameleon,h);
 return {target,h,t,lookup:id=>id===h.id?h:hullProfile(id)};
};
test('apparent shield and jammer use only the false hull defensive state',()=>{
 const {target,h,t,lookup}=defenceFixture();
 target.q=4;target.r=4;target.facing=1;
 const before=JSON.stringify(t.condition),attacker={id:'a',q:4,r:3};
 const shown=chameleonCombatTarget(target,lookup),a=shown.private_state.trial;
 assert.equal(a.libraryId,h.id);assert.equal(a.advancedSystems.adaptiveArmour,null);
 assert.equal(shieldForAttack({attacker,target:shown,hull:h,turn:1}).strength,2);
 assert.equal(defensiveDamage({damage:10,shield:shieldForAttack({attacker,target:shown,hull:h,turn:1})}).damage,8);
 assert.equal(advancedDefenceCondition(h,a,1).jammers.jammer.powered,true);
 a.advancedSystems.shields.shield_port.criticalLoss=2;
 assert.equal(t.chameleon.apparentDefences.advancedSystems.shields.shield_port.criticalLoss,0);
 assert.equal(JSON.stringify(t.condition),before);
});
test('false shield power is independently validated and saved; destroyed false shields go offline',()=>{
 const {target,h,t,lookup}=defenceFixture();
 target.q=4;target.r=4;target.facing=1;
 const attacker={id:'a',q:4,r:3};
 assert.throws(()=>commitCSSDefencePower(t.chameleon,h,1,['secret-real-system']));
 t.chameleon=commitCSSDefencePower(t.chameleon,h,1,['shield_port']);
 assert.throws(()=>commitCSSDefencePower(t.chameleon,h,1,[]));
 t.chameleon=JSON.parse(JSON.stringify(t.chameleon));
 assert.equal(shieldForAttack({attacker,target:chameleonCombatTarget(target,lookup),hull:h,turn:1}),null);
 t.chameleon=commitCSSDefencePower(t.chameleon,h,2,[]);t.ewAllocation.turn=2;
 const shield=h.scs.systems.find(x=>x.id==='shield_port');
 t.chameleon.apparentDamage.tracks.shield_port.marked=shield.boxes;
 assert.equal(shieldForAttack({attacker,target:chameleonCombatTarget(target,lookup),hull:h,turn:2}),null);
});
test('apparent shield/jammer criticals are separate, once per turn, and publicly sanitised',()=>{
 const {h,t}=defenceFixture(),css=t.chameleon;
 css.apparentDamage.tracks.shield_port.marked=1;css.apparentDamage.tracks.jammer.marked=3;
 css.apparentDamage.criticalCandidates=['shield_port','jammer','shield_port','command'];
 const before=JSON.stringify(t.condition),dice=[19,20];let i=0;
 const r=finishCSSDefenceCriticals(css,h,1,()=>dice[i++]);
 assert.equal(i,2);assert.equal(r.css.apparentDefences.advancedSystems.shields.shield_port.absorptionDisabled,true);
 assert.equal(r.css.apparentDefences.advancedSystems.jammers.jammer.critical,'burnout');
 assert.deepEqual(r.css.apparentDamage.criticalCandidates,['command']);
 assert.deepEqual(finishCSSDefenceCriticals(r.css,h,1,()=>{throw Error('duplicate die');}).results,[]);
 assert.equal(JSON.stringify(t.condition),before);
 assert.equal(css.apparentDefences.advancedSystems.jammers.jammer.critical,'none');
 const event=cssPublicEvents([{turn:1,phase:'fire_resolution',type:'css_apparent_defence_criticals',shipId:'b',results:r.results.map(x=>({...x,realHull:real.id}))}]);
 assert.equal(event[0].results.length,2);assert.ok(!JSON.stringify(event).includes(real.id));
});
test('advanced apparent defence adapter fails closed without state or with unsupported shield generators',()=>{
 const {h,t}=defenceFixture();
 assert.throws(()=>apparentDefenceTrial({...t.chameleon,apparentDefences:undefined},h,1),/independent CSS defensive state/);
 assert.throws(()=>initialiseCSSDefences({...t.chameleon,apparentDefences:undefined},{...h,shieldGenerator:true}),/Unsupported apparent defence/);
});

import {apparentAdaptiveArmour,commitCSSAdaptiveEW,recordCSSAdaptiveExposures,announceCSSAdaptiveEW,publicCSSAdaptiveArmour} from '../shared/chameleon-defences.mjs';
import {adaptiveOptions,createAdaptiveArmour} from '../shared/adaptive-armour.mjs';
function armourFixture(){
 const {source,target,ships}=setup(),h=hullProfile('minbari-white-star-v3-2e-sf'),t=target.private_state.trial;
 t.chameleon=initialiseCSSDefences({...t.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage},h);
 return {source,target,ships,h,t};
}
test('apparent adaptive armour releases only post-shield damaging individual attacks at later EW and is permanent',()=>{
 const {h,t}=armourFixture(),before=JSON.stringify(t.condition);
 const events=[{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:10},{attackId:'laser',weaponCategory:'laser',damageBeforeArmour:5},{attackId:'blocked',weaponCategory:'particle',damageBeforeArmour:0}];
 let css=recordCSSAdaptiveExposures(t.chameleon,events,1);
 assert.equal(Object.keys(apparentAdaptiveArmour(css).seen).length,1);
 assert.equal(adaptiveOptions(apparentAdaptiveArmour(css),1).available.laser,0);
 assert.throws(()=>commitCSSAdaptiveEW(css,h,1,{laser:1}));
 css=commitCSSAdaptiveEW(css,h,1,{});
 assert.equal(adaptiveOptions(apparentAdaptiveArmour(css),2).available.laser,1);
 assert.throws(()=>commitCSSAdaptiveEW(css,h,2,{laser:2}));
 css=commitCSSAdaptiveEW(css,h,2,{laser:1});
 assert.deepEqual(publicCSSAdaptiveArmour(css),{});
 css=announceCSSAdaptiveEW(JSON.parse(JSON.stringify(css)),2);
 assert.deepEqual(publicCSSAdaptiveArmour(css),{laser:1});
 assert.equal(defensiveDamage({damage:10,adaptiveArmour:apparentAdaptiveArmour(css),weaponCategory:'laser'}).adaptiveArmour,1);
 assert.throws(()=>commitCSSAdaptiveEW(css,h,2,{}));
 assert.throws(()=>commitCSSAdaptiveEW(css,h,3,{laser:-1}));
 assert.equal(JSON.stringify(t.condition),before);
});
test('dual ship adjudication learns on apparent-only hits and real-only hits never release false points',()=>{
 for(const [actual,shown] of [[6,9],[9,6],[9,9]]){
  const {ships,t}=armourFixture(),comparison=pair(actual,shown);
  const args={ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[rolls],cssDamageJournal:{[id]:rolls},defenderChoices:{[id]:{incoming:'forward'}},cssDefenderChoices:{[id]:{incoming:'forward'}}};
  let result=adjudicateVorchanShipTier(args);
  for(let i=0;!result.complete&&i<12;i++){
   const p=result.pending[0],key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming'}[p.type];assert.ok(key,JSON.stringify(p));
   (p.privateCSS?args.cssDefenderChoices:args.defenderChoices)[id][key]=p.choices[0];result=adjudicateVorchanShipTier(args);
  }
  assert.equal(result.complete,true,JSON.stringify(result.pending));
  const armour=apparentAdaptiveArmour(result.cssStates.b??t.chameleon);
  assert.equal(Object.keys(armour.seen).length,shown>=7?1:0);
  assert.equal(Object.keys(apparentAdaptiveArmour(t.chameleon).seen).length,0);
 }
});

test('canonical dual ship damage applies allocated false armour without reducing actual damage',()=>{
 const {ships,h,t}=armourFixture(),comparison=pair(9,9);
 const run=()=>{
  const args={turn:2,ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[rolls],cssDamageJournal:{[id]:rolls},defenderChoices:{[id]:{incoming:'forward'}},cssDefenderChoices:{[id]:{incoming:'forward'}}};
  let result=adjudicateVorchanShipTier(args);
  for(let i=0;!result.complete&&i<12;i++){
   const p=result.pending[0],key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming'}[p.type];assert.ok(key,JSON.stringify(p));
   (p.privateCSS?args.cssDefenderChoices:args.defenderChoices)[id][key]=p.choices[0];result=adjudicateVorchanShipTier(args);
  }
  assert.equal(result.complete,true,JSON.stringify(result.pending));return result;
 };
 const bare=run(),category=Object.values(apparentAdaptiveArmour(bare.cssStates.b).seen)[0];
 assert.ok(category);
 t.chameleon=recordCSSAdaptiveExposures(t.chameleon,[{attackId:'prior',weaponCategory:category,damageBeforeArmour:8}],1);
 t.chameleon=commitCSSAdaptiveEW(t.chameleon,h,2,{[category]:1});t.ewAllocation.turn=2;
 const protectedResult=run(),trace=protectedResult.cssPublicOutcomes.flatMap(o=>o.outcomes).flatMap(o=>o.trace??[]);
 assert.ok(trace.some(x=>x.adaptiveArmour===1));
 assert.ok(marked(protectedResult.cssStates.b.apparentDamage)<marked(bare.cssStates.b.apparentDamage));
 assert.deepEqual(protectedResult.states.b,bare.states.b);
});

import {graviticShieldConfig,graviticShieldPowerPlan,graviticGeneratorCritical,initialiseGraviticGenerators,enhanceShieldSnapshot} from '../shared/gravitic-shields.mjs';
test('gravitic false shield orders and generator criticals do not change real power or defence',()=>{
 const {h:base,t}=armourFixture(),arc=base.scs.systems.find(s=>s.id==='shield_port').arc;
 const h={...base,adaptiveArmour:undefined,extraPower:10,scs:{...base.scs,systems:[...base.scs.systems.filter(x=>x.kind!=='shield'),{id:'gen',kind:'shield-generator',section:'primary',verified:true,boxes:8,armour:0,iconValue:1,powerRequired:4},...['g1','g2'].map(id=>({id,kind:'shield',section:'primary',verified:true,boxes:4,armour:0,shieldFactor:2,arc}))]}};
 const css=initialiseCSSDefences({...t.chameleon,apparentDefences:undefined,apparentDamage:{...t.chameleon.apparentDamage,tracks:{...t.chameleon.apparentDamage.tracks,gen:{marked:1},g1:{marked:0},g2:{marked:0}}}},h);
 const before=JSON.stringify(t.condition),chosen=commitCSSDefencePower(css,h,1,[],['g1','g2']);
 assert.equal(chosen.apparentDefences.advancedSystems.graviticPower.totalPower,4);
 assert.deepEqual(chosen.apparentDefences.advancedSystems.graviticPower.active,['g1','g2']);
 const damaged={...chosen,apparentDamage:{...chosen.apparentDamage,criticalCandidates:['gen']}};
 const result=finishCSSDefenceCriticals(damaged,h,1,()=>20);
 assert.equal(result.css.apparentDefences.advancedSystems.graviticGenerators.gen.powerLoss,2);
 assert.equal(JSON.stringify(t.condition),before);
 const off=commitCSSDefencePower(result.css,h,2,['gen'],[]);
 assert.deepEqual(off.apparentDefences.advancedSystems.graviticPower.active,[]);
});

import {prepareCSSBurstJournal,finishCSSBurstCriticals} from '../shared/chameleon-burst-journal.mjs';
import {burstPowerConstraints} from '../shared/burst-beam-rules.mjs';
import {replayBurstBeamHit} from '../shared/burst-beam-resolution.mjs';
test('Burst Beam dual adjudication separates apparent-only, hidden-only and shared non-damage effects',()=>{
 for(const [a,b] of [[9,9],[6,9],[9,6],[6,6]]){
  const {target}=setup(),h=hullProfile('narn-shokos-v2-2e-sf'),source=make('a','p1',0,1,h),ships=[source,target];
  const base={...shot,id:'a:w_02:1',mountId:'w_02',mode:'Special'},p=compareCSSAttack({...base,targetNumber:a,hit:7<=a},{...base,targetNumber:b,hit:7<=b});
  const state=target.private_state.trial.condition.damage,css=target.private_state.trial.chameleon,before=JSON.stringify(ships);
  const journal={attackId:base.id,damageDice:[]},port=()=>15;
  const publicJournal=prepareCSSBurstJournal({shot:p.apparent,source,target:chameleonCombatTarget(target),state:css.apparentDamage,journal,turn:1,die:port});
  const privateJournal=prepareCSSBurstJournal({shot:p.actual,source,target,state,journal,turn:1,die:port});
  const result=adjudicateVorchanShipTier({ships,attacks:[{...p.actual,cssComparison:p}],rollJournal:[publicJournal],cssDamageJournal:{[base.id]:privateJournal},turn:1});
  assert.equal(result.complete,true,JSON.stringify(result.pending));assert.equal(marked(result.states.b),0);
  assert.equal(!!result.states.b.burstBeam,a>=7);assert.equal(!!result.cssStates.b?.apparentDamage.burstBeam,b>=7);
  assert.equal(JSON.stringify(ships),before);
 }
});
test('apparent EM shield absorbs Burst Beam automatically and is forced off next turn without real effects',()=>{
 const {source:ignored,target,ships:unused,h,t}=armourFixture(),source=make('a','p1',0,1,hullProfile('narn-shokos-v2-2e-sf'));
 const base={...shot,id:'a:w_02:1',mountId:'w_02',mode:'Special',hit:true,breakdown:{shield:{id:'shield_port',strength:2}}};
 const apparent=chameleonCombatTarget(target),css=t.chameleon,before=JSON.stringify(t.condition);
 const journal=prepareCSSBurstJournal({shot:base,source,target:apparent,state:css.apparentDamage,journal:{attackId:base.id,damageDice:[]},turn:1,die:()=>{throw Error('EM shield requires no location roll');}});
 const result=replayBurstBeamHit({source,target:apparent,state:css.apparentDamage,attack:base,turn:1,journal:journal.burstJournal});
 assert.equal(result.result.kind,'force-deactivate');assert.equal(result.result.systemId,'shield_port');assert.equal(result.result.brownout,0);
 assert.equal(result.state.tracks.shield_port.marked,0);
 t.chameleon={...css,apparentDamage:result.state};t.ewAllocation.turn=2;
 assert.ok(chameleonCombatTarget(target).private_state.trial.powerAllocation.deactivated.includes('shield_port'));
 t.ewAllocation.turn=3;assert.ok(!chameleonCombatTarget(target).private_state.trial.powerAllocation.deactivated.includes('shield_port'));
 assert.equal(JSON.stringify(t.condition),before);
});
test('undamaged apparent system receives one cumulative Burst Beam critical, independently of the real ship',()=>{
 const {target}=setup(),t=target.private_state.trial,css=t.chameleon;
 const id=hullProfile(LIB.id).scs.systems.find(s=>s.kind==='engine').id,damage=structuredClone(css.apparentDamage);
 damage.burstBeam={permanentLoss:0,hitsTurn:0,poweredHits:{},criticalTurn:1,criticals:{[id]:8}};damage.criticalCandidates=[id];
 const before=JSON.stringify(t.condition),r=finishCSSBurstCriticals({...css,apparentDamage:damage},1,()=>8);
 assert.equal(r.results.length,1);assert.equal(r.results[0].modifier,8);assert.equal(r.results[0].total,16);assert.equal(r.css.apparentConditionEffects.engineLoss,2);
 assert.deepEqual(finishCSSBurstCriticals(r.css,1,()=>{throw Error('duplicate critical');}).results,[]);
 assert.equal(JSON.stringify(t.condition),before);
});
