import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {SCENARIO_RULES} from '../shared/battle-phase-data.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {validateHyperspaceFleetAdmission} from '../shared/hyperspace-fleet-admission.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {asturiasTestYear} from '../shared/asturias-deployment.mjs';

const players=[{user_id:'p1'},{user_id:'p2'}];
const config={mapPreset:'standard',environment:'hyperspace',terrainType:'hyperspace',mode:'multiplayer',owners:['p1','p2']};
const hazards=[
 {id:'w',type:'hyperspace-whirlpool',centre:{q:5,r:10},clockwise:true},
 {id:'v',type:'hyperspace-waveform',hexes:[{q:5,r:9},{q:5,r:10}],speed:1,direction:1},
 {id:'r',type:'hyperspace-rapids',hexes:[{q:3,r:10}],severity:3,flowDirection:1,resistanceByOwner:{p1:1,p2:0}}
];
const row=(h,id,owner,q)=>{
 const year=asturiasTestYear(h.id),facing=owner==='p1'?1:4;
 return {id,owner_id:owner,label:h.name,q,r:10,facing,speed:0,private_state:{trial:{
  ...newVorchanTrialState(id,owner,q,10,facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{},
  ...(year!==undefined?{asturiasScenarioYear:year}:{})
 }}};
};
test('every admitted catalogue hull starts through the real engine for each hazard combination',()=>{
 const base=getBuiltinShip('centauri-vorchan-v3-2e-sf');
 let admitted=0,rejected=0;
 for(const item of listBuiltinShips().filter(x=>x.selectable&&x.automaticCombatReady)){
  const h=getBuiltinShip(item.id);
  for(const hs of [[hazards[0]],[hazards[1]],[hazards[2]],hazards]){
   const entries=[{catalogId:h.id,q:3,r:10},{catalogId:base.id,q:15,r:10}];
   try{validateHyperspaceFleetAdmission(entries,hs,getBuiltinShip);}
   catch(e){assert.match(e.message,/ · /);rejected++;continue;}
   const {scenario}=validateScenarioHazards(hs,config);
   assert.doesNotThrow(()=>createBattle([row(h,'a','p1',3),row(base,'b','p2',15)],players,'standard',{
    operations:true,mapEnvironment:'hyperspace',scenario:{...SCENARIO_RULES,...scenario,terrainType:'hyperspace'}
   }),h.id+' '+hs.map(x=>x.type).join(','));
   admitted++;
  }
 }
 assert.ok(admitted>500);assert.ok(rejected>0);
});
test('fleet admission names the ship and detects a singularity deployment',()=>{
 const id='centauri-vorchan-v3-2e-sf';
 assert.throws(()=>validateHyperspaceFleetAdmission([{catalogId:id,q:5,r:10}],[hazards[0]],getBuiltinShip),/Vorchan.*singularity/i);
 assert.throws(()=>validateHyperspaceFleetAdmission([{catalogId:'centauri-mograth-v2-2e-sf',q:3,r:10}],[hazards[0]],getBuiltinShip),/Mograth.*pivot/);
 assert.doesNotThrow(()=>validateHyperspaceFleetAdmission([{catalogId:'centauri-mograth-v2-2e-sf',q:3,r:10}],[hazards[2]],getBuiltinShip));
});

test('both D’Sharda variants are admitted to waveform and whirlpool terrain',()=>{
 for(const id of ['narn-dsharda-v1-2e-rp2','narn-dsharda-pulse-v1-2e-rp2']){
  const h=getBuiltinShip(id);
  assert.equal(h.class,'light_combat');
  for(const hs of [[hazards[0]],[hazards[1]],[hazards[0],hazards[1]]])
   assert.doesNotThrow(()=>validateHyperspaceFleetAdmission([{catalogId:id,q:3,r:10}],hs,getBuiltinShip));
 }
});
