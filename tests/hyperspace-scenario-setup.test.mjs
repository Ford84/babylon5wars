import {moveShuttle} from '../shared/small-craft-movement.mjs';
import {rapidsManoeuvreCost} from '../shared/battle-hyperspace-rapids.mjs';
import {terrainUnitProfile} from '../shared/terrain-unit-profile.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateScenarioHazards,hyperspaceBattlefieldSettings,HYPERSPACE_HAZARD_TYPES} from '../shared/hyperspace-scenario-setup.mjs';
import {createBattle,battleView,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {resolveRapidsAtTurnEnd} from '../shared/battle-hyperspace-rapids.mjs';
const config={mapPreset:'standard',environment:'hyperspace',terrainType:'hyperspace',mode:'multiplayer',owners:['p1','p2']};
const w={id:'w',type:'hyperspace-whirlpool',centre:{q:5,r:10},clockwise:true},wave={id:'wave',type:'hyperspace-waveform',hexes:[{q:5,r:9},{q:5,r:10}],speed:1,direction:1},r={id:'r',type:'hyperspace-rapids',hexes:[{q:3,r:10}],severity:3,flowDirection:1,resistanceByOwner:{p1:1,p2:0}};
test('public descriptors validate, preserve ordinary format and accept combined categories and reject private/normal-space trials',()=>{
 for(const h of [w,wave,r]){
  const v=validateScenarioHazards([h],config);assert.equal(v.experimental,true);assert.equal(v.scenario.hyperspaceCraftTrial,true);assert.deepEqual(v.scenario.terrainHazards,[]);
  assert.deepEqual(validateScenarioHazards(v.hazards,config).hazards,v.hazards);
  assert.throws(()=>validateScenarioHazards([h],{...config,mode:'solo-test'}));assert.throws(()=>validateScenarioHazards([h],{...config,privateFleets:true}));assert.throws(()=>validateScenarioHazards([h],{...config,environment:'normal-space'}));
 }
 assert.deepEqual(validateScenarioHazards([w,wave,r],config).hazards.map(h=>h.type),HYPERSPACE_HAZARD_TYPES);assert.throws(()=>validateScenarioHazards([w,{...w,id:'w2'}],config),/one singularity/);assert.throws(()=>validateScenarioHazards([{...w,centre:{q:99,r:0}}],config));assert.throws(()=>validateScenarioHazards([{...r,resistanceByOwner:{stranger:1}}],config));
 const ordinary=[{id:'dust',type:'dust',hexes:[{q:2,r:2}]}];assert.throws(()=>validateScenarioHazards(ordinary,config),/Only hyperspace/);
 assert.throws(()=>validateScenarioHazards([...ordinary,w],config),/Only hyperspace/);
 assert.deepEqual(validateScenarioHazards(ordinary,{...config,environment:'normal-space',terrainType:'clear-space'}),{hazards:ordinary,scenario:{terrainHazards:ordinary},experimental:false});
 assert.deepEqual(validateScenarioHazards([],config).hazards,[]);
});
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:3+i*8,r:10,facing:i?4:1,speed:2,private_state:{trial:newVorchanTrialState('s'+i,p.user_id,3+i*8,10,i?4:1)}}));
test('validated configuration admits ordinary carrier craft operations, with saved map markers and rapids drift',()=>{
 for(const descriptor of [w,wave,r]){
  const {scenario}=validateScenarioHazards([descriptor],config),s=createBattle(rows(),players,'standard',{operations:true,mapEnvironment:'hyperspace',scenario:{...scenario,terrainType:'hyperspace'}});
  assert.equal(s.operations,true);assert.equal(battleView(s,'p1').hyperspaceObjects.length,1);
  if(descriptor===r){const x=s.shuttles[0];Object.assign(x,{status:'deployed',q:3,r:10,speed:0});resolveRapidsAtTurnEnd(s);assert.equal(x.q,6);assert.equal(s.ships[0].q,6);assert.equal(x.hyperspaceRapids.resistanceLevels,1);}
 }
});

