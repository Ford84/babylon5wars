import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {warpConfig,initialBattleWarp} from '../shared/battle-warp.mjs';
import {impulseConfig} from '../shared/impulse-drive.mjs';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {setHullScopeResolver} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {jumpAvailability} from '../shared/jump-operations.mjs';
const data=JSON.parse(readFileSync(new URL('../research/confederation/constellation-test-profile.json',import.meta.url)));
test('test candidate retains original SCS fallback and both independent drives',()=>{
 assert.equal(data.combat_enabled,false);
 assert.equal(data.drives.warp.delay,5);assert.equal(data.drives.jump.delay,24);assert.equal(data.statistics.year,2247);assert.equal(data.statistics.points,1175);
 const ship=constellationTestHull();
 assert.deepEqual([ship.serviceYear,ship.combatPoints,ship.initiativeBonus,ship.rammingFactor,ship.jumpDelay,ship.warpDrive.delay],[2247,1175,7,222,24,5]);
 assert.deepEqual(ship.defence,{forward:12,aft:12,port:19,starboard:19});
 assert.deepEqual(ship.turnCost,[1,1,1,1,2,2,2,2,3,3,3,3]);
 assert.deepEqual(ship.turnDelay,[1,1,2,2,3,3,4,4,5,5,6,6]);
 assert.deepEqual([ship.accelerationCost,ship.pivotCost,ship.rollCost],[2,[2,2],[2,2]]);
 assert.deepEqual(data.systems.reactor,{outputDesignNote:98,boxes:15,armour:4,boxAndArmourSource:'original SCS'});
 const photon=data.weapons.find(w=>w.profile==='W-048');assert.equal(photon.boxesEach,8);assert.deepEqual(photon.fireControl,[4,2,-3]);
 const engines=Array.from({length:data.drives.warp.nacelles},(_,i)=>({id:'warp-'+i,kind:'warp-engine',boxes:data.drives.warp.boxesEach,verified:true}));
 const thrusters=Array.from({length:data.systems.aftThrusters.count},(_,i)=>({id:'thrust-'+i,kind:'thruster',boxes:data.systems.aftThrusters.boxesEach,verified:true}));
 const hull={graviticDrive:true,scs:{systems:[...engines,...thrusters]},warpDrive:{verified:true,delay:data.drives.warp.delay,engineIds:engines.map(x=>x.id)},impulseDrive:{verified:true,thrusterIds:thrusters.map(x=>x.id)}};
 assert.equal(warpConfig(hull).engines.length,4);assert.equal(initialBattleWarp(hull).delay,5);assert.equal(impulseConfig(hull).thrusterIds.length,2);
});
test('installed jump engine with unspecified delay is reported accurately and cannot depart',()=>{
 const hull={...constellationTestHull(),jumpDelay:null};setHullScopeResolver(()=>new Map([[hull.id,hull]]));
 try{
  const trial={libraryId:hull.id,condition:newCondition(hull.id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]}};
  const result=jumpAvailability({turn:1,jumpPoints:[]},{id:'candidate',private_state:{trial}});
  assert.equal(result.ready,false);assert.deepEqual(result.reasons,['Jump Engine Delay Unspecified']);
 }finally{setHullScopeResolver(()=>null);}
});
test('original hit charts cover every die result and remain a source reference',()=>{
 for(const rows of Object.values(data.originalHitCharts)){
  assert.equal(rows[0][0],1);assert.equal(rows.at(-1)[1],20);
  for(let i=1;i<rows.length;i++)assert.equal(rows[i][0],rows[i-1][1]+1);
 }
 assert.ok(data.openItems.some(x=>x.includes('interceptor')));
});
