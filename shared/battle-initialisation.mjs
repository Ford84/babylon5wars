import {generateTirrithPatrols} from './tirrith-patrols.mjs';
import {churioConfiguredId} from './churio-bonuses.mjs';
import {validateTirrithStationRows,tirrithGatePoint} from './tirrith-system.mjs';
import {tirrithMoonHazard} from './terrain-models.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
import {purchaseBlastAmmo} from './freedom-refit-weapon-rules.mjs';
import {validateIndependentBattleFlights} from './campaign-fighters.mjs';
import {setupJumpReinforcements} from './jump-reinforcements.mjs';
import {setupBattleMinefield} from './battle-minefield.mjs';
import {validateNpcScenario} from './battle-ai-scenario.mjs';
import {blackHoleField,isBlackHoleMap,blackHoleMapForField} from './black-hole-battlefield.mjs';
import {validateTelepathyScenario,telepathyContext,initialiseShadowTelepaths} from './shadow-special-battle.mjs';
import {autonomousContext,validateAutonomousScenario,autonomousScenarioOwners} from './shadow-autonomous-scenario.mjs';
import {stageAutonomousShadowFlights} from './shadow-special-battle.mjs';
import {energyCloudContext,validateEnergyCloud,sampleEnergyCloud} from './shadow-energy-cloud.mjs';
import {isShadowOutpost,outpostDeployment} from './shadow-outpost.mjs';
import {setupBattleWhirlpool} from './battle-hyperspace-whirlpool.mjs';
import {setupBattleRapids} from './battle-hyperspace-rapids.mjs';
import {setupBattleWaveforms} from './battle-hyperspace-waveforms.mjs';
import {snapshotStructureRepairTurn} from './battle-structure-repair.mjs';
import {initialisePlanetCrackerScenario} from './planet-cracker-battle.mjs';
import {fighterComplementBoxes} from './fighter-catalog.mjs';
import {isOpponentBehaviour,validParticipantCount} from './opponent-behaviour.mjs';
import {modernMountCard} from './vorlon-modern-weapons.mjs';
import {isCapacitorHull,initialiseVorlonTrial,vorlonScenarioCharge} from './vorlon-power.mjs';
import {isStarbase,validateBaseDeployment,defaultBaseRotation} from './starbase-rules.mjs';
import {isOrbitalSatellite,validateSatelliteDeployment,refreshSatelliteControl} from './orbital-satellite.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {purchaseShipMissiles} from './ship-missile-technology.mjs';
import {initialiseAblatedArmour} from './ablated-armour.mjs';
import {churioBattleDamage,applyChurioBattleDamage,restoreChurioAmmunition} from './churio-battle-damage.mjs';
import {initialisePreExistingDamage} from './pre-existing-damage.mjs';
import {beginBattleUnreliableTurn} from './battle-unreliable.mjs';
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
import {validateMapHazards,battlefieldSettings} from './terrain-editor.mjs';
import {resolveElectromagneticStorms} from './terrain-hazard-events.mjs';
const fail=m=>{throw new RangeError(m)};
export function initialiseBattle(rows,players,mapPreset='standard',{passivePlayerId=null,opponentBehaviour='passive',aiPlayers=null,combatFlow='guided',operations=false,interactiveDice=false,mapEnvironment=DEFAULT_MAP_ENVIRONMENT,scenario=SCENARIO_RULES,initialDie=rollDie,minefieldResearch=null,skipInitialDamageIds=[],campaignFlights=[]}={}){
 if(scenario?.minefield!==undefined||scenario?.minefieldResearch!==undefined)fail('Private minefield must be supplied through the server research input');
 if(!isMapEnvironment(mapEnvironment))fail('Invalid map environment');
 const mapArtwork=mapEnvironment;
 if(mapPreset==='tirrith_system'&&!operations)fail('Freedom Station requires operations');
 if(scenario.tirrithStation!=null)fail('Select Freedom Station through fleet selection');
 validateTirrithStationRows(rows,mapPreset);
 if(mapPreset==='tirrith_system'){
  if(mapEnvironment!=='normal-space')fail('Tirrith requires normal space');
  const moon=tirrithMoonHazard(MAP_PRESETS.tirrith_system);
  if(rows.some(row=>moon.hexes.some(h=>h.q===row.q&&h.r===row.r)))fail('Cannot deploy inside the fixed lunar surface');
  scenario={...scenario,terrainHazards:[...(scenario.terrainHazards??[]).filter(h=>h.id!==moon.id),moon]};
 }
 if(isBlackHoleMap(mapArtwork)&&!blackHoleField(scenario.terrainHazards))scenario={...scenario,terrainHazards:battlefieldSettings(mapArtwork,mapPreset,scenario.terrainHazards??[]).terrainHazards};
 const hole=blackHoleField(scenario.terrainHazards);
 if(hole&&mapArtwork!==blackHoleMapForField(hole))fail('Black hole gravity requires the Black Hole map');
 if(hole&&(scenario.terrainType??'clear-space')!=='clear-space')fail('Black hole battlefield requires normal-space terrain');
 if(hole?.source&&rows.some(r=>r.q===hole.source.q&&r.r===hole.source.r))fail('Cannot deploy a ship in the black hole event horizon');
 mapEnvironment=mapEnvironment==='hyperspace'?'hyperspace':'normal-space';
 if(scenario?.firstOneRules?.simultaneousDimensions||scenario?.firstOneRules?.hyperspaceReserves||scenario?.firstOneRules?.crossDimensionalSensors||scenario?.firstOneRules?.dimensionalDisengagement||scenario?.firstOneRules?.concealJumpPointOrigins||scenario?.firstOneRules?.advancedDriveNoScatter)fail('Dimensional combat requires the separate research controller; single-map battle cannot enable these rules');
 const terrainType=scenario?.terrainType??(mapEnvironment==='hyperspace'?'hyperspace':'clear-space');
 if(!['clear-space','hyperspace','nebula'].includes(terrainType))fail('Invalid scenario terrain type');
 const energyCloud=validateEnergyCloud(scenario.shadowEnergyCloudScenario,mapPreset);
 if(energyCloud&&!energyCloudContext({operations,environment:mapArtwork,terrainType,hazards:scenario.terrainHazards??[],planetCracker:scenario.planetCracker!==undefined}))fail('Energy Cloud requires a clear normal-space operations scenario');
 if(!isOpponentBehaviour(opponentBehaviour)||opponentBehaviour==='basic'&&!passivePlayerId&&!aiPlayers)fail('Invalid opponent behaviour');
 if(aiPlayers!==null&&(!aiPlayers||typeof aiPlayers!=='object'||Array.isArray(aiPlayers)||passivePlayerId||Object.entries(aiPlayers).some(([id,policy])=>!isOpponentBehaviour(policy)||!players.some(p=>p.user_id===id&&p.role==='passive'))||players.some(p=>p.role==='passive'&&!Object.hasOwn(aiPlayers,p.user_id))))fail('Invalid AI participant controllers');
 if(players.length>2&&(!operations||!aiPlayers||players.some(p=>p.role==='passive'&&!Object.hasOwn(aiPlayers,p.user_id))))fail('Multi-participant battles require independent AI controllers and operations');
 if(passivePlayerId&&!players.some(p=>p.user_id===passivePlayerId&&p.role==='passive'))fail('Invalid passive opponent');
 const autonomous=validateAutonomousScenario(scenario.shadowAutonomousScenario,players,mapPreset),campaignOwners=validateIndependentBattleFlights(campaignFlights,players,mapPreset),autonomousOwners=[...new Set([...autonomousScenarioOwners(autonomous),...campaignOwners])];
 if(campaignFlights.length&&(!operations||scenario.id!=='campaign-encounter'||autonomous.length||terrainType!=='clear-space'||mapArtwork!=='normal-space'))fail('Independent campaign flights require a trusted normal-space encounter');
 if(autonomous.length&&!autonomousContext({operations,environment:mapArtwork,terrainType,hazards:scenario.terrainHazards??[],planetCracker:scenario.planetCracker!==undefined}))fail('Autonomous fighters require a clear normal-space operations scenario');
 if(rows.length<(campaignFlights.length?0:autonomous.length?1:2)||rows.length>MAX_BATTLE_SHIPS||!validParticipantCount(players)||players.some(p=>(!rows.some(x=>x.owner_id===p.user_id)&&!autonomousOwners.includes(p.user_id))||rows.filter(x=>x.owner_id===p.user_id).length>MAX_FLEET_SHIPS)||rows.some(x=>!players.some(p=>p.user_id===x.owner_id)))fail('Assign a supported fleet to each of two players');
 fleetDeploymentLimits(rows.map(row=>{const t=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;return {ownerId:row.owner_id,catalogId:t?.libraryId,fleetService:t?.fleetService,firstOneEra:t?.firstOneEra,asturiasScenarioYear:t?.asturiasScenarioYear,historicalFighterYear:t?.historicalFighterYear,fighterFlights:t?.fighterFlights,fighterComplement:t?.fighterComplement};}),players,hullProfile,{autonomousOwners});
 if(scenario.npcScenario!==undefined){
  if(!operations||!aiPlayers||mapArtwork!=='normal-space'||terrainType!=='clear-space'||(scenario.terrainHazards??[]).length||autonomous.length||energyCloud||scenario.shadowTelepathyScenario||scenario.shadowOutpost||scenario.planetCracker)fail('NPC scenarios require ordinary public clear-space operations');
  const npcScenario=validateNpcScenario(scenario.npcScenario,players,rows,mapPreset);
  if(npcScenario)scenario={...scenario,npcScenario};else{scenario={...scenario};delete scenario.npcScenario;}
 }
 const telepathy=validateTelepathyScenario(scenario.shadowTelepathyScenario);
 if(telepathy&&!telepathyContext({operations,environment:mapArtwork,terrainType,hazards:scenario.terrainHazards??[],planetCracker:scenario.planetCracker!==undefined}))fail('Telepathy requires an agreed clear normal-space operations scenario');
 const journal=[];
 const ships=rows.map(row=>initialiseBattleShip(row,{operations,mapEnvironment,terrainType,scenario,initialDie,skipInitialDamageIds,journal}));
 // Photon Flash has no Chameleon replay path. Reject the pairing before any orders are taken.
 if(ships.some(s=>s.private_state.trial.chameleon)&&ships.some(s=>s.public_state.libraryId==='confederation-constellation-v1-2e-st'))fail('This fleet combination cannot replay ballistic damage. Choose another fleet before starting.');
 const battle={interactiveDice,passivePlayerId,...(scenario.npcScenario?{npcInitialOwners:players.map(p=>p.user_id),npcObjectiveStatus:scenario.npcScenario.objectives.map(o=>({id:o.id,ownerId:o.ownerId,status:'pending'}))}:{}),...(aiPlayers?{aiPlayers:{...aiPlayers}}:{}),...(opponentBehaviour==='basic'?{opponentBehaviour}:{}),combatFlow,schema:RULES_REVISION,phase:'power',turn:1,status:'active',mapPreset,mapEnvironment,...(mapArtwork!==mapEnvironment?{mapArtwork}:{}),ships,locks:{},declarations:[],defences:[],dice:[],choices:{},approaches:{},journal,scenario:{...structuredClone(scenario),terrainType,terrainHazards:validateMapHazards(mapPreset,scenario.terrainHazards??[]),firstOneRules:firstOneSupplementaryOptions(scenario.firstOneRules??{})}};if(operations){enableOperations(battle);const gate=tirrithGatePoint(mapPreset);if(gate)battle.jumpPoints.push(gate);initialiseRecoveryObjects(battle,scenario.recoveryObjects??[]);}setupJumpReinforcements(battle,scenario.jumpReinforcements);if(campaignFlights.length){battle.campaignIndependentFlights=true;battle.fighterFlights.push(...structuredClone(campaignFlights));for(const id of campaignOwners)if(!ships.some(x=>x.owner_id===id))battle.locks[id]=true;if(!ships.length){battle.phase='initiative';battle.locks={};}}if(autonomous.length){const deployed=stageAutonomousShadowFlights(battle,autonomous,{scenarioAuthorised:true,ownerIds:players.map(p=>p.user_id)});delete battle.scenario.shadowAutonomousScenario;battle.scenario.shadowAutonomousFighters={enabled:true,points:deployed.points};for(const id of autonomousOwners)if(!ships.some(x=>x.owner_id===id))battle.locks[id]=true;}if(telepathy){if(telepathy.telepaths.some(e=>!battle.ships.some(u=>u.id===e.unitId)))fail('Ship telepaths require a registered ship; fighter purchases use fighterTelepaths');const result=initialiseShadowTelepaths(battle,telepathy,{scenarioAuthorised:true});delete battle.scenario.shadowTelepathyScenario;battle.scenario.shadowTelepathy={enabled:true,points:result.scenarioPoints};}if(energyCloud){delete battle.scenario.shadowEnergyCloudScenario;battle.scenario.shadowEnergyCloud=energyCloud;sampleEnergyCloud(battle);}if(mapPreset==='tirrith_system'){const station=ships.find(u=>u.public_state?.libraryId==='civilian-freedom-station-2258');battle.tirrithPatrols=generateTirrithPatrols(station.owner_id);}initialisePlanetCrackerScenario(battle);beginBattleUnreliableTurn(battle,initialDie);if(scenario.hyperspaceWaveforms!==undefined)setupBattleWaveforms(battle,scenario.hyperspaceWaveforms);if(scenario.hyperspaceRapids!==undefined)setupBattleRapids(battle,scenario.hyperspaceRapids,scenario.rapidsResistance??{});if(scenario.hyperspaceWhirlpool!==undefined)setupBattleWhirlpool(battle,scenario.hyperspaceWhirlpool);snapshotStructureRepairTurn(battle,{profile:hullProfile,live:(u,turn)=>!u.withdrawn&&!effectiveCondition(u.private_state.trial,turn).shipDestroyed});if(battle.scenario.terrainHazards.some(h=>h.type==='electromagnetic-storm')){const affected=resolveElectromagneticStorms(battle,initialDie);battle.terrainStormTurn=1;journal.push({turn:1,phase:'power',type:'terrain_storm_turn_started',affectedShipIds:affected});}refreshSatelliteControl(battle,hullProfile,effectiveCondition);refreshBattleChameleons(battle,effectiveCondition);setupBattleMinefield(battle,players,minefieldResearch);return battle;
}

