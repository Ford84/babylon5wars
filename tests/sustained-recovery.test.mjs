import test from 'node:test';
import assert from 'node:assert/strict';
import {shortestArcRecovery} from '../shared/sustained-recovery.mjs';
import {prepareShipPower,initialiseAdvancedState,finishAdvancedPowerTurn} from '../shared/advanced-ship-state.mjs';
import {resolveSustainedShot,sustainedConfig} from '../shared/sustained-fire.mjs';
import {readFileSync} from 'node:fs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const hull=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
hull.weapons=hull.weapons.map(w=>weaponRecord(w.id));
const cfg=sustainedConfig({power:7,armingTurns:3,maxTurns:3});
const conditions={targetId:'enemy',inArc:true,lineOfSight:true,movementQualified:true};
const laser='laser_1';
function active(){
 let t={advancedSystems:initialiseAdvancedState(hull)};
 for(let turn=1;turn<=3;turn++){
  const r=prepareShipPower({hull,trial:t,turn,deactivated:['pulsar_2','pulsar_3','pulsar_4','pulsar_5','sensors','jammer'],doubleArm:[laser]});
  t={powerAllocation:r.allocation,advancedSystems:r.advancedSystems};
  if(turn<3)t=finishAdvancedPowerTurn(t,turn);
 }
 t.advancedSystems.sustained[laser]=resolveSustainedShot(cfg,t.advancedSystems.sustained[laser],conditions,true);return t;
}
test('recovery search prioritises earliest travelled hex, then shortest sequence',()=>{
 const graph={start:[['a',[0,1]],['b',[1,1]]],a:[['c',[0,1]]],c:[['goal',[0,1]]],b:[['goal',[0,1]]],goal:[]};
 const r=shortestArcRecovery('start',{goal:u=>u==='goal',clear:()=>true,keyOf:u=>u,successors:u=>graph[u].map(([unit,cost])=>({unit,cost}))});
 assert.deepEqual(r,{status:'found',cost:[0,3]});
});
test('recovery never crosses broken LOS or claims success after search limit',()=>{
 const opts={goal:u=>u===3,clear:u=>u!==2,keyOf:u=>u,successors:u=>[{unit:u+1,cost:[1,1]}]};
 assert.equal(shortestArcRecovery(0,opts).status,'unreachable');
 assert.equal(shortestArcRecovery(0,{...opts,clear:()=>true,maxStates:1}).status,'limit');
});
test('explicit reactor shutdown interrupts active beam without phantom double-arm demand',()=>{
 const t=active(),r=prepareShipPower({hull,trial:t,turn:4,shutdown:true});
 assert.equal(r.budget.sustainedPower,0);assert.equal(r.advancedSystems.sustained[laser].active,null);assert.equal(r.advancedSystems.sustained[laser].completed,true);assert.equal(r.advancedSystems.sustained[laser].cooldownTurn,null);
});
test('destroyed mount interrupts the active beam without allocating double power',()=>{
 const r=prepareShipPower({hull,trial:active(),turn:4,destroyedSystems:[laser],shutdown:true});
 assert.equal(r.budget.sustainedPower,0);assert.equal(r.advancedSystems.sustained[laser].active,null);
});
