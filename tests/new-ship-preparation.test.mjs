import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {SHIP_RACES,shipsForRace,shipRaceId} from '../shared/ship-races.mjs';
import {damageSystemCandidates,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {vorchanPowerBudget} from '../shared/vorchan-power-economy.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
const id='centauri-covran-v2-2e-sf';
test('race filtering groups every model explicitly and leaves existing fleet entries untouched',()=>{
 assert.deepEqual(SHIP_RACES.map(r=>r.label),['Centauri','Minbari','Narn','Earth Alliance','Vorlon','Confederation','Tirrith Free State','Belt Alliance','Civilian','Shadows','Raiders','Gaim Intelligence','Drazi Freehold']);
 assert.ok(SHOWCASE_MODELS.every(m=>shipRaceId(m)), 'Every model needs a declared race');
 const minbari=shipsForRace(SHOWCASE_MODELS,'minbari');
 assert.deepEqual(minbari.map(m=>m.id).sort(),SHOWCASE_MODELS.filter(m=>m.faction==='Minbari').map(m=>m.id).sort());
 assert.equal(new Set(minbari.map(m=>m.id)).size,minbari.length);
 for(const id of ['minbari-flyer','minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf','minbari-white-star-command-v2-2e-sf','minbari-white-star-scout-v15-r1','minbari-white-star-v3-2e-sf','nial'])assert.ok(minbari.some(m=>m.id===id),id);
 for(const id of ['minbari-leshath-v2-2e-sf','minbari-letann-v2-2e-sf2','minbari-morshin-v2-2e-sf','minbari-shantavi-v2-2e-sf','minbari-tigara-v2-2e-sf'])assert.ok(minbari.some(m=>m.id===id),id);
 assert.ok(!minbari.some(m=>['minbari-morshin-side-fins','minbari-morshin-tall-fins'].includes(m.id)),'Alternate Morshin models remain hidden');
 assert.ok(!minbari.some(m=>['minbari-sharlin','minbari-tinashi','minbari-nial','minbari-leshath','minbari-letann','minbari-morshin','minbari-shantavi','minbari-tigara'].includes(m.id)),'Registered hulls replace matching model-only previews');
 assert.ok(shipsForRace(SHOWCASE_MODELS,'centauri').some(m=>m.id===id));
 const records=listBuiltinShips(),before=records.map(s=>s.id);
 assert.ok(shipsForRace(records,'centauri').every(s=>s.faction==='Centauri Republic'));
 assert.deepEqual(records.map(s=>s.id),before);
 assert.deepEqual(shipsForRace(SHOWCASE_MODELS,'unknown'),[]);
});
test('Covran source inventory and each directional hit resolve to live physical systems',()=>{
 const s=getBuiltinShip(id);assert.ok(s.elint);assert.equal(s.combatPoints,730);
 assert.equal(s.scs.systems.length,24);assert.equal(s.damageDiagram.totalBoxes,399);
 assert.equal(s.weaponMounts.length,8);assert.equal(s.sensorStrength,14);
 assert.deepEqual(damageSystemCandidates('retro_thrust','forward',id),['retro_thrust']);
 assert.deepEqual(damageSystemCandidates('guardian_array','forward',id),['weapon_5','weapon_6']);
 assert.deepEqual(damageSystemCandidates('guardian_array','aft',id),['weapon_7','weapon_8']);
 assert.deepEqual(damageSystemCandidates('jump_drive','aft',id),['jump_aft_centre']);
 for(const side of ['port','starboard']){
  const hit=vorchanHitToken({incoming:side,locationRoll:6,libraryId:id});
  assert.equal(hit.requiresChoice,false);assert.deepEqual(hit.candidates,[side+'_structure']);
 }
 assert.equal(validateShipRecord(s).valid,true);
});
test('Covran engine grants eight thrust and purchases at its printed three-to-one efficiency',()=>{
 const trial={libraryId:id,condition:newCondition(id),destroyedSystems:[]};
 assert.equal(effectiveCondition(trial,1).freeThrust,8);
 const projected=projectTrial(trial,1);assert.equal(projected.verifiedEngineThrustLoss,0);
 const budget=vorchanPowerBudget({trial:projected,turn:1,deactivated:['sensors'],purchasedThrust:2});
 assert.equal(budget.freedPower,7);assert.equal(budget.thrustPower,6);
 assert.equal(budget.freeThrust,8);assert.equal(budget.availableThrust,10);assert.equal(budget.unusedPower,1);
 assert.throws(()=>vorchanPowerBudget({trial:projected,turn:1,deactivated:['sensors'],purchasedThrust:3}),/Insufficient/);
 trial.condition.effects.engineLoss=2;assert.equal(effectiveCondition(trial,1).freeThrust,6);
});
test('White Star source preserves five guns, two shields and separate flyers and registers reviewed combat systems',()=>{
 const ship=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
 const weapons=JSON.parse(readFileSync(new URL('../ship-imports/white-star/weapons.source.json',import.meta.url)));
 const full={...ship,weapons};
 assert.equal(validateShipRecord(full).valid,true);
 assert.equal(ship.scs.systems.length,23);assert.equal(ship.damageDiagram.totalBoxes,275);
 assert.equal(ship.weaponMounts.length,5);assert.equal(ship.hangar.flyers,2);assert.equal(ship.hangar.shuttles,0);
 assert.equal(ship.sensorStrength,10);assert.equal(ship.powerShortage,7);assert.equal(ship.adaptiveArmour.maximumPerWeaponType,1);
 assert.equal(ship.scs.systems.find(s=>s.id==='laser_1').boxes,11);
 assert.deepEqual(ship.scs.systems.filter(s=>s.kind==='shield').map(s=>s.mountNumber),[6,7]);
 assert.equal(ship.selectable,false);assert.equal(ship.automaticCombatReady,false);assert.equal(getBuiltinShip(ship.id).selectable,true);
 const prepared=prepareShip(ship,[]);assert.equal(prepared.selectable,false);assert.equal(prepared.automaticCombatReady,false);assert.equal(prepared.verification.readyForCombat,false);assert.ok(prepared.weapons.every(w=>w.verification.registeredForShipFire));
});
test('both new game models are textured GLBs with embedded textures and no external dependencies',()=>{
 for(const name of ['centauri-covran-painted','minbari-white-star-textured']){
  const b=gunzipSync(readFileSync(new URL('../public/models/ships/'+name+'.glb.gz',import.meta.url)));
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)).trim());
  assert.ok(json.images.length>0);assert.ok(json.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));
  assert.ok(json.meshes.every(m=>m.primitives.every(p=>p.attributes.TEXCOORD_0!==undefined)));
 }
});

