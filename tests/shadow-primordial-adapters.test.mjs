import test from 'node:test';
import assert from 'node:assert/strict';
import {beginShadowPilotTurn,finishShadowPilotTurn,recordShadowTendrilLoss,shadowPilotEffects} from '../shared/shadow-stage1.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {SHADOW_BATTLE_CRUISER_SOURCE as b} from '../shared/shadow-battle-cruiser-source.mjs';
import {SHADOW_FIGHTER_CARRIER_SOURCES} from '../shared/shadow-fighter-carriers-source.mjs';
const ancient={shadow:{integratedPilot:true},scs:{systems:[{id:'pilot',kind:'pilot',boxes:4},{id:'structure',kind:'structure',boxes:40}]}};
const primordial={...ancient,source:b.source};
const condition=()=>({damage:{tracks:{pilot:{marked:0},structure:{marked:0}}}});
test('actual pilot turn ledger applies Primordial divisor and persistent wounds',()=>{
 for(const [h,want] of [[ancient,2],[primordial,1]]){
  let c=beginShadowPilotTurn(h,condition(),1);c.damage.tracks.structure.marked=17;c.damage.tracks.pilot.marked=1;
  c=recordShadowTendrilLoss(h,c,1,3);c=finishShadowPilotTurn(h,c,1);
  assert.equal(shadowPilotEffects(h,c,2).pain,want);assert.equal(shadowPilotEffects(h,c,2).penalty,want+1);
  assert.equal(shadowPilotEffects(h,c,3).penalty,1);
 }
});
test('actual fighter operational stats reflect autonomous control',()=>{
 const flight={flightType:'shadow-medium-fighter-v2-2e-sf',fighters:[{slot:1,damage:0}],shadowAutonomous:true};
 const stats=fighterOperationalStats(flight);
 assert.equal(stats.initiativeBonus,17);assert.equal(stats.offensiveBonus,6);
 const supported=fighterOperationalStats({...flight,shadowAutonomous:false});assert.equal(supported.initiativeBonus,20);assert.equal(supported.offensiveBonus,8);
});
test('Battle Cruiser reference matches the printed fighter capacity and six diffuser layout',()=>{
 assert.equal(b.combatPoints,4925);assert.equal(b.limitedDeploymentPercent,33);
 assert.equal(b.hangar.fighters,24);assert.equal(SHADOW_FIGHTER_CARRIER_SOURCES.find(x=>x.sha256===b.source.sha256).printedCapacity,24);
 assert.equal(b.diffuserPairs.length*2,6);assert.equal(b.diffuserPairs.reduce((n,p)=>n+p.dischargeRate*2,0),70);
 assert.equal(b.diffuserPairs.reduce((n,p)=>n+p.capacityPerSide.reduce((a,v)=>a+v,0)*2,0),570);
});
