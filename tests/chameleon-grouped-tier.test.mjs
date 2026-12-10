import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {commitBallisticLaunch,newBallisticLauncher,rollBallisticDamage} from '../shared/ballistic-weapons.mjs';
import {resolveCSSGroupedTier} from '../shared/chameleon-grouped-tier.mjs';
import {compareFighterShipCSS} from '../shared/fighter-ship-combat.mjs';
import {compareBallisticShipCSS} from '../shared/ballistic-ship-impact.mjs';
import {prepareCSSBeamJournal} from '../shared/chameleon-beam-journal.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {prepareCSSStandardTier,replayCSSStandardTier} from '../shared/chameleon-standard-tier.mjs';
import {cssPublicEvents} from '../shared/chameleon-privacy.mjs';
const capital=hullProfile('centauri-centurion-v2-2e-sf');
const make=(id,owner,q,facing,h)=>({id,owner_id:owner,label:h.name,q,r:0,facing,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id),powerAllocation:{turn:1,deactivated:[]},ewAllocation:{turn:1,offensive:{},defensive:0}}}});
function setup(){
 const source=make('a','p1',0,1,LIB),target=make('b','p2',4,4,capital),t=target.private_state.trial;
 t.chameleon=initialiseChameleon({...capital,elint:true,chameleonSensors:{sensorSystemId:capital.scs.systems.find(s=>s.kind==='sensor').id}},LIB,newCondition(LIB.id).damage);
 source.private_state.trial.ewAllocation.offensive.b=2;
 return {source,target,ships:[source,target]};
}
const marked=d=>Object.values(d.tracks).reduce((n,v)=>n+v.marked,0);
function dice(roll,seen){let first=true;return (sides,ctx={})=>{const v=first?(first=false,roll):Math.min(sides,sides===20?12:9);seen.push({sides,ctx,v});return v;};}
test('CSS grouped fighter tier calculates apparent and real hit counts and commits separate journals',()=>{
 const {target}=setup(),flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
 const options={turn:1};
 const roll=Array.from({length:20},(_,i)=>i+1).find(r=>compareFighterShipCSS(flight,target,options,r).hiddenHits>0);
 assert.ok(roll);
 const comparison=compareFighterShipCSS(flight,target,options,roll),seen=[],before=JSON.stringify(target);
 const result=resolveCSSGroupedTier({kind:'fighter',entries:[{flight,target,options}],targets:[target],turn:1},dice(roll,seen));
 assert.equal(result.publicResults[0].hits,comparison.apparent.hits);
 assert.equal(result.privateResults[0].hits,comparison.actual.hits);
 assert.equal(result.flightUpdates[0].lastWeaponTurn,1);
 assert.ok(marked(result.states.b.real)>0);assert.equal(JSON.stringify(target),before);
 assert.ok(seen.some(x=>x.ctx.privateTo==='p2'));
});
test('CSS grouped ballistic tier resolves saturation and hidden extra hits independently',()=>{
 const {source,target,ships}=setup();
 const launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'fixture',targets:[target],orders:[{targetId:'b',count:2,mode:'saturation'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const args={salvo:launch.salvos[0],source,target,units:ships,turn:1};
 const roll=Array.from({length:20},(_,i)=>i+1).find(r=>{const p=compareBallisticShipCSS(args,r);return p.actual.result.hits>p.apparent.result.hits;});
 assert.ok(roll);
 const p=compareBallisticShipCSS(args,roll),seen=[];
 const result=resolveCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},dice(roll,seen));
 assert.equal(result.publicResults[0].hits,p.apparent.result.hits);
 assert.equal(result.privateResults[0].hits,p.actual.result.hits);
 assert.ok(marked(result.states.b.real)>0);
 assert.ok(seen.some(x=>x.ctx.privateTo==='p2'));
 assert.equal(result.publicResults[0].id,'css-ballistic-1-1');
 const event=cssPublicEvents([{turn:1,phase:'fire_resolution',type:'css_grouped_fire',kind:'ballistic',attacks:[{...result.publicResults[0],privateResults:result.privateResults}]}]);
 assert.equal(JSON.stringify(event).includes('privateResults'),false);
});
test('canonical beam journal generates raking and piercing subvolleys for different hull classes',()=>{
 const source=make('a','p1',0,1,capital),mount=capital.weaponMounts.find(m=>m.weaponId==='battle-laser'),target=make('b','p2',4,4,LIB);
 for(const mode of ['Raking','Piercing']){
  const shot={id:'beam',shipId:'a',targetId:'b',mountId:mount.id,gun:1,order:1,mode,hit:true,roll:1,targetNumber:15,blockers:[]};
  const initial=target.private_state.trial.condition.damage;
  const journal=prepareCSSBeamJournal({shot,source,target,state:initial,journal:{attackId:'beam',damageDice:[9,9,9,9]},incoming:'forward',die:()=>12});
  assert.ok(journal.subVolleys.length>0);
  const r=adjudicateVorchanShipTier({ships:[source,target],attacks:[shot],rollJournal:[journal],defenderChoices:{beam:{incoming:'forward'}}});
  assert.equal(r.complete,true);assert.ok(marked(r.states.b)>0);
  assert.equal(marked(initial),0);
 }
});
test('grouped orchestration rejects missing damage targets',()=>{
 assert.throws(()=>resolveCSSGroupedTier({kind:'fighter',entries:[{target:{id:'missing'}}],targets:[],turn:1},()=>1),/Missing authoritative/);
});