test('shuttle completion and cancellation use the same hazard-adjusted extended-turn cost',()=>{
 const {scenario}=validateScenarioHazards([r],config),s=createBattle(rows(),players,'standard',{operations:true,mapEnvironment:'hyperspace',scenario:{...scenario,terrainType:'hyperspace'}});
 const x=s.shuttles[0];Object.assign(x,{status:'deployed',q:3,r:10,speed:3,facing:1,motionFacing:1});
 x.movement={turn:2,remaining:3,started:false,spent:0,turnDelay:0,extendedTurn:{totalCost:5,initialThrust:1,direction:1,startedTurn:1}};
 const state={...x,extendedTurn:x.movement.extendedTurn},needed=rapidsManoeuvreCost(x,state,terrainUnitProfile(x),{type:'extended-complete'},4);
 // Regardless of the field's direction, the two choices are mutually exclusive.
 let completed=false,cancelled=false;try{moveShuttle(x,{type:'extended-complete'});completed=true;}catch(e){assert.match(e.message,/Insufficient shuttle thrust/);}try{moveShuttle(x,{type:'extended-cancel'});cancelled=true;}catch(e){assert.match(e.message,/Only An Impossible Extended Turn/);}
 assert.ok(Number.isInteger(needed));assert.notEqual(completed,cancelled);
});

import {readFileSync} from 'node:fs';
test('hyperspace map settings save each specialist terrain type without passing through ordinary terrain validation',()=>{
 assert.deepEqual(HYPERSPACE_HAZARD_TYPES,['hyperspace-whirlpool','hyperspace-waveform','hyperspace-rapids']);
 for(const h of [w,wave,r]){
  const settings=hyperspaceBattlefieldSettings([h],config);
  assert.equal(settings.mapEnvironment,'hyperspace');assert.equal(settings.terrainType,'hyperspace');
  assert.equal(settings.terrainHazards[0].type,h.type);
  assert.deepEqual(validateScenarioHazards(settings.terrainHazards,config).hazards,settings.terrainHazards);
 }
 assert.deepEqual(hyperspaceBattlefieldSettings([],{...config,mode:'solo-test'}).terrainHazards,[]);
 assert.throws(()=>hyperspaceBattlefieldSettings([{id:'ordinary',type:'asteroid',hexes:[{q:3,r:10}]}],config),/Only hyperspace/);
});
test('map setup selects the dedicated graphical hyperspace editor before normal-space terrain controls',()=>{
 const main=readFileSync(new URL('../src/TerrainHazardSetup.jsx',import.meta.url),'utf8'),editor=readFileSync(new URL('../src/HyperspaceHazardSetup.jsx',import.meta.url),'utf8');
 assert.match(main,/type==='hyperspace'\?<HyperspaceHazardSetup/);
 assert.match(editor,/HYPERSPACE_HAZARD_TYPES\.map/);assert.match(editor,/<TerrainHexPicker/);
 assert.doesNotMatch(editor,/<textarea/);assert.match(editor,/battlefieldType:'hyperspace',terrainHazards/);
});

