import test from 'node:test';
import assert from 'node:assert/strict';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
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
 const ordinary=[{id:'dust',type:'dust',hexes:[{q:2,r:2}]}];assert.deepEqual(validateScenarioHazards(ordinary,config),{hazards:ordinary,scenario:{terrainHazards:ordinary},experimental:false});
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
