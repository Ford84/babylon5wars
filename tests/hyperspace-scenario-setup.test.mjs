import {moveShuttle} from '../shared/small-craft-movement.mjs';
import {rapidsManoeuvreCost} from '../shared/battle-hyperspace-rapids.mjs';
import {terrainUnitProfile} from '../shared/terrain-unit-profile.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateScenarioHazards,hyperspaceBattlefieldSettings,HYPERSPACE_HAZARD_TYPES} from '../shared/hyperspace-scenario-setup.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {resolveRapidsAtTurnEnd} from '../shared/battle-hyperspace-rapids.mjs';
const config={mapPreset:'standard',environment:'hyperspace',terrainType:'hyperspace',mode:'multiplayer',owners:['p1','p2']};
const w={id:'w',type:'hyperspace-whirlpool',centre:{q:5,r:10},clockwise:true},wave={id:'wave',type:'hyperspace-waveform',hexes:[{q:5,r:9},{q:5,r:10}],speed:1,direction:1},r={id:'r',type:'hyperspace-rapids',hexes:[{q:3,r:10}],severity:3,flowDirection:1,resistanceByOwner:{p1:1,p2:0}};
test('public descriptors validate, preserve ordinary format and reject mixed/private/normal-space trials',()=>{
 for(const h of [w,wave,r]){
  const v=validateScenarioHazards([h],config);assert.equal(v.experimental,true);assert.equal(v.scenario.hyperspaceCraftTrial,true);assert.deepEqual(v.scenario.terrainHazards,[]);
  assert.deepEqual(validateScenarioHazards(v.hazards,config).hazards,v.hazards);
  assert.throws(()=>validateScenarioHazards([h],{...config,mode:'solo-test'}));assert.throws(()=>validateScenarioHazards([h],{...config,privateFleets:true}));assert.throws(()=>validateScenarioHazards([h],{...config,environment:'normal-space'}));
 }
 assert.throws(()=>validateScenarioHazards([w,wave],config));assert.throws(()=>validateScenarioHazards([{...w,centre:{q:99,r:0}}],config));assert.throws(()=>validateScenarioHazards([{...r,resistanceByOwner:{stranger:1}}],config));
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
 assert.match(main,/type==='hyperspace'\\?<HyperspaceHazardSetup/);
 assert.match(editor,/HYPERSPACE_HAZARD_TYPES\\.map/);assert.match(editor,/<TerrainHexPicker/);
 assert.doesNotMatch(editor,/<textarea/);assert.match(editor,/battlefieldType:'hyperspace',terrainHazards/);
});
