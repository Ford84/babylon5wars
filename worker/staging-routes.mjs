import {validateHyperspaceFleetAdmission} from '../shared/hyperspace-fleet-admission.mjs';
import {blackHoleField,storedMapArtwork} from '../shared/black-hole-battlefield.mjs';
import {autonomousContext,validateAutonomousScenario,autonomousScenarioOwners} from '../shared/shadow-autonomous-scenario.mjs';
import {outpostScenarioContext} from '../shared/shadow-outpost.mjs';
import {availableInBattleYear} from '../shared/battle-year.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {json,fail,readBody} from './http.mjs';
import {uuid} from './auth.mjs';
import {configuredCarrierHull} from '../shared/hangar-bays.mjs';
import {validateFleet,fleetTotals,fighterPurchase,fleetEntryPoints,validateFleetPurchaseGroups,playerShipNumber} from '../shared/fleet-setup.mjs';
import {isMapEnvironment,DEFAULT_MAP_ENVIRONMENT} from '../shared/map-environment.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {shipDisplayName} from '../shared/ship-races.mjs';
import {VORCHAN_LIBRARY_RECORD,newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {MAP_PRESETS,boardContains,boardHexAt} from '../shared/battle-setup.mjs';
export async function stagingRoute({req,db,gameId,game,members,user,route}){
 if(route==='fleet-setup'&&req.method==='POST'){
  if(game.host_id!==user.id)return fail('Only the battle host can build the fleets',403);
  if(game.status!=='setup')return fail('Fleet setup is locked after battle start',409);
  const b=await readBody(req);if(b.expectedRevision!==game.revision)return fail('Battle changed; reload',409);
  const environment=Object.hasOwn(b,'mapEnvironment')?b.mapEnvironment:(game.map_environment||DEFAULT_MAP_ENVIRONMENT);
  if(!isMapEnvironment(environment))return fail('Invalid map environment');
  let fleet;try{validateScenarioHazards(game.terrain_hazards??[],{mapPreset:game.map_preset,environment,terrainType:game.terrain_type??'clear-space',mode:game.mode,privateFleets:game.private_fleets===1,owners:members.map(m=>m.user_id)});const autonomous=validateAutonomousScenario(b.shadowAutonomousScenario,members,game.map_preset);if(autonomous.length&&!autonomousContext({privateFleets:game.private_fleets===1,environment,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],deploymentMode:b.deploymentMode}))throw new RangeError('Autonomous fighters require public clear normal-space free deployment');fleet=validateFleet(b.entries,members,game.map_preset,b.deploymentMode,{autonomousOwners:autonomousScenarioOwners(autonomous),battleYear:game.battle_year??null,allowOutpostScenario:b.shadowOutpostScenario===true&&outpostScenarioContext({privateFleets:game.private_fleets===1,environment,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],deploymentMode:b.deploymentMode})});validateHyperspaceFleetAdmission(fleet,game.terrain_hazards,getBuiltinShip);const hole=blackHoleField(game.terrain_hazards);if(hole?.source&&fleet.some(x=>x.q===hole.source.q&&x.r===hole.source.r))throw RangeError('Cannot deploy a ship in the black hole event horizon');if(game.mode!=='solo-test')validateFleetPurchaseGroups(fleet,members);}catch(e){return fail(e.message);}
  const nextRevision=game.revision+1,ids=fleet.map(()=>uuid());
  let result;try{result=await db.batch([
   db.prepare('INSERT INTO fleet_setup_guards(game_id,expected_revision) VALUES(?,?)').bind(gameId,game.revision),
   db.prepare("UPDATE games SET revision=revision+1,deployment_mode=?,map_environment=?,map_artwork=? WHERE id=? AND revision=? AND status='setup'").bind(b.deploymentMode,environment==='hyperspace'?'hyperspace':'normal-space',storedMapArtwork(environment),gameId,game.revision),
   db.prepare('DELETE FROM ships WHERE game_id=? AND EXISTS(SELECT 1 FROM games WHERE id=? AND revision=?)').bind(gameId,gameId,nextRevision),
   ...fleet.map((x,i)=>{const trial={...newVorchanTrialState(ids[i],x.ownerId,x.q,x.r,x.facing),libraryId:x.catalogId,...(x.vesselName?{vesselName:x.vesselName}:{}),...(x.churioBonuses!==undefined?{churioBonuses:x.churioBonuses}:{}),...(x.churioDamageSlot!==undefined?{churioDamageSlot:x.churioDamageSlot}:{}),shipDataRevision:getBuiltinShip(x.catalogId).dataRevision,fighterFlights:x.fighterFlights,...(x.missileLoadout?{missileLoadout:x.missileLoadout}:{}),...(x.fighterAmmo?{fighterAmmo:x.fighterAmmo}:{}),...(x.fleetService?{fleetService:x.fleetService}:{}),...(x.firstOneEra?{firstOneEra:x.firstOneEra}:{}),...(x.asturiasScenarioYear!==undefined?{asturiasScenarioYear:x.asturiasScenarioYear}:{}),...(x.historicalFighterYear!==undefined?{historicalFighterYear:x.historicalFighterYear}:{}),...(x.baseRotation?{baseRotation:x.baseRotation}:{}),...(x.satelliteControl?{satelliteControl:x.satelliteControl}:{}),...(x.combatFlyers!==undefined?{combatFlyers:x.combatFlyers}:{}),...(x.boarding?{boarding:x.boarding}:{}),...(x.hangarConversions?{hangarConversions:x.hangarConversions}:{}),fighterComplement:fighterPurchase(configuredCarrierHull(getBuiltinShip(x.catalogId),x.hangarConversions),x.fighterFlights,x.fighterAmmo??{},{historicalFighterYear:x.historicalFighterYear}).flights};return db.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,speed,public_state_json,private_state_json) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=?)').bind(ids[i],gameId,x.ownerId,x.vesselName||shipDisplayName(getBuiltinShip(x.catalogId).name)+' '+playerShipNumber(fleet,i),x.q,x.r,x.facing,x.speed,JSON.stringify({libraryId:x.catalogId,...(x.vesselName?{vesselName:x.vesselName}:{}),trial:true,...(x.churioBonuses!==undefined?{churioBonuses:x.churioBonuses}:{}),...(x.churioDamageSlot!==undefined?{churioDamageSlot:x.churioDamageSlot}:{}),combatPoints:fleetEntryPoints(x),fighterFlights:x.fighterFlights,...(x.hangarConversions?{hangarConversions:x.hangarConversions}:{}),...(x.fighterAmmo?{fighterAmmo:x.fighterAmmo}:{}),...(x.fleetService?{fleetService:x.fleetService}:{}),...(x.firstOneEra?{firstOneEra:x.firstOneEra}:{}),...(x.asturiasScenarioYear!==undefined?{asturiasScenarioYear:x.asturiasScenarioYear}:{}),...(x.historicalFighterYear!==undefined?{historicalFighterYear:x.historicalFighterYear}:{}),...(x.baseRotation?{baseRotation:x.baseRotation}:{}),...(x.satelliteControl?{satelliteControl:x.satelliteControl}:{}),...(x.combatFlyers!==undefined?{combatFlyers:x.combatFlyers}:{}),...(x.boarding?{boarding:x.boarding}:{})}),JSON.stringify({trial}),gameId,nextRevision);}),
   db.prepare('INSERT INTO events(id,game_id,turn,phase_id,actor_id,event_type,public_json) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=?)').bind(uuid(),gameId,1,'power',user.id,'fleets_saved',JSON.stringify({deploymentMode:b.deploymentMode,mapEnvironment:environment,fleets:fleetTotals(fleet,members).map(f=>({...f,ships:f.ships.map(({missileLoadout,...ship})=>ship)}))}),gameId,nextRevision),
   db.prepare('DELETE FROM fleet_setup_guards WHERE game_id=?').bind(gameId)
  ]);}catch(e){if(/revision conflict|unique/i.test(String(e)))return fail('Battle changed; reload',409);throw e;}
  if(result[0].meta.changes!==1)return fail('Battle changed; reload',409);
  return json({saved:true,mapEnvironment:environment,fleets:fleetTotals(fleet,members),shipIds:ids},201);
 }
 if(route==='trial-vorchan'&&req.method==='POST'){
  if(user.id!==game.host_id)return fail('Host only',403);
  if(game.turn!==1||game.phase_id!=='power'||game.status!=='setup')return fail('Trial setup is available only in the battle staging room',409);
  if(members.length!==2)return fail('Two distinct battle members are required before trial setup',409);
  const existing=await db.prepare('SELECT COUNT(*) AS n FROM ships WHERE game_id=?').bind(gameId).first();
  if(existing.n!==0)return fail('Trial requires an empty battlefield',409);
  const b=await readBody(req);
  if(b.shipCatalogId!==VORCHAN_LIBRARY_RECORD.id||!getBuiltinShip(b.shipCatalogId)?.selectable||!availableInBattleYear(getBuiltinShip(b.shipCatalogId),game.battle_year??null))return fail('Select a supported ship from the catalogue',400);
  if(b.expectedRevision!==game.revision)return fail('Game changed; reload',409);
  const map=MAP_PRESETS[game.map_preset]||MAP_PRESETS.standard;
  const positions=Array.isArray(b.positions)?b.positions:[{...boardHexAt(map,3,10),facing:0},{...boardHexAt(map,15,10),facing:3}];
  if(positions.length!==2||positions.some(p=>!p||!Number.isInteger(p.q)||!Number.isInteger(p.r)||!Number.isInteger(p.facing)||!boardContains(map,p)||p.facing<0||p.facing>5)||positions[0].q===positions[1].q&&positions[0].r===positions[1].r)return fail('Choose two distinct starting hexes on the selected map and a facing from 0 to 5',400);
  const ids=[uuid(),uuid()];
  const inserts=members.map((m,i)=>{
   const p=positions[i],trial=newVorchanTrialState(ids[i],m.user_id,p.q,p.r,p.facing);
   return db.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,public_state_json,private_state_json) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=? AND phase_id=?) AND NOT EXISTS(SELECT 1 FROM ships WHERE game_id=?)').bind(ids[i],gameId,m.user_id,'Vorchan Warship '+(i+1),p.q,p.r,p.facing,JSON.stringify({libraryId:trial.libraryId,trial:true}),JSON.stringify({trial}),gameId,game.revision,'power',gameId);
  });
  // The first insert changes the NOT EXISTS predicate for the second. Use a
  // dedicated trial marker and conditional game revision as the setup lock.
  const result=await db.batch([
   db.prepare('UPDATE games SET revision=revision+1 WHERE id=? AND revision=? AND phase_id=? AND NOT EXISTS(SELECT 1 FROM ships WHERE game_id=?)').bind(gameId,game.revision,'power',gameId),
   ...members.map((m,i)=>{const p=positions[i],trial=newVorchanTrialState(ids[i],m.user_id,p.q,p.r,p.facing);trial.weaponReadiness=initialWeaponHistory(1);return db.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,public_state_json,private_state_json) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=?)').bind(ids[i],gameId,m.user_id,'Vorchan Warship '+(i+1),p.q,p.r,p.facing,JSON.stringify({libraryId:trial.libraryId,trial:true}),JSON.stringify({trial}),gameId,game.revision+1);}),
   db.prepare('INSERT INTO events(id,game_id,turn,phase_id,actor_id,event_type,public_json) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=?)').bind(uuid(),gameId,game.turn,game.phase_id,user.id,'vorchan_trial_created',JSON.stringify({shipIds:ids,positions,libraryId:VORCHAN_LIBRARY_RECORD.id,scenario:'vorchan-clear-space-duel'}),gameId,game.revision+1)
  ]);
  if(result.some(x=>x.meta.changes!==1))return fail('Concurrent trial setup; reload',409);
  return json({created:true,shipIds:ids,libraryId:VORCHAN_LIBRARY_RECORD.id,automaticCombatReady:true},201);
 }
 return null;
}