import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
test('CSS grouped fire retains cumulative independent main and tail gun history',()=>{
 const {target}=setup(),data=FIGHTER_CATALOG.find(f=>f.tailWeapon);
 assert.ok(data,'expected a reviewed tail-gun fighter');
 const flight={...newFighterFlight(data.id),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
 const rear=make('rear','p2',-4,1,capital),before=JSON.stringify(flight);
 const result=resolveCSSGroupedTier({kind:'fighter',entries:[
  {flight,target,options:{turn:1,weaponId:'primary'}},
  {flight,target:rear,options:{turn:1,weaponId:'tail'}}
 ],targets:[target,rear],turn:1},()=>1);
 assert.equal(result.flightUpdates.length,2);
 assert.equal(result.flightUpdates[1].weaponHistory.primary,1);
 assert.equal(result.flightUpdates[1].weaponHistory.tail,1);
 assert.equal(JSON.stringify(flight),before);
 assert.equal(result.publicResults.length,2);
});
test('CSS grouped tier cannot fire the same ordinary gun twice in a turn',()=>{
 const {target}=setup(),flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
 const entry={flight,target,options:{turn:1}};
 assert.throws(()=>resolveCSSGroupedTier({kind:'fighter',entries:[entry,entry],targets:[target],turn:1},()=>1),/unavailable fighter weapon/);
 assert.equal(flight.lastWeaponTurn,undefined);
});

import {initialiseCSSDefences,apparentAdaptiveArmour} from '../shared/chameleon-defences.mjs';
test('grouped fighter and ballistic apparent exposures stay in the apparent ledger',()=>{
 for(const kind of ['fighter','ballistic']){
  const {source,target,ships}=setup(),h=hullProfile('minbari-white-star-v3-2e-sf'),t=target.private_state.trial;
  t.chameleon=initialiseCSSDefences({...t.chameleon,disguiseHullId:h.id,apparentDamage:newCondition(h.id).damage},h);
  const flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
  const launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'fixture',targets:[target],orders:[{targetId:'b',count:2,mode:'saturation'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
  const entries=kind==='fighter'?[{flight,target,options:{turn:1}}]:[{target,args:{salvo:launch.salvos[0],source,target,units:ships,turn:1}}];
  const seen=[],r=resolveCSSGroupedTier({kind,entries,targets:[target],turn:1},dice(1,seen));
  const a=apparentAdaptiveArmour(r.states.b.css);
  assert.ok(r.publicResults[0].hits>0);
  assert.ok(Object.keys(a.seen).length>0);
  assert.ok(Object.values(a.seen).every(c=>c===(kind==='fighter'?'particle':'ballistic')));
  assert.equal(Object.keys(apparentAdaptiveArmour(t.chameleon).seen).length,0);
  assert.equal(t.advancedSystems,undefined);
 }
});

import {prepareCSSGroupedTier,replayCSSGroupedTier} from '../shared/chameleon-grouped-tier.mjs';
import {queueCSSGroupedDamage,completeCSSGroupedDamage} from '../shared/chameleon-private-phase.mjs';
import {privatePhaseView,privatePhaseActor} from '../shared/battle-private-phases.mjs';
test('grouped private hit choices survive serialization and do not change public dice or phase',()=>{
 let fixture;
 // Search real reviewed hit-chart rolls, not a fabricated damage prompt.
 for(let location=1;location<=20&&!fixture;location++){
  const {target}=setup(),flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
  const options={turn:1},roll=Array.from({length:20},(_,i)=>i+1).find(r=>compareFighterShipCSS(flight,target,options,r).hiddenHits>0);
  let first=true;
  const tier=prepareCSSGroupedTier({kind:'fighter',entries:[{flight,target,options}],targets:[target],turn:1},sides=>first?(first=false,roll):sides===20?location:Math.min(sides,9));
  const r=replayCSSGroupedTier(tier,{interactivePrivate:true});
  if(r.pending)fixture={tier,target,r};
 }
 assert.ok(fixture,'Expected a private defender choice from a source hit chart');
 let {tier,target,r}=fixture;
 let s={turn:1,status:'active',phase:'fire_resolution',locks:{p1:true,p2:true},ships:[target],cssGroupedTier:tier,journal:[]};
 const tape=JSON.stringify(tier.publicTape),original=JSON.stringify(tier.states);
 for(let i=0;r.pending&&i<100;i++){
  queueCSSGroupedDamage(s,r.pending);s=JSON.parse(JSON.stringify(s));
  assert.equal(privatePhaseActor(s),'p2');assert.equal(privatePhaseView(s,'p1'),null);
  const task=privatePhaseView(s,'p2'),command={type:'private-phase-complete',taskId:task.id,value:task.choices[0]};
  assert.equal(task.shipId,'b');
  assert.throws(()=>completeCSSGroupedDamage(s,'p1',command));
  completeCSSGroupedDamage(s,'p2',command);
  r=replayCSSGroupedTier(s.cssGroupedTier,{interactivePrivate:true});
 }
 assert.equal(r.pending,undefined);assert.equal(s.phase,'fire_resolution');assert.deepEqual(s.journal,[]);
 assert.equal(JSON.stringify(s.cssGroupedTier.states),original);assert.equal(JSON.stringify(r.publicTape),tape);
 assert.ok(marked(r.states.b.real)>0);assert.equal(privatePhaseActor(s),null);
});

test('grouped ballistic actual choices replay privately from recorded salvo dice',()=>{
 let fixture;
 for(let location=1;location<=20&&!fixture;location++){
  const {source,target,ships}=setup();
  const launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'fixture',targets:[target],orders:[{targetId:'b',count:2,mode:'saturation'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
  const args={salvo:launch.salvos[0],source,target,units:ships,turn:1};
  const roll=Array.from({length:20},(_,i)=>i+1).find(r=>{const p=compareBallisticShipCSS(args,r);return p.actual.result.hits>p.apparent.result.hits;});
  assert.ok(roll);let first=true;
  const tier=prepareCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},sides=>first?(first=false,roll):sides===20?location:Math.min(sides,9));
  const r=replayCSSGroupedTier(tier,{interactivePrivate:true});
  if(r.pending)fixture={tier,target,r};
 }
 assert.ok(fixture,'Expected actual ballistic damage choice on reviewed hit chart');
 let {tier,target,r}=fixture;
 const baseline=replayCSSGroupedTier(tier),tape=structuredClone(tier.publicTape),initial=structuredClone(tier.states);
 let s={turn:1,status:'active',phase:'fire_resolution',locks:{p1:true,p2:true},ships:[target],cssGroupedTier:tier,journal:[]};
 for(let i=0;r.pending&&i<100;i++){
  queueCSSGroupedDamage(s,r.pending);s=JSON.parse(JSON.stringify(s));
  assert.equal(privatePhaseActor(s),'p2');assert.equal(privatePhaseView(s,'p1'),null);
  const task=privatePhaseView(s,'p2'),command={type:'private-phase-complete',taskId:task.id,value:task.choices.at(-1)};
  assert.throws(()=>completeCSSGroupedDamage(s,'p1',command));
  completeCSSGroupedDamage(s,'p2',command);
  r=replayCSSGroupedTier(s.cssGroupedTier,{interactivePrivate:true});
 }
 assert.equal(r.pending,undefined);assert.deepEqual(r.publicResults,baseline.publicResults);
 assert.deepEqual(r.states.b.css.apparentDamage,baseline.states.b.css.apparentDamage);
 assert.deepEqual(r.publicTape,tape);assert.deepEqual(s.cssGroupedTier.states,initial);assert.deepEqual(s.journal,[]);
 assert.ok(marked(r.states.b.real)>0);assert.equal(privatePhaseActor(s),null);
});

import {carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {SECUNDUS} from '../shared/secundus.mjs';
import {createBreachingPods,boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {combatFlyerTargeting,prepareCombatFlyerShipAttack} from '../shared/flyer-fire.mjs';
import {chameleonCombatTarget} from '../shared/chameleon-combat.mjs';
test('individual Larisi and linked armed Narn pod use the ordinary attack generator on both CSS tracks',()=>{
 for(const type of ['larisi','armed-pod']){
  const {source,target}=setup(),h=type==='larisi'?SECUNDUS:hullProfile('narn-tloth-v3-2e-sf');
  const [craft]=type==='larisi'?carrierFlyers(source,h,1):createBreachingPods(source,boardingPurchase(h,{assault:1,armedCount:1}));
  Object.assign(craft,{status:'deployed',facing:1,motionFacing:1,speed:0,movement:{turn:1,remaining:0,spent:0}});
  const order={attackerId:craft.id,targetId:target.id,gun:1},entry={flyer:craft,target,order,options:{}};
  const shown=chameleonCombatTarget(target),ordinary=prepareCombatFlyerShipAttack(craft,shown,order,1,()=>1);
  const tier=prepareCSSGroupedTier({kind:'fighter',entries:[entry],targets:[target],turn:1},()=>1);
  const r=replayCSSGroupedTier(tier);
  assert.equal(tier.publicTape.filter(x=>x.sides===20).length,3); // one attack, one location, one primary
  assert.deepEqual(tier.attacks[0].groups,ordinary.shots);
  assert.deepEqual(tier.attacks[0].groups,tier.attacks[0].realGroups);
  assert.equal(tier.attacks[0].groups[0].volleys.length,type==='larisi'?1:2);
  assert.equal(r.craftUpdates[0].weaponHistory[1],1);
  assert.equal(r.flightUpdates.length,0);
  assert.equal(craft.weaponHistory[1],undefined);
  assert.throws(()=>prepareCSSGroupedTier({kind:'fighter',entries:[entry,entry],targets:[target],turn:1},()=>1),/not ready/);
  // Find a roll which hits only the actual hull; the apparent result must
  // have no public damage dice or marks and private damage uses the tape.
  const pa=combatFlyerTargeting(craft,target,{gun:1,turn:1}),pp=combatFlyerTargeting(craft,shown,{gun:1,turn:1});
  const hiddenRoll=Array.from({length:20},(_,i)=>i+1).find(v=>v<=pa.threshold&&v>pp.threshold);
  assert.ok(hiddenRoll);const seen=[];
  const hidden=prepareCSSGroupedTier({kind:'fighter',entries:[entry],targets:[target],turn:1},dice(hiddenRoll,seen));
  assert.equal(hidden.publicTape.length,1);
  assert.equal(hidden.attacks[0].groups.length,0);assert.equal(hidden.attacks[0].realGroups.length,1);
  const result=replayCSSGroupedTier(JSON.parse(JSON.stringify(hidden)));
  assert.equal(result.publicResults[0].hits,0);assert.equal(result.privateResults[0].hits,1);
  assert.equal(marked(result.states.b.css.apparentDamage),0);assert.ok(marked(result.states.b.real)>0);
  assert.ok(seen.some(x=>x.ctx.privateTo==='p2'));
 }
});

import {cssBallisticSalvoView,cssBallisticOrderSupported,cssDirectMissileTypes} from '../shared/chameleon-ballistics.mjs';
import {shipBallisticProfile} from '../shared/ballistic-profiles.mjs';
import {missileType} from '../shared/ship-missile-technology.mjs';
test('standard warheads share the existing damage profile and retain secrecy on hidden-only hits',()=>{
 for(const code of cssDirectMissileTypes){
  const {source,target,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
  const order={targetId:'b',count:1,mode:'normal',missileType:code};
  const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{[code]:2}}),profile,turn:1,source,mountId:'rack-secret',orders:[order],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
  assert.equal(launch.state.missileCounts[code],1);
  const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units:ships,turn:1};
  assert.ok(cssBallisticOrderSupported(profile.id,order));assert.equal(cssBallisticOrderSupported(profile.id,{...order,missileType:'M'}),false);
  const hiddenRoll=Array.from({length:20},(_,i)=>i+1).find(v=>{const r=compareBallisticShipCSS(args,v);return r.actual.result.hits>r.apparent.result.hits;});
  assert.ok(hiddenRoll);
  const r=resolveCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},dice(hiddenRoll,[]));
  assert.equal(r.publicResults[0].hits,0);assert.equal(r.publicResults[0].missileType,undefined);assert.equal(r.privateResults[0].missileType,code);
  assert.equal(r.privateResults[0].groups[0].damage,missileType(code).damage);
  assert.equal(marked(r.states.b.css.apparentDamage),0);assert.ok(marked(r.states.b.real)>0);
  const publicLaunch=cssBallisticSalvoView(salvo,0);
  assert.equal(publicLaunch.missileType,undefined);assert.equal(publicLaunch.mountId,undefined);assert.equal(publicLaunch.maximumTravelRange,undefined);
  assert.equal(cssBallisticSalvoView(salvo,0,{owner:true}).missileType,code);
  const visible=resolveCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},dice(1,[]));
  assert.equal(visible.publicResults[0].missileType,code);
  const event=cssPublicEvents([{type:'css_grouped_fire',kind:'ballistic',turn:1,phase:'fire_resolution',attacks:visible.publicResults}]);
  assert.equal(event[0].attacks[0].missileType,code);assert.deepEqual(cssPublicEvents(event),event);
  assert.equal(cssBallisticSalvoView({...salvo,missileRevealed:true},0).missileType,code);
 }
});

 test('CSS HARM and chaff preserve independent effects without location dice',()=>{
 for(const code of ['X','C']){
 const {source,target,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{[code]:2}}),profile,turn:1,source,mountId:'rack-secret',orders:[{targetId:'b',count:1,mode:'normal',missileType:code}],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units:ships,turn:1};
 const tier=prepareCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},()=>1),r=replayCSSGroupedTier(tier),row=r.states.b;
 assert.equal(r.publicResults[0].hits,1);assert.equal(r.privateResults[0].hits,1);
 assert.equal(marked(row.real),0);assert.equal(marked(row.css.apparentDamage),0);
 assert.deepEqual(tier.publicTape.map(d=>d.sides),code==='X'?[20,6]:[20]);
 const expected=code==='X'?{harmSensorLoss:{turn:2,loss:1}}:{chaff:{turn:1,sources:['a']}};
 assert.deepEqual(row.realMissileEffects,expected);assert.deepEqual(row.css.apparentMissileEffects,expected);
 assert.equal(cssBallisticSalvoView(salvo,0).missileType,undefined);
 }
 });

