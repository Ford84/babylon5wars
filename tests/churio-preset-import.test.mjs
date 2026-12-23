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

import {createBattle} from '../shared/automated-battle.mjs';
import {applyFleetPreset} from '../shared/fleet-presets.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
test('completed export round trips through the next battle without changing January preset',()=>{
 const players=[{user_id:'a',role:'host'},{user_id:'b',role:'player'}];
 const enemy={ownerId:'b',catalogId:'centauri-vorchan-v3-2e-sf',q:17,r:10,facing:0,speed:1,fighterFlights:{}};
 const january=()=>applyFleetPreset([enemy],players,'a','standard','free','house-churio-undamaged');
 const before=january(),original=structuredClone(CHURIO_BATTLE_DAMAGE);
 const f=sevenFixture(),entries=prepareChurioPreset(f,sevenIds);
 try{
  CHURIO_BATTLE_DAMAGE.splice(0,CHURIO_BATTLE_DAMAGE.length,...entries);
  const positions=[[14,13],[12,17],[12,19],[12,21],[12,23],[10,19],[10,21]];
  const fleet=applyFleetPreset([enemy],players,'a','standard','free','house-churio').map((e,i)=>i?{...e,q:positions[i-1][0],r:positions[i-1][1],facing:0,speed:0}:e);
  const rows=validateFleet(fleet,players,'standard').map((e,i)=>{
   const h=hullProfile(e.catalogId);
   return {id:'next-'+i,label:e.vesselName??h.name,owner_id:e.ownerId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:e.fighterFlights,...(e.vesselName?{vesselName:e.vesselName,churioDamageSlot:e.churioDamageSlot}:{})}}};
  });
  const battle=createBattle(rows,players,'standard',{operations:true});
  for(let i=0;i<7;i++){
   const ship=battle.ships.find(s=>s.id==='next-'+(i+1)),t=ship.private_state.trial;
   assert.equal(ship.label,CHURIO_ROSTER[i].vesselName);
   assert.equal(ship.public_state.vesselName,ship.label);
   for(const [id,track] of Object.entries(entries[i].condition.damage.tracks))assert.equal(t.condition.damage.tracks[id].marked,track.marked,ship.label+': '+id);
   assert.deepEqual(t.condition.effects,entries[i].effects);
   assert.equal(t.marineReserve,0);
   assert.equal(battle.fighterFlights.filter(c=>c.carrierId===ship.id).length,0);
   assert.equal(battle.shuttles.filter(c=>c.carrierId===ship.id).length,0);
  }
  assert.deepEqual(january(),before);
 }finally{CHURIO_BATTLE_DAMAGE.splice(0,CHURIO_BATTLE_DAMAGE.length,...original);}
});