// Shared source for ordinary battle setup and server-owned strategic preparation.
export function initialiseBattleShip(row,{operations,mapEnvironment,terrainType,scenario,initialDie,skipInitialDamageIds=[],journal=[]}){
  const stored=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;
  const t={...stored,libraryId:churioConfiguredId(stored?.libraryId,stored?.churioBonuses)};
  const {hull,points:conversionPoints}=configureCarrierHangar(hullProfile(t?.libraryId),t?.hangarConversions??{});
  if(!hull||t.shipDataRevision!==hull.dataRevision)fail('Create new ships using the corrected Vorchan data');
  if(isShadowOutpost(hull)){
   if(!hull.automaticCombatReady||!operations||hull.combatPoints===null||scenario.planetCracker||terrainType!=='clear-space'||(scenario.terrainHazards??[]).length)fail('Outpost requires source acceptance and an explicit clear normal-space operations scenario');
   const valuation=scenario.shadowOutpost?.valuations?.[row.id];
   outpostDeployment(hull,{speed:row.speed??0,scenarioAuthorised:scenario.shadowOutpost?.authorised===true,valuation,environment:mapEnvironment});
   if(valuation!==hull.combatPoints)fail('Outpost scenario valuation must match its accepted scenario profile');
  }else if(hull.scenarioOnly&&(!hull.automaticCombatReady||!scenario.planetCracker))fail('Planet-Killer requires an explicit scenario');
  if(t.condition||t.damage||t.movement||t.unreliableTurn!==undefined)fail('Start an unplayed battle to use automated rules');
  if(isStarbase(hull)){validateBaseDeployment(hull,row.speed??0,t.baseRotation??defaultBaseRotation(hull));if(mapEnvironment!=='normal-space'||!operations)fail('Starbases require normal-space operations battles');}
  validateSatelliteDeployment(hull,row.speed??0,t.satelliteControl);
  if(isOrbitalSatellite(hull)&&mapEnvironment!=='normal-space')fail('Orbital satellites require normal space');
  if(isOrbitalSatellite(hull)&&!operations)fail('Orbital satellites require full operations battles');
  const flyers=combatFlyerPurchase(hull,t.combatFlyers??0),fighters=fighterPurchase(hull,t.fighterFlights??{},t.fighterAmmo??{},{historicalFighterYear:t.historicalFighterYear}),boarding=boardingPurchase(hull,t.boarding??{},fighterComplementBoxes(t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights)),flyers.count);
  validateFleetHangarAllocation(hull,{...fighters,flights:t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights)},flyers,boarding);
  const n={...structuredClone(t),rulesRevision:RULES_REVISION,...(isOrbitalSatellite(hull)?{satelliteControl:t.satelliteControl??'open-space'}:{}),...(isStarbase(hull)?{baseRotation:t.baseRotation??defaultBaseRotation(hull),stable:true}:{}),...(fighters.ammunitionReserve?{ammunitionReserve:fighters.ammunitionReserve}:{}),...(fighters.ammunitionReserves?{ammunitionReserves:fighters.ammunitionReserves}:{}),...(fighters.yMissileReserve?{yMissileReserve:fighters.yMissileReserve}:{}),fighterComplement:t.fighterFlights?fighters.flights:(t.fighterComplement??fighters.flights),...(boarding.count||boarding.extraMarines?{marineReserve:boarding.reserve}:{}),condition:beginSelfRepairTurn(hull,newCondition(hull.id),1),weaponReadiness:initialWeaponHistory(1,hull.id)};
  if(t.churioDamageSlot!==undefined){n.condition=applyChurioBattleDamage(n.condition,hull,t.churioDamageSlot);const saved=churioBattleDamage(t.churioDamageSlot,stored.libraryId);for(const key of ['ammunitionReserve','ammunitionReserves','yMissileReserve','marineReserve'])if(Object.hasOwn(saved.reserves??{},key))n[key]=structuredClone(saved.reserves[key]);if(saved.craft)n.churioPendingCraft=structuredClone(saved.craft);delete n.churioDamageSlot;}
  if(t.chameleon!==undefined)fail('Pre-existing Chameleon battle state is not a setup order');
  const css=prepareChameleonTrial(hull,t.chameleonDisguiseHullId,hullProfile,id=>newCondition(id).damage);
  if(css)n.chameleon={...css,...(Array.isArray(t.chameleonDefenderPreferences)?{defenderPreferences:[...t.chameleonDefenderPreferences]}:{})};
  delete n.chameleonDisguiseHullId;delete n.chameleonDefenderPreferences;delete n.hyperspaceRapids;delete n.hyperspaceWhirlpool;
  if(!skipInitialDamageIds.includes(row.id)){
  const ablated=initialiseAblatedArmour(hull,n.condition.damage,initialDie,{actorId:row.owner_id,unitId:row.id});
  n.condition.damage=ablated.damage;
  if(ablated.rolls)journal.push({turn:1,phase:'power',type:'ablated_armour_initialised',shipId:row.id,rolls:ablated.rolls});
  const existingDamage=initialisePreExistingDamage(hull,n.condition.damage,initialDie,{actorId:row.owner_id,unitId:row.id});
  n.condition.damage=existingDamage.damage;
  if(existingDamage.rolls)journal.push({turn:1,phase:'power',type:'pre_existing_damage_initialised',shipId:row.id,rolls:existingDamage.rolls});
  }
  const blastPurchase=purchaseBlastAmmo(hull,t.blastLoadout??{});
  for(const [mountId,ammo] of Object.entries(blastPurchase.ammunition)){const history=n.weaponReadiness[mountId]?.[1];if(!history)throw new RangeError('Missing blast cannon weapon history');history.ammo={...ammo};}
  const launchers=initialiseBallisticLaunchers(hull,t.missileLoadout??{});if(Object.keys(launchers).length)n.ballisticLaunchers=launchers;
  if(t.churioDamageSlot!==undefined)restoreChurioAmmunition(n,churioBattleDamage(t.churioDamageSlot,stored.libraryId)?.ammunition);
  if(isCapacitorHull(hull))Object.assign(n,initialiseVorlonTrial(hull,n,vorlonScenarioCharge(hull,scenario,row.id)));
  const advanced=initialiseAdvancedState(hull);if(advanced)n.advancedSystems=advanced;
  // Scenario starts with all weapons fully armed. Reactivation subsequently starts from scratch.
  for(const [mountId,guns] of Object.entries(n.weaponReadiness)){const mount=hull.weaponMounts.find(m=>m.id===mountId),weapon=modernMountCard(hull,mount)??hull.weapons.find(w=>w.id===mount.weaponId),charge=Math.max(3,...weapon.firingOptions.map(o=>o.turns));for(const h of Object.values(guns)){h.lastFiredTurn=1-charge;h.lastActivatedTurn=2-charge;}}
  return {id:row.id,owner_id:row.owner_id,label:row.label,q:row.q,r:row.r,facing:row.facing,speed:row.speed||0,...(isStarbase(hull)?{baseRotation:n.baseRotation,stable:true}:{}),public_state:{libraryId:hull.id,trial:true,...(n.vesselName?{vesselName:n.vesselName}:{}),...(isOrbitalSatellite(hull)?{satelliteControl:n.satelliteControl}:{}),...(isStarbase(hull)?{baseRotation:n.baseRotation}:{}),combatPoints:hull.combatPoints+conversionPoints+fighters.points+flyers.points+boarding.points+purchaseShipMissiles(hull,t.missileLoadout??{}).points+blastPurchase.points,...(t.hangarConversions?{hangarConversions:t.hangarConversions}:{}),...(t.boarding?{boarding:t.boarding}:{}),fighterFlights:t.fighterFlights??{},...(t.fighterAmmo?{fighterAmmo:t.fighterAmmo}:{}),...(t.blastLoadout?{blastLoadout:structuredClone(t.blastLoadout)}:{}),...(t.fleetService?{fleetService:t.fleetService}:{}),...(t.firstOneEra?{firstOneEra:t.firstOneEra}:{}),...(t.asturiasScenarioYear!==undefined?{asturiasScenarioYear:t.asturiasScenarioYear}:{}),...(t.historicalFighterYear!==undefined?{historicalFighterYear:t.historicalFighterYear}:{}),...(flyers.capacity?{combatFlyers:flyers.count}:{})},private_state:{trial:projectTrial(n,1)}};
}