import {advancePiercingMissile} from '../shared/ballistic-piercing.mjs';
test('CSS piercing uses the canonical reducer, with real and apparent location journals and no standard volleys',()=>{
 const {source,target,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
 source.private_state.trial.ewAllocation.offensive.b=8;
 const order={targetId:'b',count:1,mode:'normal',missileType:'P'};
 assert.equal(cssBallisticOrderSupported(profile.id,order),true);
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{P:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[order],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units:ships,turn:1};
 const input={kind:'ballistic',entries:[{target,args}],targets:[target],turn:1};
 const seen=[];let n=0;const die=(sides,ctx={})=>{const value=n++===0?1:1+(n-2)%sides;seen.push({sides,ctx,value});return value;};
 let tier=prepareCSSGroupedTier(input,die),r=replayCSSGroupedTier(tier,{die,interactivePrivate:true});
 const tape=structuredClone(tier.publicTape);
 for(let i=0;r.pending&&i<32;i++){
  const p=r.pending;
  tier=JSON.parse(JSON.stringify(tier));
  const choices=tier.privateChoices[p.attackId]??={};
  (choices[p.group]??={})[p.key]=p.choices[0];
  r=replayCSSGroupedTier(tier,{die,interactivePrivate:true});
 }
 assert.equal(r.pending,undefined);
 assert.equal(r.publicResults[0].hits,1);assert.equal(r.privateResults[0].hits,1);
 assert.deepEqual(tier.attacks[0].groups,[{}]);
 assert.deepEqual(tier.publicTape,tape);
 assert.ok(marked(r.states.b.real)>0);assert.ok(marked(r.states.b.css.apparentDamage)>0);
 assert.ok(tier.attacks[0].piercingPublicJournal.dice.length>0);
 // Compare each track against the ordinary piercing damage reducer using its
 // recorded dice and independent defender decisions (no second damage rules).
 const ordinary=(a,state,libraryId,values)=>{
  const choices={},extras=[];let result;
  for(let attempt=0;attempt<32;attempt++){
   let cursor=0;
   result=advancePiercingMissile({...a,piercingExtras:extras},{...state,libraryId:state.libraryId??libraryId},{choices,die:()=>values[cursor++].value,turn:1});
   if(result.complete){if(!Object.hasOwn(state,'libraryId'))delete result.state.libraryId;return result.state;}
   const p=result.pending;
   if(p.choiceType==='piercingRemainder')extras.push(p.choices[0]);
   else (choices[p.hitIndex]??={})[p.choiceType==='system'?'systemChoice':'sideChoice']=p.choices[0];
  }
  assert.fail('Unresolved canonical piercing choice');
 };
 const p=tier.attacks[0];
 assert.deepEqual(r.states.b.real,ordinary(p.actual,tier.states.b.real,capital.id,p.piercingPrivateJournal.dice));
 assert.deepEqual(r.states.b.css.apparentDamage,ordinary(p.apparent,tier.states.b.css.apparentDamage,LIB.id,p.piercingPublicJournal.dice));
 const publicEvent=cssPublicEvents([{type:'css_grouped_fire',kind:'ballistic',turn:1,phase:'fire_resolution',attacks:r.publicResults}]);
 assert.equal(publicEvent[0].attacks[0].missileType,'P');
 assert.ok(!JSON.stringify(publicEvent).includes('piercingDice'));
 assert.deepEqual(replayCSSGroupedTier(JSON.parse(JSON.stringify(tier)),{interactivePrivate:true}).publicResults,r.publicResults);
});
test('CSS piercing hidden-only hit does not disclose the warhead or location dice',()=>{
 const {source,target,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
 source.private_state.trial.ewAllocation.offensive.b=8;
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{P:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[{targetId:'b',count:1,mode:'normal',missileType:'P'}],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units:ships,turn:1};
 const roll=Array.from({length:20},(_,i)=>i+1).find(v=>{const p=compareBallisticShipCSS(args,v);return p.actual.result.hits>p.apparent.result.hits;});
 assert.ok(roll);const seen=[];let n=0;
 const die=(sides,ctx={})=>{const value=n++===0?roll:1+(n-2)%sides;seen.push({sides,ctx,value});return value;};
 const r=resolveCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},die);
 assert.equal(r.publicResults[0].hits,0);assert.equal(r.publicResults[0].missileType,undefined);
 assert.equal(r.privateResults[0].missileType,'P');assert.equal(r.publicTape.length,1);
 assert.equal(marked(r.states.b.css.apparentDamage),0);assert.ok(marked(r.states.b.real)>0);
 assert.ok(seen.slice(1).every(x=>x.ctx.privateTo==='p2'));
});

