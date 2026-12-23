import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareChurioPreset} from '../scripts/update-churio-preset.mjs';
import {CHURIO_BATTLE_DAMAGE,applyChurioBattleDamage} from '../shared/churio-battle-damage.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';

function fixture(){
 return {format:'b5w-stage1-v1',game:{status:'finished'},ships:CHURIO_BATTLE_DAMAGE.map((entry,i)=>{
  const h=hullProfile(entry.hullId),condition=applyChurioBattleDamage(newCondition(h.id),h,i);
  return {id:String(i),owner_id:'host',private_state_json:JSON.stringify({trial:{libraryId:h.id,shipDataRevision:h.dataRevision,condition}})};
 })};
}
test('finished export refreshes distinct Churio slots with validated damage',()=>{
 assert.deepEqual(prepareChurioPreset(fixture(),['0','1','2','3','4']),CHURIO_BATTLE_DAMAGE);
});
test('rejects unfinished, duplicate and mismatched exports',()=>{
 const f=fixture();f.game.status='active';assert.throws(()=>prepareChurioPreset(f,['0','1','2','3','4']),/finished/);
 assert.throws(()=>prepareChurioPreset(fixture(),['0','1','1','3','4']),/distinct/);
 assert.throws(()=>prepareChurioPreset(fixture(),['1','0','2','3','4']),/Wrong hull/);
});

import {CHURIO_ROSTER} from '../shared/fleet-presets.mjs';
import {captureChurioCraft,restoreChurioCraft,restoreChurioAmmunition} from '../shared/churio-battle-damage.mjs';
function sevenFixture(){
 const f=fixture();
 f.ships=CHURIO_ROSTER.map((v,i)=>{
  const h=hullProfile(v.catalogId),condition=i<5?applyChurioBattleDamage(newCondition(h.id),h,i):newCondition(h.id);
  return {id:String(i),owner_id:'host',private_state_json:JSON.stringify({trial:{libraryId:h.id,vesselName:v.vesselName,shipDataRevision:h.dataRevision,condition,marineReserve:0}})};
 });
 f.craftInventory={fighterFlights:[],shuttles:[]};
 return f;
}
const sevenIds=CHURIO_ROSTER.map((_,i)=>String(i));
test('seven named vessels retain complete condition and empty inventories',()=>{
 const f=sevenFixture(),entries=prepareChurioPreset(f,sevenIds);
 assert.deepEqual(entries.map(e=>e.vesselName),CHURIO_ROSTER.map(v=>v.vesselName));
 for(let i=0;i<7;i++){
  assert.deepEqual(entries[i].condition,JSON.parse(f.ships[i].private_state_json).trial.condition);
  assert.equal(entries[i].reserves.marineReserve,0);
  assert.deepEqual(entries[i].craft,{fighterFlights:[],shuttles:[]});
 }
 assert.throws(()=>prepareChurioPreset(f,['0','2','1','3','4','5','6']),/Wrong vessel name/);
});
test('craft restoration removes destroyed craft and retains damage',()=>{
 const saved=captureChurioCraft({fighterFlights:[{id:'f',carrierId:'old',status:'aboard',damage:2}],shuttles:[{id:'s',carrierId:'old',status:'destroyed'},{id:'p',carrierId:'old',status:'aboard',damage:3}]},'old');
 const battle={fighterFlights:[{carrierId:'new'}],shuttles:[{carrierId:'new'},{carrierId:'new'}]};
 restoreChurioCraft(battle,{id:'new',owner_id:'host',q:1,r:2,facing:0},saved);
 assert.equal(battle.fighterFlights.length,1);
 assert.equal(battle.fighterFlights[0].damage,2);
 assert.equal(battle.shuttles.length,1);
 assert.equal(battle.shuttles[0].damage,3);
 assert.equal(battle.shuttles[0].carrierId,'new');
});
test('unrecovered craft block refresh',()=>{
 const f=sevenFixture();f.craftInventory.shuttles.push({carrierId:'0',status:'deployed'});
 assert.throws(()=>prepareChurioPreset(f,sevenIds),/Unrecovered craft/);
});
test('ammunition restoration preserves zero and rejects excess stock',()=>{
 const t={ballisticLaunchers:{rack:{stored:8,turn:1}},weaponReadiness:{gun:{1:{ammo:{standard:5}}}}};
 restoreChurioAmmunition(t,{launchers:{rack:{stored:0}},weaponAmmo:{'gun:1':{standard:0}}});
 assert.equal(t.ballisticLaunchers.rack.stored,0);
 assert.equal(t.ballisticLaunchers.rack.turn,1);
 assert.equal(t.weaponReadiness.gun[1].ammo.standard,0);
 assert.throws(()=>restoreChurioAmmunition(t,{launchers:{rack:{stored:9}}}),/Invalid recorded launcher stock/);
});

test('seven-vessel import preserves armour loss and critical effects',()=>{
 const f=sevenFixture(),ship=f.ships[0],state=JSON.parse(ship.private_state_json),h=hullProfile(state.trial.libraryId);
 const system=h.scs.systems.find(s=>Number.isInteger(s.armour)&&s.armour>0);
 assert.ok(system);
 state.trial.condition.damage.armourLoss={[system.id]:1};
 state.trial.condition.effects.engineLoss=1;
 ship.private_state_json=JSON.stringify(state);
 const [entry]=prepareChurioPreset(f,sevenIds);
 assert.equal(entry.armourLoss[system.id],1);
 assert.equal(entry.condition.damage.armourLoss[system.id],1);
 assert.equal(entry.effects.engineLoss,1);
});
test('seven-vessel import rejects missing craft inventory and mixed owners',()=>{
 const f=sevenFixture();delete f.craftInventory;
 assert.throws(()=>prepareChurioPreset(f,sevenIds),/Complete battle craft inventories/);
 const g=sevenFixture();g.ships[6].owner_id='other';
 assert.throws(()=>prepareChurioPreset(g,sevenIds),/same fleet/);
});
