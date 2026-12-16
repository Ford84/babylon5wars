import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateFleet,fleetTotals} from '../shared/fleet-setup.mjs';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

const draft=JSON.parse(readFileSync(new URL('../ship-imports/centurion/ship.json',import.meta.url)));

test('Centurion import source stays disabled while its reviewed runtime entry is enabled for manual testing',()=>{
 const ship=prepareShip(draft,[]);
 assert.equal(ship.verification.valid,true);
 assert.deepEqual(ship.verification.warnings,[]);
 assert.equal(ship.selectable,false);
 assert.equal(ship.automaticCombatReady,false);
 const runtime=HULL_PROFILES.find(h=>h.id===ship.id);
 assert.ok(runtime);
 assert.equal(runtime.selectable,true);
 assert.equal(runtime.automaticCombatReady,true);
 assert.equal(runtime.verification.manualTestingPending,true);
 assert.equal(ship.verification.damageBoxCount,485);
 assert.equal(ship.verification.systemCount,26);
});

test('Centurion preserves source-specific movement and hangar values',()=>{
 const ship=prepareShip(draft,[]);
 assert.equal(ship.combatPoints,725);
 assert.equal(ship.sensorStrength,12);
 assert.deepEqual(ship.engineEfficiency,{power:3,thrust:1});
 assert.equal(ship.initiativeBonus,2);
 assert.deepEqual(ship.turnCost,[1,2,2,3,4,4,5,6,6,7,8,8]);
 assert.deepEqual(ship.turnDelay,[1,1,2,2,3,3,4,4,5,5,6,6]);
 assert.equal(ship.hangar.fighters,0);
 assert.equal(ship.hangar.shuttles,2);
 assert.equal(ship.hangar.shuttleThrust,4);
 assert.equal(ship.hangarRate,1);
});

test('Centurion mounts reuse approved cards and retain the seven-box matter tracks',()=>{
 const ship=prepareShip(draft,[]);
 assert.deepEqual(ship.weapons.map(w=>[w.id,w.mounts]),[['battle-laser',3],['matter-cannon',2],['twin-array',4]]);
 assert.deepEqual(ship.weaponMounts.map(m=>m.mountNumber),[1,2,3,4,5,6,7,8,9]);
 for(const m of ship.weaponMounts.filter(m=>m.weaponId==='matter-cannon')){
  assert.equal(m.damageBoxes,7);
  assert.equal(m.armour,4);
 }
 assert.deepEqual(ship.weaponMounts.map(m=>m.arc.coverageDegrees),[120,120,120,120,120,240,240,240,240]);
});

test('Centurion can be purchased, initialised and played through a complete fleet turn',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}];
 const entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:draft.id,q:i?6:3,r:i?7:10,facing:i?3:0,speed:0}));
 const validated=validateFleet(entries,members,'standard');
 assert.deepEqual(fleetTotals(validated,members).map(x=>x.points),[725,725]);
 const rows=validated.map((e,i)=>({id:'centurion-'+i,owner_id:e.ownerId,label:'Centurion '+i,q:e.q,r:e.r,facing:e.facing,speed:0,private_state:{trial:{...newVorchanTrialState('centurion-'+i,e.ownerId,e.q,e.r,e.facing),libraryId:draft.id,shipDataRevision:draft.dataRevision}}}));
 let battle=createBattle(rows,members,'standard',{operations:true});
 for(const ship of battle.ships){
  assert.equal(ship.public_state.libraryId,draft.id);
  assert.equal(Object.keys(ship.private_state.trial.condition.damage.tracks).length,26);
 }
 for(const type of ['power','initiative','ew','jump'])for(const member of members){
  battle=executeBattle(battle,member.user_id,{type,...(type==='jump'?{open:false}:{})},()=>member.user_id==='p1'?1:20);
 }
 while(battle.phase==='movement')battle=executeBattle(battle,requiredActors(battle)[0],{type:'movement-done'});
 for(const member of members)battle=executeBattle(battle,member.user_id,{type:'fire',fire:{shots:[]}});
 assert.equal(battle.phase,'hangar');
 for(const member of members)battle=executeBattle(battle,member.user_id,{type:'hangar'});
 assert.equal(battle.turn,2);
 assert.equal(battle.status,'active');
});
