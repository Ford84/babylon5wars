import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {warpConfig,initialBattleWarp} from '../shared/battle-warp.mjs';
import {impulseConfig} from '../shared/impulse-drive.mjs';
const data=JSON.parse(readFileSync(new URL('../research/confederation/constellation-test-profile.json',import.meta.url)));
test('test candidate retains original SCS fallback and both independent drives',()=>{
 assert.equal(data.combat_enabled,false);
 assert.equal(data.drives.warp.delay,5);assert.equal(data.drives.jump.delay,24);
 assert.deepEqual(data.systems.reactor,{outputDesignNote:98,boxes:15,armour:4,boxAndArmourSource:'original SCS'});
 const photon=data.weapons.find(w=>w.profile==='W-048');assert.equal(photon.boxesEach,8);assert.deepEqual(photon.fireControl,[4,2,-3]);
 const engines=Array.from({length:data.drives.warp.nacelles},(_,i)=>({id:'warp-'+i,kind:'warp-engine',boxes:data.drives.warp.boxesEach,verified:true}));
 const thrusters=Array.from({length:data.systems.aftThrusters.count},(_,i)=>({id:'thrust-'+i,kind:'thruster',boxes:data.systems.aftThrusters.boxesEach,verified:true}));
 const hull={graviticDrive:true,scs:{systems:[...engines,...thrusters]},warpDrive:{verified:true,delay:data.drives.warp.delay,engineIds:engines.map(x=>x.id)},impulseDrive:{verified:true,thrusterIds:thrusters.map(x=>x.id)}};
 assert.equal(warpConfig(hull).engines.length,4);assert.equal(initialBattleWarp(hull).delay,5);assert.equal(impulseConfig(hull).thrusterIds.length,2);
});
test('original hit charts cover every die result and remain a source reference',()=>{
 for(const rows of Object.values(data.originalHitCharts)){
  assert.equal(rows[0][0],1);assert.equal(rows.at(-1)[1],20);
  for(let i=1;i<rows.length;i++)assert.equal(rows[i][0],rows[i-1][1]+1);
 }
 assert.ok(data.openItems.some(x=>x.includes('interceptor')));
});
