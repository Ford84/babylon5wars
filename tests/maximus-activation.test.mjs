import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {hullModel,SHOWCASE_MODELS,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {validateFleet,defaultFleetPosition,fleetTotals} from '../shared/fleet-setup.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {effectiveCondition,systemPowerForHull} from '../shared/ship-condition.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
const id='centauri-maximus-v2-2e-sf',hull=getBuiltinShip(id),opts={skip:!hull&&!process.env.REQUIRE_MAXIMUS};
test('registered Maximus is selectable at 475 points with the correct model and SCS',opts,()=>{
 assert.ok(hull,'Maximus must be registered');
 assert.equal(hull.selectable,true);assert.equal(hull.automaticCombatReady,true);
 const members=[{user_id:'p1'},{user_id:'p2'}];
 const entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:id,fighterFlights:{},...defaultFleetPosition(i,0,'standard','free')}));
 assert.equal(validateFleet(entries,members,'standard','free').length,2);
 assert.deepEqual(fleetTotals(entries,members).map(f=>f.points),[475,475]);
 assert.equal(SHOWCASE_MODELS.filter(m=>m.id===id).length,1);
 // Owner-approved universal display sizing: SCS ramming factor 50 => 20% of Sharlin.
 assert.equal(hull.rammingFactor,50);
 const model=hullModel(id);assert.ok(hull.rammingFactor>0&&hull.rammingFactor<=100);assert.equal(model.visualSizeSource,'ramming-factor');assert.equal(model.visualSizePercent,20);assert.equal(model.mapSize,3.5);assert.equal(model.previewSize,7);assert.equal(model.faction,'Centauri Republic');
 for(let i=0;i<6;i++)assert.equal(tacticalModelYaw(i,model),facingYawRadians(i));
 const b=gunzipSync(readFileSync(new URL('../public'+model.url,import.meta.url)));
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
 const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert.ok(gltf.images.length&&gltf.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));
 const live=readFileSync(new URL('../public/images/maximus-live.svg',import.meta.url),'utf8');
 assert.match(live,/viewBox="0 0 612 792"/);assert.match(live,/<text\b/);
 assert.match(live,/Centauri Maximus Defense Frigate/);
});
test('Maximus physical hit charts and live damage markers use independent tracks',opts,()=>{
 assert.ok(hull);
 assert.deepEqual(damageSystemCandidates('twin_array','forward',id),['twin_1','twin_2']);
 assert.deepEqual(damageSystemCandidates('twin_array','aft',id),['twin_3','twin_4']);
 assert.deepEqual(damageSystemCandidates('guardian_array','primary',id),['guardian_5','guardian_6','guardian_7']);
 assert.deepEqual(damageSystemCandidates('side_thrust','primary',id),['port_thrust','starboard_thrust']);
 let state=initialVorchanDamage(id);
 const hit=applyVorchanStandardVolley({state,damage:8,incoming:'forward',locationRoll:12});
 assert.equal(hit.state.tracks.primary_structure.marked,3);
 state.tracks.guardian_5.marked=1;state.tracks.guardian_7.marked=2;
 assert.deepEqual(scsDamageMarkers(state,id).map(b=>b.systemId),['guardian_5','guardian_7','guardian_7']);
 for(const s of hull.scs.systems)state.tracks[s.id].marked=s.boxes;
 assert.equal(scsDamageMarkers(state,id).length,189);
});
test('Maximus enters battle with ten thrust and three independently controlled Guardian arrays',opts,()=>{
 assert.ok(hull);
 const row=(shipId,ownerId,libraryId,q,r,facing)=>({id:shipId,owner_id:ownerId,label:shipId,q,r,facing,private_state:{trial:{...newVorchanTrialState(shipId,ownerId,q,r,facing),libraryId,shipDataRevision:getBuiltinShip(libraryId).dataRevision}}});
 let battle=createBattle([row('m','p1',id,3,10,0),row('v','p2',VORCHAN_LIBRARY_RECORD.id,7,7,3)],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 const t=battle.ships[0].private_state.trial;
 assert.equal(effectiveCondition(t,1).freeThrust,10);assert.equal(systemPowerForHull(id).guardian_7,2);
 for(let turn=1;turn<=2;turn++){
  battle=executeBattle(battle,'p1',{type:'power',guardianModes:{guardian_5:'offensive',guardian_6:turn===1?'defensive':'offensive',guardian_7:'defensive'}});
  const trial=battle.ships[0].private_state.trial;
  assert.equal(trial.guardianModes.guardian_5.mode,'offensive');assert.equal(trial.guardianModes.guardian_7.mode,'defensive');
  if(turn===1){
   const craft={id:'enemy-flight',owner_id:'p2',kind:'fighter-flight',q:4,r:9,facing:3};
   const declare=shot=>validateFireDeclaration({playerId:'p1',ships:[...battle.ships,craft],turn,fire:{shots:[{shipId:'m',mountId:'guardian_5',gun:1,...shot}]}});
   assert.throws(()=>declare({role:'defensive'}),/cannot intercept/);
   assert.equal(declare({mountId:'guardian_6',role:'defensive'}).shots.length,1);
   assert.equal(declare({role:'offensive',targetId:craft.id,order:1}).shots.length,1);
  }else{
   assert.equal(trial.guardianModes.guardian_6.mode,'switching');
   assert.ok(trial.powerAllocation.deactivated.includes('guardian_6'));
   assert.equal(weaponReadiness({trial,mountId:'guardian_6',turn}).ready,false);
   assert.equal(weaponReadiness({trial,mountId:'guardian_5',turn}).ready,true);
  }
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
 assert.equal(battle.ships[0].private_state.trial.guardianModes.guardian_6.mode,'offensive');
});
