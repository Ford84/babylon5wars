import {snapshotStructureRepairTurn} from './battle-structure-repair.mjs';
import {initialisePlanetCrackerScenario} from './planet-cracker-battle.mjs';
import {fighterComplementBoxes} from './fighter-catalog.mjs';
import {isOpponentBehaviour} from './opponent-behaviour.mjs';
import {modernMountCard} from './vorlon-modern-weapons.mjs';
import {isCapacitorHull,initialiseVorlonTrial,vorlonScenarioCharge} from './vorlon-power.mjs';
import {isStarbase,validateBaseDeployment} from './starbase-rules.mjs';
import {isOrbitalSatellite,validateSatelliteDeployment,refreshSatelliteControl} from './orbital-satellite.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {purchaseShipMissiles} from './ship-missile-technology.mjs';
import {initialiseAblatedArmour} from './ablated-armour.mjs';
import {rollDie} from './dice.mjs';
import {initialiseRecoveryObjects} from './recovery-objects.mjs';
import {configureCarrierHangar} from './hangar-bays.mjs';
import {boardingPurchase} from './breaching-pod-rules.mjs';
import {initialiseBallisticLaunchers} from './ballistic-battle.mjs';
import {combatFlyerPurchase} from './flyer-shuttle.mjs';
import {isMapEnvironment,DEFAULT_MAP_ENVIRONMENT} from './map-environment.mjs';
import {initialiseAdvancedState} from './advanced-ship-state.mjs';
import {RULES_REVISION,SCENARIO_RULES} from './battle-phase-data.mjs';
import {hullProfile} from './vorchar.mjs';
import {fighterPurchase,validateFleetHangarAllocation,fleetDeploymentLimits,MAX_BATTLE_SHIPS,MAX_FLEET_SHIPS} from './fleet-setup.mjs';
import {newCondition,projectTrial} from './ship-condition.mjs';
import {beginSelfRepairTurn} from './self-repair.mjs';
import {initialWeaponHistory} from './weapon-resolution.mjs';
import {enableOperations} from './vorchan-operations.mjs';
import {prepareChameleonTrial,refreshBattleChameleons} from './battle-chameleon.mjs';
import {firstOneSupplementaryOptions} from './first-one-supplementary.mjs';
import {validateTerrainHazards} from './terrain-hazards.mjs';
import {resolveElectromagneticStorms} from './terrain-hazard-events.mjs';
const fail=m=>{throw new RangeError(m)};
export function initialiseBattle(rows,players,mapPreset='standard',{passivePlayerId=null,opponentBehaviour='passive',combatFlow='guided',operations=false,interactiveDice=false,mapEnvironment=DEFAULT_MAP_ENVIRONMENT,scenario=SCENARIO_RULES,initialDie=rollDie}={}){
 if(!isMapEnvironment(mapEnvironment))fail('Invalid map environment');
 const terrainType=scenario?.terrainType??(mapEnvironment==='hyperspace'?'hyperspace':'clear-space');
 if(!['clear-space','hyperspace','nebula'].includes(terrainType))fail('Invalid scenario terrain type');
 if(!isOpponentBehaviour(opponentBehaviour)||opponentBehaviour==='basic'&&!passivePlayerId)fail('Invalid opponent behaviour');
 if(passivePlayerId&&!players.some(p=>p.user_id===passivePlayerId&&p.role==='passive'))fail('Invalid passive opponent');
 if(rows.length<2||rows.length>MAX_BATTLE_SHIPS||players.length!==2||players.some(p=>!rows.some(x=>x.owner_id===p.user_id)||rows.filter(x=>x.owner_id===p.user_id).length>MAX_FLEET_SHIPS)||rows.some(x=>!players.some(p=>p.user_id===x.owner_id)))fail('Assign a supported fleet to each of two players');
 fleetDeploymentLimits(rows.map(row=>{const t=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;return {ownerId:row.owner_id,catalogId:t?.libraryId,fleetService:t?.fleetService,firstOneEra:t?.firstOneEra,fighterFlights:t?.fighterFlights,fighterComplement:t?.fighterComplement};}),players,hullProfile);
 const journal=[];
 const ships=rows.map(row=>{
  const t=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;
  const {hull,points:conversionPoints}=configureCarrierHangar(hullProfile(t?.libraryId),t?.hangarConversions??{});
  if(!hull||t.shipDataRevision!==hull.dataRevision)fail('Create new ships using the corrected Vorchan data');
  if(hull.scenarioOnly&&(!hull.automaticCombatReady||!scenario.planetCracker))fail('Planet-Killer requires an explicit scenario');
  if(t.condition||t.damage||t.movement)fail('Start an unplayed battle to use automated rules');
  if(isStarbase(hull)){validateBaseDeployment(hull,row.speed??0,t.baseRotation??'fixed');if(mapEnvironment!=='normal-space'||!operations)fail('Starbases require normal-space operations battles');}
  validateSatelliteDeployment(hull,row.speed??0,t.satelliteControl);
  if(isOrbitalSatellite(hull)&&mapEnvironment!=='normal-space')fail('Orbital satellites require normal space');
  if(isOrbitalSatellite(hull)&&!operations)fail('Orbital satellites require full operations battles');
  const flyers=combatFlyerPurchase(hull,t.combatFlyers??0),fighters=fighterPurchase(hull,t.fighterFlights??{},t.fighterAmmo??{}),boarding=boardingPurchase(hull,t.boarding??{},fighterComplementBoxes(t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights)),flyers.count);
  validateFleetHangarAllocation(hull,{...fighters,flights:t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights)},flyers,boarding);
  const n={...structuredClone(t),rulesRevision:RULES_REVISION,...(isOrbitalSatellite(hull)?{satelliteControl:t.satelliteControl??'open-space'}:{}),...(isStarbase(hull)?{baseRotation:t.baseRotation??'fixed',stable:true}:{}),...(fighters.ammunitionReserve?{ammunitionReserve:fighters.ammunitionReserve}:{}),...(fighters.ammunitionReserves?{ammunitionReserves:fighters.ammunitionReserves}:{}),...(fighters.yMissileReserve?{yMissileReserve:fighters.yMissileReserve}:{}),fighterComplement:t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights),...(boarding.count||boarding.extraMarines?{marineReserve:boarding.reserve}:{}),condition:beginSelfRepairTurn(hull,newCondition(hull.id),1),weaponReadiness:initialWeaponHistory(1,hull.id)};
  if(t.chameleon!==undefined)fail('Pre-existing Chameleon battle state is not a setup order');
  const css=prepareChameleonTrial(hull,t.chameleonDisguiseHullId,hullProfile,id=>newCondition(id).damage);
  if(css)n.chameleon={...css,...(Array.isArray(t.chameleonDefenderPreferences)?{defenderPreferences:[...t.chameleonDefenderPreferences]}:{})};
  delete n.chameleonDisguiseHullId;delete n.chameleonDefenderPreferences;
  const ablated=initialiseAblatedArmour(hull,n.condition.damage,initialDie,{actorId:row.owner_id,unitId:row.id});
  n.condition.damage=ablated.damage;
  if(ablated.rolls)journal.push({turn:1,phase:'power',type:'ablated_armour_initialised',shipId:row.id,rolls:ablated.rolls});
  const launchers=initialiseBallisticLaunchers(hull,t.missileLoadout??{});if(Object.keys(launchers).length)n.ballisticLaunchers=launchers;
  if(isCapacitorHull(hull))Object.assign(n,initialiseVorlonTrial(hull,n,vorlonScenarioCharge(hull,scenario,row.id)));
  const advanced=initialiseAdvancedState(hull);if(advanced)n.advancedSystems=advanced;
  // Scenario starts with all weapons fully armed. Reactivation subsequently starts from scratch.
  for(const [mountId,guns] of Object.entries(n.weaponReadiness)){const mount=hull.weaponMounts.find(m=>m.id===mountId),weapon=modernMountCard(hull,mount)??hull.weapons.find(w=>w.id===mount.weaponId),charge=Math.max(3,...weapon.firingOptions.map(o=>o.turns));for(const h of Object.values(guns)){h.lastFiredTurn=1-charge;h.lastActivatedTurn=2-charge;}}
  return {id:row.id,owner_id:row.owner_id,label:row.label,q:row.q,r:row.r,facing:row.facing,speed:row.speed||0,...(isStarbase(hull)?{baseRotation:n.baseRotation,stable:true}:{}),public_state:{libraryId:hull.id,trial:true,...(isOrbitalSatellite(hull)?{satelliteControl:n.satelliteControl}:{}),...(isStarbase(hull)?{baseRotation:n.baseRotation}:{}),combatPoints:hull.combatPoints+conversionPoints+fighters.points+flyers.points+boarding.points+purchaseShipMissiles(hull,t.missileLoadout??{}).points,...(t.hangarConversions?{hangarConversions:t.hangarConversions}:{}),...(t.boarding?{boarding:t.boarding}:{}),fighterFlights:t.fighterFlights??{},...(t.fighterAmmo?{fighterAmmo:t.fighterAmmo}:{}),...(t.fleetService?{fleetService:t.fleetService}:{}),...(t.firstOneEra?{firstOneEra:t.firstOneEra}:{}),...(flyers.capacity?{combatFlyers:flyers.count}:{})},private_state:{trial:projectTrial(n,1)}};
 });
 const battle={interactiveDice,passivePlayerId,...(opponentBehaviour==='basic'?{opponentBehaviour}:{}),combatFlow,schema:RULES_REVISION,phase:'power',turn:1,status:'active',mapPreset,mapEnvironment,ships,locks:{},declarations:[],defences:[],dice:[],choices:{},approaches:{},journal,scenario:{...structuredClone(scenario),terrainType,terrainHazards:validateTerrainHazards(scenario.terrainHazards??[]),firstOneRules:firstOneSupplementaryOptions(scenario.firstOneRules??{})}};if(operations){enableOperations(battle);initialiseRecoveryObjects(battle,scenario.recoveryObjects??[]);}initialisePlanetCrackerScenario(battle);snapshotStructureRepairTurn(battle,{profile:hullProfile,live:(u,turn)=>!u.withdrawn&&!effectiveCondition(u.private_state.trial,turn).shipDestroyed});if(battle.scenario.terrainHazards.some(h=>h.type==='electromagnetic-storm')){const affected=resolveElectromagneticStorms(battle,initialDie);battle.terrainStormTurn=1;journal.push({turn:1,phase:'power',type:'terrain_storm_turn_started',affectedShipIds:affected});}refreshSatelliteControl(battle,hullProfile,effectiveCondition);refreshBattleChameleons(battle,effectiveCondition);return battle;
}
