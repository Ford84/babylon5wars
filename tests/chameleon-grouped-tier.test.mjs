import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {commitBallisticLaunch,newBallisticLauncher} from '../shared/ballistic-weapons.mjs';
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
