// FO8 private multiplayer admission and snapshot route. Never expose a raw
// operational root, hidden reserve manifest, or legacy ship/event mirror.
import {json,fail,readBody} from './http.mjs';
import {fleetEntryFromStoredShip} from './battle-persistence.mjs';
import {validateFleet,validateFleetPurchaseGroups} from '../shared/fleet-setup.mjs';
import {createOperationalDimensionalBattle,executeOperationalDimensionalCommand,operationalDimensionalView} from '../shared/dimensional-battle-controller.mjs';
const modes=['simultaneous','refuge'];
const hulls=new Set(['vorlon-battle-destroyer-v2-2e-sf','vorlon-light-cruiser-v2-2e-sf']);
const check=(ok,msg='Dimensional trial admission unavailable')=>{if(!ok)throw new RangeError(msg)};
const trial=row=>JSON.parse(row.private_state_json).trial;
export function dimensionalSetupEligible(game){return game.private_fleets===1&&game.mode==='multiplayer'&&!game.shipyard_test&&(game.map_environment??'normal-space')==='normal-space'&&(game.terrain_type??'clear-space')==='clear-space'&&!(game.terrain_hazards??[]).length&&(game.deployment_mode??'free')==='free';}
const empty=o=>Object.values(o??{}).every(v=>v===0||v===false||v===null);
export function validateDimensionalFleetChoice(game,fleet,mode,reserves=[]){
 check(mode===undefined||mode===null||modes.includes(mode),'Invalid dimensional agreement');
 check(Array.isArray(reserves)&&reserves.every(i=>Number.isInteger(i)&&i>=0&&i<fleet.length)&&new Set(reserves).size===reserves.length,'Invalid reserve selection');
 if(!mode){check(!reserves.length,'Reserve selection requires dimensional agreement');return;}
 check(dimensionalSetupEligible(game),'Dimensional trial requires a clear normal-space private multiplayer free-deployment game');
 check(fleet.every(x=>hulls.has(x.catalogId)&&empty(x.fighterFlights)&&!x.combatFlyers&&empty(x.boarding)&&empty(x.hangarConversions)&&empty(x.missileLoadout)),'Dimensional trial supports reviewed Vorlon Battle Destroyers and Light Cruisers only, without specialist purchases');
 check(mode==='simultaneous'||!reserves.length,'Refuge mode has no reserve boards');
 check(reserves.length<fleet.length,'At least one ship must deploy on the primary map');
}
export function hasDimensionalAgreement(rows){return rows.some(r=>!!trial(r)?.dimensionalAgreement);}
export function prepareDimensionalStart({rows,members,game,body,actorId}){
 check(dimensionalSetupEligible(game)&&game.status==='setup'&&game.host_id===actorId&&members.length===2&&members.every(m=>m.role!=='passive')&&body.expectedRevision===game.revision&&body.dimensionalTrial===true);
 check(Object.keys(body).every(k=>['expectedRevision','dimensionalTrial','fighterCriticals','fighterRepair'].includes(k))&&!body.fighterCriticals&&!body.fighterRepair);
 const fleet=rows.map(fleetEntryFromStoredShip),agreement=trial(rows[0]??{private_state_json:'{}'})?.dimensionalAgreement;
 check(modes.includes(agreement)&&rows.every(r=>trial(r)?.dimensionalAgreement===agreement),'Both players must independently save matching dimensional agreements');
 for(const m of members){
  const own=rows.filter(r=>r.owner_id===m.user_id);
  check(own.length>0,'Both players must save a fleet');
  validateDimensionalFleetChoice(game,own.map(fleetEntryFromStoredShip),agreement,own.flatMap((r,i)=>trial(r).dimensionalReserve===true?[i]:[]));
 }
 validateFleet(fleet,members,game.map_preset,'free');validateFleetPurchaseGroups(fleet,members);
 const reserveIds=rows.filter(r=>trial(r).dimensionalReserve===true).map(r=>r.id);
 const cleaned=rows.map(r=>{const p=JSON.parse(r.private_state_json);delete p.trial.dimensionalAgreement;delete p.trial.dimensionalReserve;return {...r,private_state_json:JSON.stringify(p)};});
 return createOperationalDimensionalBattle(cleaned,members,{mapPreset:game.map_preset,reserveIds,simultaneous:agreement==='simultaneous',agreement:members.map(m=>m.user_id)});
}
export function dimensionalPersistenceStatements(db,{gameId,state,revision,stored}){
 check(state?.kind==='operational-dimensional-research'&&Number.isSafeInteger(revision)&&(!stored||revision===stored.revision+1));
 const s=structuredClone(state);s.journal=[];s.topology.journal=[];
 const phase=s.topology.phase;
 const statements=[stored?db.prepare('UPDATE battle_states SET revision=?,state_json=? WHERE game_id=?').bind(revision,JSON.stringify(s),gameId):db.prepare('INSERT INTO battle_states(game_id,revision,state_json) VALUES(?,?,?)').bind(gameId,revision,JSON.stringify(s))];
 statements.push(db.prepare('UPDATE games SET revision=?,phase_id=?,turn=?,status=? WHERE id=?').bind(revision,phase,s.turn,s.status,gameId));
 // Existing ship rows are only compatibility records, not an alternate
 // dimensional roster. Remove hidden deployment and hull information.
 if(!stored)statements.push(db.prepare("UPDATE ships SET label='Private dimensional vessel',q=0,r=0,facing=0,speed=0,public_state_json='{}',private_state_json='{}' WHERE game_id=?").bind(gameId));
 return statements;
}
export function dimensionalPlayerProjection(state,game,members,userId){
 const view=operationalDimensionalView(state,userId),localBoards=view.locations.filter(l=>l.local).flatMap(l=>{const v=operationalDimensionalView(state,userId,l.id).local;return v?[v]:[]});
 const {local,...topology}=view;
 return {...topology,dimensionalBattle:true,simultaneous:state.topology.simultaneous,localBoards,game:{...game,turn:state.turn,phase_id:state.topology.phase,status:state.status},members,automated:true,ships:[],readiness:[],needsAction:topology.actionLocations.length>0};
}
export async function dimensionalGame({req,db,game,members,user,route,state,stored}){
 if(game.private_fleets!==1||stored.revision!==game.revision||!state.owners.includes(user.id))return fail('Private dimensional battle unavailable',409);
 if(req.method==='GET'){
  if(route==='events')return json([]);
  if(!route||route==='export')return json(dimensionalPlayerProjection(state,game,members,user.id));
  return fail('Use the private dimensional battle view',410);
 }
 if(req.method!=='POST'||route!=='battle-command')return fail('Use the private dimensional battle controls',410);
 try{
  const body=await readBody(req);
  if(body.expectedRevision!==game.revision)return fail('Battle changed; refresh before trying again',409);
  check(Object.keys(body).every(k=>['expectedRevision','command'].includes(k))&&typeof body.command?.locationId==='string','Select a local board');
  const {locationId,...command}=body.command,next=executeOperationalDimensionalCommand(state,user.id,locationId,command),revision=game.revision+1;
  await db.batch(dimensionalPersistenceStatements(db,{gameId:game.id,state:next,revision,stored}));
  return json({ok:true,revision,turn:next.turn,phase:next.topology.phase,status:next.status});
 }catch(e){if(/constraint|revision conflict|unique/i.test(String(e)))return fail('Battle changed; refresh before trying again',409);return fail(e instanceof RangeError?e.message:'Invalid dimensional battle action');}
}
