import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {hasBioDrives} from '../shared/shadow-stage1.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';

const players=['red','blue'].map(user_id=>({user_id,role:'player'}));
const affectedIds=[
 'shadow-battle-cruiser-v1-2e-wa',
 'shadow-cruiser-v2-2e-sf',
 'shadow-patrol-cruiser-v1-2e-wa',
 'shadow-scout-v2-2e-sf',
 'shadow-dreadnought-v2-2e-sf'
];
const conventional='centauri-vorchan-v3-2e-sf';
function row(libraryId,owner_id,index=0){
 const h=hullProfile(libraryId),id=owner_id+'-'+index,q=owner_id==='red'?5:14,r=10+2*index,facing=owner_id==='red'?1:4;
 return {id,owner_id,label:h.name,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner_id,q,r,facing),libraryId,shipDataRevision:h.dataRevision,fighterFlights:{}}}};
}
function savedBattle(rows){
 return JSON.parse(JSON.stringify(createBattle(rows,players,'standard',{operations:true,combatFlow:'automatic',scenario:{vorlonStartingChargePolicy:'full'},initialDie:()=>1})));
}
test('actual Power component renders saved Shadow fleets without assuming a conventional engine',async()=>{
 // Use Vite to load the real JSX and React's server renderer to exercise both
 // the calculation and the markup. This is independent of WebGL and map mode.
 const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'});
 try{
  const {Power}=await vite.ssrLoadModule('/src/PowerActions.jsx');
  const render=(ship,detail)=>renderToStaticMarkup(React.createElement(Power,{ship,t:ship.private_state.trial,turn:1,detail,send:()=>{},busy:false}));
  const check=(ship,detail)=>{
   const id=ship.private_state.trial.libraryId;
   const markup=render(ship,detail);
   assert.match(markup,/Commit Power/,id);
   assert.match(markup,/Additional Thrust Cannot Be Purchased/,id);
   assert.doesNotMatch(markup,/Power Each|NaN|Infinity/,id);
   const thrust=effectiveCondition(ship.private_state.trial,1).freeThrust;
   if(thrust>0)assert.match(markup,new RegExp('Current Bio-Drive Thrust: '+thrust+'<'),id);
  };
  // Reproduce the reported five-vessel split with fresh non-production IDs.
  const mixed=savedBattle([...affectedIds.slice(0,2).map((id,i)=>row(id,'blue',i)),...affectedIds.slice(2).map((id,i)=>row(id,'red',i))]);
  assert.equal(mixed.phase,'power');
  for(const owner of ['red','blue']){
   const detail=battleView(mixed,owner);
   for(const ship of detail.ships.filter(s=>s.owner_id===owner))check(ship,detail);
  }
  // Exercise every selectable ordinary Bio-Drive hull, not just the five
  // reported ships; scenario-only installations require a separate setup.
  const playable=HULL_PROFILES.filter(h=>h.selectable&&h.automaticCombatReady&&!h.scenarioOnly&&hasBioDrives(h));
  assert.ok(playable.length>=5);
  for(const h of playable){
   assert.equal(h.engineEfficiency,null,h.id);
   const state=savedBattle([row(h.id,'red'),row(conventional,'blue')]),detail=battleView(state,'red');
   check(detail.ships.find(s=>s.owner_id==='red'),detail);
  }
  const normal=savedBattle([row(conventional,'red'),row(conventional,'blue')]),normalDetail=battleView(normal,'red');
  const markup=render(normalDetail.ships.find(s=>s.owner_id==='red'),normalDetail);
  assert.match(markup,/Extra Thrust · .* Power Each/);
  assert.doesNotMatch(markup,/Bio-Drive/);
 }finally{await vite.close();}
});

test('SR5B.4: Freedom power interface renders individual reactor controls and saved shutdown state',async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'});
 try{
  const {Power}=await vite.ssrLoadModule('/src/PowerActions.jsx');
  const state=savedBattle([row('civilian-freedom-station-2258','red'),row(conventional,'blue')]);
  const detail=battleView(state,'red'),ship=detail.ships.find(s=>s.owner_id==='red'),t=ship.private_state.trial;
  t.powerAllocation={turn:0,shutdownReactors:['reactor_forward'],deactivated:[]};
  t.condition.damage.tracks.reactor_forward.marked=5;
  t.condition.effects.baseReactors={reactor_forward:{containmentBreach:true,powerLoss:10,isolated:true}};
  const markup=renderToStaticMarkup(React.createElement(Power,{ship,t,turn:1,detail,send:()=>{},busy:false}));
  assert.match(markup,/Section Reactors/);
  for(const section of ['forward','port','starboard','aft','primary'])assert.match(markup,new RegExp('Shut down '+section+' reactor'));
  assert.match(markup,/Offline/);assert.match(markup,/0% explosion risk/);
  assert.match(markup,/Commit Power/);
 }finally{await vite.close();}
});