import {advanceFlashMissile} from '../shared/ballistic-flash.mjs';
test('CSS Flash missile uses the ordinary fixed-warhead reducer on independent signatures',()=>{
 const {source,target,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
 const order={targetId:'b',count:1,mode:'normal',missileType:'F'};
 assert.equal(cssBallisticOrderSupported(profile.id,order),true);
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{F:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[order],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units:ships,turn:1};
 let n=0;const die=sides=>n++===0?1:1+(n-2)%sides;
 const tier=prepareCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},die);
 const r=replayCSSGroupedTier(tier,{die}),p=tier.attacks[0];
 assert.equal(r.publicResults[0].missileType,'F');assert.equal(r.privateResults[0].missileType,'F');
 assert.ok(marked(r.states.b.real)>0);assert.ok(marked(r.states.b.css.apparentDamage)>0);
 const ordinary=(a,units,state,journal)=>{
  const origin=a.preview.origin;
  const attack={...a,flashOrigin:{q:origin.q,r:origin.r,sameHexPrevious:origin.sameHexPrevious},flashJournal:journal};
  const result=advanceFlashMissile(attack,units,{b:state},1,()=>assert.fail('Unexpected unrecorded canonical Flash die'));
  assert.equal(result.complete,true);return result.states.b;
 };
 assert.deepEqual(r.states.b.real,ordinary(p.actual,ships,tier.states.b.real,p.flashProgress.private.b));
 assert.deepEqual(r.states.b.css.apparentDamage,ordinary(p.apparent,[source,chameleonCombatTarget(target)],tier.states.b.css.apparentDamage,p.flashProgress.public));
 assert.deepEqual(replayCSSGroupedTier(JSON.parse(JSON.stringify(tier))).publicResults,r.publicResults);
 const event=cssPublicEvents([{type:'css_grouped_fire',kind:'ballistic',turn:1,phase:'fire_resolution',attacks:r.publicResults}]);
 assert.equal(event[0].attacks[0].missileType,'F');assert.ok(!JSON.stringify(event).includes('flashJournal'));
});
test('CSS Flash missile ordinary primary hit applies ordinary and concealed same-hex collateral once',()=>{
 const {source,target,ships}=setup(),primary=make('c','p2',target.q,target.facing,LIB),ordinary=make('d','p2',target.q,target.facing,LIB);
 const units=[...ships,primary,ordinary],profile=shipBallisticProfile('class-s-missile-rack');
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{F:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[{targetId:'c',count:1,mode:'normal',missileType:'F'}],targets:[primary],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target:primary,units,turn:1};
 let n=0;const die=sides=>n++===0?1:1+(n-2)%sides;
 const tier=prepareCSSGroupedTier({kind:'ballistic',entries:[{target:primary,args}],targets:[primary],turn:1},die);
 const r=replayCSSGroupedTier(tier,{die});
 assert.ok(marked(r.states.c.real)>0);assert.ok(marked(r.states.d.real)>0);
 const privateRow=r.privateResults[0],a=tier.attacks[0].actual,origin=a.preview.origin;
 const canonical=advanceFlashMissile({...a,flashOrigin:{q:origin.q,r:origin.r,sameHexPrevious:origin.sameHexPrevious},flashJournal:tier.attacks[0].flashProgress.private.b},units.filter(u=>u.id!=='d'),{b:tier.states.b.real},1,()=>assert.fail('Unexpected canonical collateral die'));
 assert.equal(canonical.complete,true);assert.deepEqual(r.states.b.real,canonical.states.b);assert.deepEqual(privateRow.trace,canonical.trace);
 assert.equal(r.privateResults.length,1);assert.equal(r.privateResults[0].targetId,'b');assert.equal(r.privateResults[0].collateral,true);
 assert.ok(r.publicResults[0].trace.some(e=>e.targetId==='d'&&e.collateral));
 assert.ok(r.publicResults[0].trace.some(e=>e.targetId==='b'&&e.collateral));
 // Hidden primary with ordinary neighbours now follows physical impact.
 const hiddenArgs={...args,target,salvo:{...salvo,targetId:'b'}};
 const hiddenRoll=Array.from({length:20},(_,n)=>n+1).find(roll=>{const p=compareBallisticShipCSS(hiddenArgs,roll);return p.actual.result.hits>p.apparent.result.hits;});
 assert.ok(hiddenRoll);
 let first=true,location=0;const hiddenDie=sides=>first?(first=false,hiddenRoll):1+(location++%sides);
 const hidden=prepareCSSGroupedTier({kind:'ballistic',entries:[{target,args:hiddenArgs}],targets:[target],turn:1},hiddenDie);
 const h=replayCSSGroupedTier(hidden,{die:hiddenDie});
 assert.equal(h.publicResults[0].hits,0);assert.equal(h.publicResults[0].collateralHit,true);assert.equal(h.publicResults[0].missileType,'F');
 assert.equal(h.privateResults[0].hits,1);assert.equal(marked(h.states.b.css.apparentDamage),0);assert.ok(marked(h.states.b.real)>0);
 assert.ok(h.publicResults[0].trace.every(x=>x.targetId!=='b'));
 assert.ok(h.publicResults[0].trace.some(x=>x.targetId==='c'&&x.collateral));
 const publicEvent=cssPublicEvents([{type:'css_grouped_fire',kind:'ballistic',turn:1,phase:'fire_resolution',attacks:h.publicResults}]);
 assert.equal(publicEvent[0].attacks[0].missileType,'F');assert.equal(publicEvent[0].attacks[0].collateralHit,true);
});

