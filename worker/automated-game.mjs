import {validateHyperspaceFleetAdmission} from '../shared/hyperspace-fleet-admission.mjs';
import {NPC_SCENARIO_RELEASED,validateNpcScenario} from '../shared/battle-ai-scenario.mjs';
import {telepathyContext} from '../shared/shadow-special-battle.mjs';
import {autonomousContext,validateAutonomousScenario,autonomousScenarioOwners} from '../shared/shadow-autonomous-scenario.mjs';
import {energyCloudContext,validateEnergyCloud} from '../shared/shadow-energy-cloud.mjs';
import {outpostScenarioContext,outpostScenarioFromRows} from '../shared/shadow-outpost.mjs';
import {validateFleetBattleYear} from '../shared/battle-year.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {hasDimensionalAgreement,prepareDimensionalStart,dimensionalGame,dimensionalPersistenceStatements} from './dimensional-game.mjs';
import {validateSupplementaryCombatSetup} from '../shared/first-one-supplementary.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {darkMatterEventForViewer} from '../shared/dark-matter-battle.mjs';
import {fleetEntryFromStoredShip,battlePersistenceStatements} from './battle-persistence.mjs';
import {SCENARIO_RULES} from '../shared/battle-phase-data.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {DEFAULT_MAP_ENVIRONMENT} from '../shared/map-environment.mjs';
import {enableOperations} from '../shared/vorchan-operations.mjs';
import {canContinueAI,createBattle,executeBattle,battleView,PLAY_PHASES} from '../shared/automated-battle.mjs';
import {validParticipantCount} from '../shared/opponent-behaviour.mjs';
import {hasBattleChameleon} from '../shared/battle-chameleon.mjs';
import {CSS_PRIVATE_START_ENABLED} from './chameleon-release-policy.mjs';
import {cssPrivateFleetPresent,prepareCSSPrivateStart} from './chameleon-admission.mjs';
import {cssResearchPersistenceStatements} from './chameleon-persistence.mjs';
import {cssBattleInspection} from './chameleon-inspection.mjs';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const error=(message,status=409)=>json({error:message},status);
export async function automatedGame({req,db,game,members,user,route}){
 if(route==='fleet-setup'&&game.status!=='setup')return error('Fleet setup is locked after battle start',409);
 if(['manual-combat-resolution','host-damage-override','initiative','combat-terrain'].includes(route))return error('Manual adjudication is retired. Use the available battle actions.',410);
 // Staging and account flows continue to use their existing routes.
 if(game.status==='setup'&&route!=='start')return null;
 // Only private-fleet games can persist CSS research snapshots. Preserve the
 // ordinary events/image route and query contract for legacy battles.
 if(game.private_fleets!==1&&req.method==='GET'&&['events','ship-image'].includes(route))return null;
 const stored=await db.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').bind(game.id).first();
 let s=stored?JSON.parse(stored.state_json):null;
 if(s?.kind==='operational-dimensional-research')return dimensionalGame({req,db,game,members,user,route,state:s,stored});
 // The restricted CSS research coordinator is not a released multiplayer
 // workflow. Block all alternate routes as well as the main snapshot.
 if(s&&hasBattleChameleon(s)){
  if(game.private_fleets!==1||stored.revision!==game.revision)return error('Private battle snapshot unavailable',409);
  return cssBattleInspection({req,db,game,members,user,route,state:s});
 }
 if(req.method==='GET'&&['events','ship-image'].includes(route))return null;
 if(s&&s.operations!==false)enableOperations(s);
 if(req.method==='GET'){
  if(!s){if(!route)return json({game,members,ships:[],automated:false,legacy:true,phases:PLAY_PHASES,readiness:[],needsAction:false});return null;}
  const view=battleView(s,user.id);
  if(!route)return json({...view,...(s.scenario?.npcScenario?{npcObjectiveStatus:s.npcObjectiveStatus??[],npcOutcome:s.npcOutcome??null}:{}),canContinueAI:canContinueAI(s),game:{...game,turn:s.turn,phase_id:s.phase,status:s.status},members,automated:true,readiness:members.map(m=>({id:m.user_id,name:m.display_name,submitted:!!s.locks[m.user_id],required:view.required.includes(m.user_id)}))});
  if(route==='fire-orders'||route==='fire-resolution')return json(view);
  if(route==='export')return json({game,scenario:s.scenario,...view});
  if(route==='events'||route==='ship-image')return null;
  return error('This legacy view has been replaced by the live battle state.',410);
 }
 if(route!=='start'&&route!=='battle-command')return error('This legacy command has been retired. Use the current battle controls.',410);
 const raw=await req.text();if(raw.length>30000)return error('Command too large',400);
 let body;try{body=JSON.parse(raw||'{}');}catch{return error('Invalid command',400);}
 if(body.expectedRevision!==game.revision||stored&&stored.revision!==game.revision)return error('Battle changed; refresh before trying again');
 try{
  if(route==='start'){
   if(user.id!==game.host_id)return error('Only the host can start the battle',403);
   if(game.status!=='setup'||stored)return error('Battle already started');
   if(game.mode==='solo-test'&&(members.length!==2||members.filter(m=>m.role==='passive').length!==1))return error('Solo test requires its passive opponent');
    if(!validParticipantCount(members))return error('Waiting for a second player to join the battle');
   if(members.length>2&&(game.private_fleets===1||game.deployment_mode==='meeting'||body.dimensionalTrial===true||body.planetCrackerScenario!==undefined||body.shadowAutonomousScenario!==undefined||body.shadowTelepathyScenario!==undefined||body.shadowEnergyCloudScenario!==undefined||body.shadowOutpostScenario===true))return error('Multi-participant battles currently use public free deployment without special scenario agreements',400);
   const rows=(await db.prepare('SELECT * FROM ships WHERE game_id=?').bind(game.id).all()).results;
   let npcScenario=null;
   if(body.npcScenario!==undefined){
    if(!NPC_SCENARIO_RELEASED)return error('NPC diplomacy and objectives are not released yet',409);
    if(game.mode!=='multiplayer'||game.private_fleets===1||game.shipyard_test||game.deployment_mode!=='free'||(game.map_artwork??game.map_environment)!=='normal-space'||cssPrivateFleetPresent(rows)||hasDimensionalAgreement(rows)||(game.terrain_type??'clear-space')!=='clear-space'||(game.terrain_hazards??[]).length||body.dimensionalTrial||body.planetCrackerScenario||body.shadowAutonomousScenario||body.shadowTelepathyScenario||body.shadowEnergyCloudScenario||body.shadowOutpostScenario)return error('NPC scenarios require public clear-space free deployment without specialist scenario agreements',400);
    npcScenario=validateNpcScenario(body.npcScenario,members,rows,game.map_preset);
   }
    const autonomous=validateAutonomousScenario(body.shadowAutonomousScenario,members,game.map_preset),autonomousOwners=autonomousScenarioOwners(autonomous);
    if(autonomous.length&&!autonomousContext({privateFleets:game.private_fleets===1||cssPrivateFleetPresent(rows),environment:game.map_artwork??game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],deploymentMode:game.deployment_mode||'free',planetCracker:body.planetCrackerScenario!==undefined,dimensional:body.dimensionalTrial===true||hasDimensionalAgreement(rows)}))return error('Autonomous fighters require a public clear normal-space free deployment scenario',400);
    if(members.some(m=>!rows.some(s=>s.owner_id===m.user_id)&&!autonomousOwners.includes(m.user_id)))return error('Each player must save a fleet or deploy an agreed autonomous fighter force before starting');
   if(body.shadowTelepathyScenario!==undefined&&!telepathyContext({privateFleets:game.private_fleets===1||cssPrivateFleetPresent(rows),environment:game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],planetCracker:body.planetCrackerScenario!==undefined,dimensional:body.dimensionalTrial===true||hasDimensionalAgreement(rows)}))return error('Telepathy requires an agreed public clear normal-space scenario',400);
   if(body.shadowEnergyCloudScenario!==undefined){validateEnergyCloud(body.shadowEnergyCloudScenario,game.map_preset);if(!energyCloudContext({privateFleets:game.private_fleets===1||cssPrivateFleetPresent(rows),environment:game.map_artwork??game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],planetCracker:body.planetCrackerScenario!==undefined,dimensional:body.dimensionalTrial===true||hasDimensionalAgreement(rows)}))return error('Energy Cloud requires an agreed public clear normal-space scenario',400);}
   const datedFleet=rows.map(fleetEntryFromStoredShip);
   try{validateFleetBattleYear(datedFleet,game.battle_year??null,{shipLookup:getBuiltinShip,fighterLookup:id=>FIGHTER_CATALOG.find(f=>f.id===id)});}catch(e){return error(game.private_fleets===1?'Saved fleets cannot begin this battle; review battle year':e.message,400);}
   if(members.length>2&&(hasDimensionalAgreement(rows)||cssPrivateFleetPresent(rows)))return error('Special private trials require two players',400);
   if(body.dimensionalTrial===true||hasDimensionalAgreement(rows)){
    const next=prepareDimensionalStart({rows,members,game,body,actorId:user.id}),revision=game.revision+1;
    await db.batch(dimensionalPersistenceStatements(db,{gameId:game.id,state:next,revision,stored:null}));
    return json({ok:true,revision,phase:next.topology.phase,turn:next.turn,status:next.status});
   }
   const hazardSetup=validateScenarioHazards(game.terrain_hazards??[],{mapPreset:game.map_preset,environment:game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',mode:game.mode,privateFleets:game.private_fleets===1,owners:members.map(m=>m.user_id)});
   validateHyperspaceFleetAdmission(datedFleet,game.terrain_hazards,getBuiltinShip);
   const firstOneRules=validateSupplementaryCombatSetup(body.firstOneRules??{},{mode:game.mode,privateFleets:game.private_fleets===1||cssPrivateFleetPresent(rows),environment:game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],planetCracker:body.planetCrackerScenario!==undefined});
   if(cssPrivateFleetPresent(rows)){
    if(!CSS_PRIVATE_START_ENABLED||game.private_fleets!==1)return error('One or more battle capabilities are not released',409);
    const next=prepareCSSPrivateStart({rows,members,game,body,actorId:user.id});
    const revision=game.revision+1;
    const statements=cssResearchPersistenceStatements(db,{gameId:game.id,state:next,revision,stored:null,events:next.journal,actorId:user.id});
    await db.batch(statements);
    return json({ok:true,revision,phase:next.phase,turn:next.turn,status:next.status});
   }
   const fleet=datedFleet,shadowOutpost=outpostScenarioFromRows(rows);
   const allowOutpostScenario=body.shadowOutpostScenario===true&&outpostScenarioContext({privateFleets:game.private_fleets===1,environment:game.map_environment??DEFAULT_MAP_ENVIRONMENT,terrainType:game.terrain_type??'clear-space',hazards:game.terrain_hazards??[],deploymentMode:game.deployment_mode||'free',planetCracker:body.planetCrackerScenario!==undefined});
   try{validateFleet(fleet,members,game.map_preset,game.deployment_mode||'free',{battleYear:game.battle_year??null,allowOutpostScenario,autonomousOwners});}catch(e){if(game.private_fleets===1)return error('Saved fleets cannot begin this battle; review deployment and purchase limits',400);throw e;}
   if(body.jumpReinforcements!==undefined&&(game.private_fleets===1||(game.deployment_mode??'free')!=='free'||(game.map_environment??DEFAULT_MAP_ENVIRONMENT)!=='normal-space'||body.dimensionalTrial||body.npcScenario||body.planetCrackerScenario||body.shadowOutpostScenario||body.shadowAutonomousScenario||body.shadowTelepathyScenario||body.shadowEnergyCloudScenario))return error('Reinforcements require public normal-space free deployment without specialist scenarios',400);
   if(game.map_preset==='tirrith_system'&&(!body.tirrithStation||!members.some(m=>m.user_id===body.tirrithStation.ownerId)))return error('Assign Freedom Station to a player or AI before starting',400);
   if(game.map_preset!=='tirrith_system'&&body.tirrithStation!==undefined)return error('Freedom Station installation requires Tirrith',400);
   s=createBattle(rows,members,game.map_preset,{interactiveDice:true,operations:true,scenario:{...SCENARIO_RULES,...(body.tirrithStation?{tirrithStation:body.tirrithStation}:{}),...(body.jumpReinforcements!==undefined?{jumpReinforcements:body.jumpReinforcements}:{}),...(npcScenario?{npcScenario}:{}),...(shadowOutpost?{shadowOutpost}:{}),...(body.shadowTelepathyScenario!==undefined?{shadowTelepathyScenario:body.shadowTelepathyScenario}:{}),...(autonomous.length?{shadowAutonomousScenario:body.shadowAutonomousScenario}:{}),...(body.shadowEnergyCloudScenario!==undefined?{shadowEnergyCloudScenario:body.shadowEnergyCloudScenario}:{}),firstOneRules,fighterCriticals:body.fighterCriticals===true,fighterRepair:body.fighterRepair===true,terrainType:game.terrain_type||'clear-space',...hazardSetup.scenario,...(body.planetCrackerScenario!==undefined?{planetCracker:body.planetCrackerScenario}:{})},terrainType:game.terrain_type||'clear-space',terrainHazards:game.terrain_hazards||[],mapEnvironment:game.map_environment||DEFAULT_MAP_ENVIRONMENT,...(game.mode==='solo-test'?{opponentBehaviour:game.opponent_behaviour??'passive',passivePlayerId:members.find(m=>m.role==='passive')?.user_id??null}:{aiPlayers:members.some(m=>m.role==='passive')?Object.fromEntries(members.filter(m=>m.role==='passive').map(m=>[m.user_id,m.opponentBehaviour??game.opponent_behaviour??'passive'])):null})});s.journal=[{turn:1,phase:'power',type:'battle_started',scenario:s.scenario,mapEnvironment:s.mapEnvironment,mode:game.mode},...s.journal];
  }else{
   if(!s)return error('Start a new battle to use automated condition and rules; existing records are preserved.');
   s=executeBattle({...s,interactiveDice:true},user.id,body.command);
  }
  if(hasBattleChameleon(s))return error('Battle capability is not yet available',409);
  const revision=game.revision+1,events=s.journal;s.journal=[];
  const statements=battlePersistenceStatements(db,{gameId:game.id,state:s,revision,stored,events,actorId:user.id});
  await db.batch(statements);
  let campaignAftermath;
  if(s.status==='finished'&&s.scenario?.id==='campaign-encounter'){
   try{
    const {settleFinishedCampaignBattle}=await import('./campaign-battle-persistence.mjs');
    const {campaignFleetRules}=await import('../shared/campaign-fleet.mjs');
    const applied=await settleFinishedCampaignBattle(db,game.id,user.id,campaignFleetRules);
    if(applied)campaignAftermath={applied:true,encounterId:applied.encounterId,revision:applied.view.revision};
   }catch{campaignAftermath={applied:false,retryRequired:true};}
  }
  return json({ok:true,revision,phase:s.phase,turn:s.turn,status:s.status,...(campaignAftermath?{campaignAftermath}:{}),events:events.map(e=>darkMatterEventForViewer(e,user.id)).filter(Boolean)});
 }catch(e){if(/constraint|revision conflict|unique/i.test(String(e)))return error('Battle changed; refresh before trying again');if(e instanceof RangeError||e instanceof TypeError)return error(e.message,400);throw e;}
}