import {drainEnvironmentalEffects,resolveHyperspaceEntry} from '../shared/hyperspace-effect-stack.mjs';
import {resolveWhirlpoolDrift,combinedHyperspaceManoeuvreCost,whirlpoolManoeuvreCost} from '../shared/battle-hyperspace-whirlpool.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {whirlpoolStep} from '../shared/hyperspace-hazards.mjs';
import {executeWithDice} from '../shared/battle-dice.mjs';
const combined=(descriptors=[w,wave,r],operations=false)=>createBattle(rows(),players,'standard',{operations,mapEnvironment:'hyperspace',scenario:{...validateScenarioHazards(descriptors,config).scenario,terrainType:'hyperspace'}});
const trial=u=>u.private_state.trial;
const hex=u=>({q:u.q,r:u.r});
const fixed=(...values)=>sides=>{assert.ok(values.length,'unexpected die '+sides);const v=values.shift();assert.ok(v>=1&&v<=sides);return v;};
test('stack resolves effects spawned by the current action before the interrupted continuation',()=>{
 const order=[];drainEnvironmentalEffects(['entry','resume'],v=>{order.push(v);if(v==='entry')return ['wave','singularity'];if(v==='singularity')return ['throw','landing'];});
 assert.deepEqual(order,['entry','wave','singularity','throw','landing','resume']);
 assert.throws(()=>drainEnvironmentalEffects(['loop'],()=>['loop'],{limit:3}),/safety limit/);
});
test('combined descriptors save all three types and retain the first rapids declaration regardless of category order',()=>{
 const input=[wave,r,w],settings=hyperspaceBattlefieldSettings(input,config);
 assert.deepEqual(settings.terrainHazards.map(h=>h.id),input.map(h=>h.id));
 const {scenario}=validateScenarioHazards(settings.terrainHazards,config);
 assert.deepEqual(scenario.rapidsResistance,{p1:1,p2:0});
 assert.equal(scenario.hyperspaceWhirlpool.id,w.id);assert.equal(scenario.hyperspaceWaveforms[0].id,wave.id);
 const state=combined(input,true);
 assert.deepEqual(new Set(battleView(state,'p1').hyperspaceObjects.map(x=>x.hyperspaceKind)),new Set(['whirlpool','waveform','rapids']));
 assert.ok(trial(state.ships[0]).hyperspaceRapids);assert.ok(trial(state.ships[0]).hyperspaceWhirlpool);
});
test('rapids crossing a waveform and singularity resolves contacts before resuming or stopping drift',()=>{
 const staticWave={...wave,hexes:[{q:4,r:10},{q:5,r:10}],speed:0};
 const s=combined([w,staticWave,r]),a=s.ships[0];a.speed=0;
 // Zero speed isolates the stack ordering from damage-location rolls.
 // Three hexes of drift would pass through the singularity; the ride-edge
 // result returns to its approach hex and cancels the interrupted drift.
 resolveRapidsAtTurnEnd(s,fixed(4));
 assert.deepEqual(hex(a),{q:4,r:10});
 assert.deepEqual(s.journal.filter(e=>e.shipId===a.id&&e.type.startsWith('hyperspace_')).map(e=>e.type),['hyperspace_waveform_hit','hyperspace_waveform_hit','hyperspace_whirlpool_singularity','hyperspace_waveform_hit','hyperspace_rapids_drift']);
 const saved=JSON.parse(JSON.stringify(s));resolveRapidsAtTurnEnd(saved,()=>{throw Error('must not reroll');});assert.deepEqual(saved,s);
});
test('singularity throw resolves waveform contacts in each traversed hex',()=>{
 const staticWave={...wave,hexes:[{q:6,r:10},{q:7,r:10},{q:8,r:10}],speed:0};
 const s=combined([w,staticWave,r]),a=s.ships[0];Object.assign(a,w.centre,{speed:0});
 resolveHyperspaceEntry(s,a,{q:4,r:10},fixed(5,2,4,2));
 assert.deepEqual(hex(a),{q:8,r:10});assert.equal(a.facing,3);
 assert.deepEqual(s.journal.filter(e=>e.shipId===a.id&&e.type.startsWith('hyperspace_')).map(e=>e.type),['hyperspace_whirlpool_singularity','hyperspace_waveform_hit','hyperspace_waveform_hit','hyperspace_waveform_hit']);
});
test('whirlpool drift applies a waveform contact and does not replay its phase after reload',()=>{
 const start={q:3,r:10},to=whirlpoolStep(start,w.centre,{clockwise:true});
 const s=combined([w,{...wave,hexes:[to],speed:0},r]);s.ships[0].speed=0;
 resolveWhirlpoolDrift(s,'before',()=>{throw Error('unexpected roll');});
 assert.deepEqual(hex(s.ships[0]),to);
 assert.equal(s.journal.filter(e=>e.shipId==='s0'&&e.type==='hyperspace_waveform_hit').length,1);
 const saved=JSON.parse(JSON.stringify(s));resolveWhirlpoolDrift(saved,'before',()=>{throw Error('unexpected reroll');});assert.deepEqual(saved,s);
});
test('combined ship manoeuvre cost uses the same order for preview and commit',()=>{
 let s=combined([w,wave,{...r,hexes:[{q:3,r:10},whirlpoolStep({q:3,r:10},w.centre,{clockwise:true})],severity:3}]);
 for(const p of players)s=executeBattle(s,p.user_id,{type:'power'});
 for(const p of players)s=executeBattle(s,p.user_id,{type:'initiative'},()=>p.user_id==='p1'?1:20);
 s=executeBattle(s,'p1',{type:'ew'});s=executeBattle(s,'p2',{type:'ew'},()=>1);
 const a=s.ships[0],t=trial(a),profile=terrainUnitProfile(a),state=t.movement.state;
 const options=movementOptions(a,s.turn).flatMap(x=>x.choices);
 const option=options.find(x=>x.action.type==='speed'&&Math.abs(x.action.change)===2);assert.ok(option);
 const nominal=4,expected=combinedHyperspaceManoeuvreCost(t,state,profile,option.action,nominal);
 assert.equal(expected,rapidsManoeuvreCost(t,state,profile,option.action,whirlpoolManoeuvreCost(t,state,option.action,nominal)));
 assert.equal(Object.values(option.action.thrusters).reduce((n,v)=>n+v,0),expected);
 s=executeBattle(s,'p1',{type:'move',shipId:a.id,action:option.action},()=>1);
 assert.equal(trial(s.ships[0]).movement.state.thrustSpent,expected);
});