import {expandBallisticSalvo,prepareBallisticCraftAttack,advanceBallisticCraftAttack} from '../shared/ballistic-craft-impact.mjs';
import {multiwarheadCount} from '../shared/ship-missile-technology.mjs';
import {cssImpactAlias} from '../shared/chameleon-ballistics.mjs';
test('CSS multiwarhead uses independent canonical fighter impacts with distinct slots and public aliases',()=>{
 const {source,ships}=setup(),profile=shipBallisticProfile('class-s-missile-rack');
 const target={...newFighterFlight('centauri-rutarian-v2-2e-sf'),id:'flight',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:4,r:0,facing:4};
 const units=[...ships,target],order={targetId:target.id,count:1,mode:'normal',missileType:'M'};
 assert.ok(cssBallisticOrderSupported(profile.id,order,'fighter-flight'));
 assert.equal(cssBallisticOrderSupported(profile.id,order,'ship'),false);
 const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{M:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[order],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 assert.equal(launch.state.stored,0);
 const parent={...launch.salvos[0],publicCSSId:'salvo-1-1',submunitionCount:6};
 assert.equal(cssBallisticSalvoView(parent,0).missileType,'M');
 const salvos=expandBallisticSalvo({...parent,count:multiwarheadCount(parent,6)});
 assert.equal(salvos.length,6);assert.equal(new Set(salvos.map(cssImpactAlias)).size,6);
 const entries=salvos.map(salvo=>({target,args:{salvo,source,target,units,turn:1,initial:units,disruptions:[],aspect:{direction:'forward'}}}));
 const tier=prepareCSSGroupedTier({kind:'ballistic',entries,targets:[target],turn:1},()=>1);
 const r=replayCSSGroupedTier(JSON.parse(JSON.stringify(tier)));
 assert.equal(r.publicResults.length,6);assert.equal(r.publicTape.length,6);
 assert.ok(r.publicResults.every(a=>a.missileType==='M'&&a.hits===1));
 const slots=r.publicResults.flatMap(a=>a.trace.map(x=>x.slot));assert.equal(new Set(slots).size,6);
 let expected=structuredClone(target),usedSlots=[];
 for(const entry of entries){
  const a=prepareBallisticCraftAttack(entry.args,()=>1);
  let result=advanceBallisticCraftAttack(a,target,expected,{source,usedSlots,die:()=>1});
  if(!result.complete)result=advanceBallisticCraftAttack(a,target,expected,{source,usedSlots,choices:{0:{fighterSlot:result.pending.choices[0]}},die:()=>1});
  assert.equal(result.complete,true);expected=result.state;usedSlots=result.usedSlots;
 }
 assert.deepEqual(r.states.flight.real,expected);
 const event=cssPublicEvents([{type:'css_grouped_fire',kind:'ballistic',turn:1,phase:'fire_resolution',attacks:r.publicResults}]);
 assert.ok(event[0].attacks.every(a=>a.missileType==='M'&&a.salvoId.startsWith('salvo-1-1-sub-')));
 assert.ok(!JSON.stringify(event).includes('rack-secret'));
});


test('ordinary craft ballistic damage supports saved owner-directed fighter selection and opaque spread aliases',()=>{
 const {source,ships}=setup(),target={...newFighterFlight('centauri-rutarian-v2-2e-sf'),id:'flight',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:4,r:0,facing:4};
 const units=[...ships,target],launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'rack-secret',targets:[target],orders:[{targetId:target.id,count:2,mode:'normal'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvos=expandBallisticSalvo({...launch.salvos[0],publicCSSId:'salvo-1-1'});
 const entries=salvos.map(salvo=>({target,args:{salvo,source,target,units,turn:1,initial:units,disruptions:[],aspect:{direction:'forward'}}}));
 let state={turn:1,status:'active',phase:'fire_resolution',ships,fighterFlights:[target],cssGroupedTier:prepareCSSGroupedTier({kind:'ballistic',entries,targets:[target],turn:1},()=>1),journal:[]};
 let r=replayCSSGroupedTier(state.cssGroupedTier,{interactivePrivate:true}),selected=[];
 for(let n=0;r.pending&&n<8;n++){
  queueCSSGroupedDamage(state,r.pending);state=JSON.parse(JSON.stringify(state));
  assert.equal(privatePhaseView(state,'p1'),null);
  const prompt=privatePhaseView(state,'p2');assert.equal(prompt.choiceType,'fighterSlot');
  const value=prompt.choices.at(-1);selected.push(value);
  const command={type:'private-phase-complete',taskId:prompt.id,value};
  assert.throws(()=>completeCSSGroupedDamage(state,'p1',command));
  completeCSSGroupedDamage(state,'p2',command);r=replayCSSGroupedTier(state.cssGroupedTier,{interactivePrivate:true});
 }
 assert.equal(r.pending,undefined);assert.equal(new Set(selected).size,2);
 assert.ok(r.publicResults.every(a=>a.salvoId.startsWith('salvo-1-1-spread-')));
 assert.deepEqual(state.journal,[]);
});

test('mixed ordinary missile and Flash fighter damage replays in order with saved defender choices',()=>{
 const {source,ships}=setup(),target={...newFighterFlight('centauri-rutarian-v2-2e-sf'),id:'flight',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:4,r:0,facing:4};
 const units=[...ships,target],profile=shipBallisticProfile('class-s-missile-rack'),entry=code=>{
  const launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{[code]:1}}),profile,turn:1,source,mountId:'rack-'+code,orders:[{targetId:target.id,count:1,mode:'normal',missileType:code}],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
  return {target,args:{salvo:{...launch.salvos[0],publicCSSId:'salvo-1-'+(code==='B'?1:2)},source,target,units,turn:1,initial:units,disruptions:[],aspect:{direction:'forward'}}};
 };
 const die=()=>1;
 let tier=prepareCSSGroupedTier({kind:'ballistic',entries:[entry('B'),entry('F')],targets:[target],turn:1},die);
 assert.equal(tier.deferredPublic,true);
 const selections=[];
 let r=replayCSSGroupedTier(tier,{interactivePrivate:true,die});
 for(let n=0;r.pending&&n<8;n++){
  const p=r.pending;selections.push(p.key);
  tier=JSON.parse(JSON.stringify(tier));(tier.privateChoices[p.attackId]??={})[p.group]={[p.key]:p.choices.at(-1)};
  r=replayCSSGroupedTier(tier,{interactivePrivate:true,die});
 }
 assert.equal(r.pending,undefined);
 assert.deepEqual(selections,['fighterSlot','flashFighterSlot']);
 assert.equal(r.publicResults.length,2);
 assert.ok(r.states.flight.real.fighters.some(x=>x.damage||x.destroyed));
 assert.deepEqual(replayCSSGroupedTier(JSON.parse(JSON.stringify(tier)),{interactivePrivate:true}).states,r.states);
});

import {resolveCSSFlashMissile} from '../shared/chameleon-flash-journal.mjs';
test('apparent-only Flash impact does not mark an ordinary third party',()=>{
 const {source,target,ships}=setup(),ordinary=make('c','p2',target.q,target.facing,LIB),units=[...ships,ordinary];
 const profile=shipBallisticProfile('class-s-missile-rack'),launch=commitBallisticLaunch({state:newBallisticLauncher({profile,loadout:{F:1}}),profile,turn:1,source,mountId:'rack-secret',orders:[{targetId:target.id,count:1,mode:'normal',missileType:'F'}],targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo={...launch.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source,target,units,turn:1};
 const pair=compareBallisticShipCSS(args,1);
 // Exercise the adjudication branch directly, independent of hull thresholds.
 pair.actual.result.hits=0;pair.apparent.result.hits=1;
 const states={b:target.private_state.trial.condition.damage,c:ordinary.private_state.trial.condition.damage};
 let n=0;
 const r=resolveCSSFlashMissile({ships:units,states,cssStates:{b:target.private_state.trial.chameleon},apparent:pair.apparent,actual:pair.actual,turn:1,progress:{public:[],private:{}},publicDie:()=>1+(n++%20),privateDie:()=>assert.fail('False-only hit cannot roll actual damage')});
 assert.equal(r.visiblePhysicalCollateral,false);assert.deepEqual(r.states,states);
 assert.ok(marked(r.cssStates.b.apparentDamage)>0);
 assert.equal(r.privateOutcomes.length,0);assert.ok(r.publicOutcomes.every(o=>o.targetId==='b'));
});

import {cssFighterBallisticSupported} from '../shared/chameleon-ballistics.mjs';
import {commitFighterBallistics} from '../shared/fighter-ballistic.mjs';
test('registered fighter ballistic profiles use canonical ammunition and CSS damage',()=>{
 for(const weapon of ['basic-fighter-missile','light-ion-torpedo','y-fighter-missile','light-molecular-torpedo']){
  const data=FIGHTER_CATALOG.find(d=>d.ammunitionWeapon?.id===weapon);
  assert.ok(data);assert.ok(cssFighterBallisticSupported(weapon));
  const {target,ships}=setup(),flight={...newFighterFlight(data.id),id:'launch-flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1,speed:0};
  for(const x of flight.fighters)x.ammunition={[weapon]:1};
  const units=[...ships,flight],orders=[{mountId:weapon,salvos:[{targetId:'b',count:1,mode:'normal'}]}];
  const launched=commitFighterBallistics(flight,units,1,orders);
  assert.equal(launched.salvos.length,1);assert.equal(launched.flight.fighters.reduce((n,x)=>n+(x.ammunition?.[weapon]??0),0),5);
  const salvo={...launched.salvos[0],publicCSSId:'salvo-1-1'},args={salvo,source:launched.flight,target,units,turn:1};
  const r=resolveCSSGroupedTier({kind:'ballistic',entries:[{target,args}],targets:[target],turn:1},sides=>sides===20?1:sides);
  assert.equal(r.publicResults[0].hits,1);assert.equal(r.privateResults[0].hits,1);
  assert.equal(r.privateResults[0].groups[0].damage,rollBallisticDamage({salvo,hitIndex:1,die:sides=>sides}).damage);
  if(weapon!=='y-fighter-missile'){assert.ok(marked(r.states.b.real)>0);assert.ok(marked(r.states.b.css.apparentDamage)>0);}
  const view=cssBallisticSalvoView(salvo,0);assert.equal(view.weaponId,weapon);assert.equal(view.mountId,undefined);assert.equal(view.sourceSnapshot,undefined);
 }
});