test('Covran power commands and four Guardian mounts keep independent modes across turns',async()=>{
 const {createBattle,executeBattle,requiredActors}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState,VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const {weaponReadiness}=await import('../shared/weapon-readiness.mjs');
 const {validateFireDeclaration}=await import('../shared/fire-orders.mjs');
 const row=(shipId,ownerId,libraryId,q,r,facing)=>({id:shipId,owner_id:ownerId,label:shipId,q,r,facing,private_state:{trial:{...newVorchanTrialState(shipId,ownerId,q,r,facing),libraryId,shipDataRevision:getBuiltinShip(libraryId).dataRevision}}});
 let battle=createBattle([row('c','p1',id,3,10,0),row('v','p2',VORCHAN_LIBRARY_RECORD.id,7,7,3)],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 assert.throws(()=>executeBattle(battle,'p1',{type:'power',guardianModes:{unknown:'offensive'}}),/Guardian Array mounts/);
 assert.throws(()=>executeBattle(battle,'p1',{type:'power',deactivated:['sensors'],purchasedThrust:3}),/exceed/);
 for(let turn=1;turn<=2;turn++){
  battle=executeBattle(battle,'p1',{type:'power',guardianModes:{weapon_5:'offensive',weapon_6:turn===1?'defensive':'offensive',weapon_7:'offensive',weapon_8:'defensive'},...(turn===1?{deactivated:['sensors'],purchasedThrust:2}:{})});
  const trial=battle.ships[0].private_state.trial;
  assert.equal(trial.guardianModes.weapon_5.mode,'offensive');assert.equal(trial.guardianModes.weapon_8.mode,'defensive');
  if(turn===1){
   assert.equal(trial.powerAllocation.thrustPower,6);assert.equal(trial.powerAllocation.unusedPower,1);
   const craft={id:'enemy-flight',owner_id:'p2',kind:'fighter-flight',q:4,r:9,facing:3};
   const declare=shot=>validateFireDeclaration({playerId:'p1',ships:[...battle.ships,craft],turn,fire:{shots:[{shipId:'c',mountId:'weapon_5',gun:1,...shot}]}});
   assert.throws(()=>declare({role:'defensive'}),/cannot intercept/);
   assert.equal(declare({mountId:'weapon_6',role:'defensive'}).shots.length,1);
   assert.equal(declare({role:'offensive',targetId:craft.id,order:1}).shots.length,1);
   assert.throws(()=>declare({mountId:'weapon_6',role:'offensive',targetId:craft.id,order:1}),/offensive mode/);
  }
  if(turn===2){assert.equal(trial.guardianModes.weapon_6.mode,'switching');assert.deepEqual(trial.powerAllocation.deactivated,['weapon_6']);assert.equal(weaponReadiness({trial,mountId:'weapon_6',turn}).ready,false);assert.equal(weaponReadiness({trial,mountId:'weapon_5',turn}).ready,true);}
  battle=executeBattle(battle,'p2',{type:'power'});
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'initiative'},()=>p==='p1'?1:9);
  while(battle.phase==='ew_commit')battle=executeBattle(battle,requiredActors(battle)[0],{type:'ew'});
  while(battle.phase==='jump_formation')battle=executeBattle(battle,requiredActors(battle)[0],{type:'jump',open:false});
  while(battle.phase==='movement')battle=executeBattle(battle,requiredActors(battle)[0],{type:'movement-done'});
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'fire',fire:{shots:[]}});
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'hangar'});
  assert.equal(battle.turn,turn+1);
 }
 battle=executeBattle(battle,'p1',{type:'power'});
 const trial=battle.ships[0].private_state.trial;
 assert.equal(trial.guardianModes.weapon_6.mode,'offensive');assert.equal(weaponReadiness({trial,mountId:'weapon_6',turn:3}).ready,true);
});

test('Covran and White Star can be selected for a new fleet',async()=>{
 const {validateFleet,defaultFleetPosition,fleetTotals}=await import('../shared/fleet-setup.mjs');
 const members=[{user_id:'p1'},{user_id:'p2'}];
 const entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:id,fighterFlights:{},...defaultFleetPosition(i,0,'standard','free')}));
 assert.equal(validateFleet(entries,members,'standard','free').length,2);
 assert.deepEqual(fleetTotals(entries,members).map(f=>f.points),[730,730]);
 assert.equal(getBuiltinShip(id).selectable,true);assert.equal(getBuiltinShip(id).automaticCombatReady,true);
 entries[0].catalogId='minbari-white-star-v3-2e-sf';entries[0].combatFlyers=2;assert.equal(validateFleet(entries,members,'standard','free').length,2);assert.deepEqual(fleetTotals(entries,members).map(f=>f.points),[890,730]);
});