test('interactive dice checkpoint resumes nested rapids and singularity effects without duplicate movement or rolls',()=>{
 let s=combined([w,{...wave,hexes:[{q:4,r:10},{q:5,r:10}],speed:0},r]);
 s.ships[0].speed=0;s.interactiveDice=true;s.phase='adjust';let calls=0;
 const rng=()=>{calls++;return 4;};
 const execute=(base,actor,command,die)=>{const state=structuredClone(base);resolveRapidsAtTurnEnd(state,die);return state;};
 s=executeWithDice(s,'p2',{type:'finish-turn'},rng,execute);
 assert.equal(s.diceRequest.label,'Hyperspace Whirlpool');assert.equal(s.diceRequest.actorId,'p1');assert.equal(calls,0);
 assert.deepEqual(hex(s.ships[0]),{q:3,r:10},'unacknowledged effect stack must not commit partial displacement');
 s=executeWithDice(JSON.parse(JSON.stringify(s)),'p1',{type:'dice-roll',requestId:s.diceRequest.id},rng,execute);
 s=executeWithDice(JSON.parse(JSON.stringify(s)),'p1',{type:'dice-ok',requestId:s.diceRequest.id},rng,execute);
 assert.equal(s.diceRequest,null);assert.equal(calls,1);assert.deepEqual(hex(s.ships[0]),{q:4,r:10});
 assert.equal(s.journal.filter(e=>e.type==='hyperspace_whirlpool_singularity').length,1);
 assert.equal(s.journal.filter(e=>e.type==='hyperspace_waveform_hit').length,3);
 assert.equal(s.hyperspaceRapidsDriftTurn,s.turn);
});
test('actual multi-hex command stops at the singularity after waveform damage',()=>{
 let s=combined([w,{...wave,hexes:[w.centre],speed:0},r]);
 for(const p of players)s=executeBattle(s,p.user_id,{type:'power'});
 for(const p of players)s=executeBattle(s,p.user_id,{type:'initiative'},()=>p.user_id==='p1'?1:20);
 s=executeBattle(s,'p1',{type:'ew'});s=executeBattle(s,'p2',{type:'ew'},()=>1);
 const a=s.ships[0],m=trial(a).movement.state;
 Object.assign(a,{q:4,r:10,facing:1,speed:2});Object.assign(m,{q:4,r:10,facing:1,motionFacing:1,speed:2,remaining:2});
 s=executeBattle(s,'p1',{type:'move',shipId:a.id,action:{type:'advance',hexes:2}},sides=>Math.min(sides,16));
 assert.deepEqual(hex(s.ships[0]),w.centre);
 assert.equal(trial(s.ships[0]).condition.damage.shipDestroyed,true);
 const effects=s.journal.filter(e=>e.shipId===a.id&&['hyperspace_waveform_hit','hyperspace_whirlpool_singularity'].includes(e.type));
 assert.deepEqual(effects.map(e=>e.type),['hyperspace_waveform_hit','hyperspace_whirlpool_singularity']);
});
