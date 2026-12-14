import {reverseEntranceProjection} from './jump-direction.mjs';
import {arrivalBlocked} from './jump-reinforcements.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {currentMover} from './vorchan-operations.mjs';
// Restricted operational FO8 coordinator. Reuses the original local battle
// reducer, not a parallel movement/weapon/damage engine. Private research
// snapshots only until Worker admission and all alternate routes are audited.
import {createBattle,executeBattle,requiredActors,battleView,releaseDimensionalLocalClosure} from './automated-battle.mjs';
import {createDimensionalScenario,dimensionalView,announceDimensionalTransition,beginDimensionalMovement,recordDimensionalUnitSnapshot,completeDimensionalBoard,beginDimensionalClosure,resolveDimensionalClosure,finishDimensionalTurn} from './dimensional-combat.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';
import {dimensionalHullAdmission,dimensionalPurchaseAdmission,dimensionalDriveProfile} from './first-one-release-policy.mjs';
import {jumpAvailability,closePoint} from './jump-operations.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {rollDie} from './dice.mjs';
import {vortexLocationScatter} from './vortex-scatter.mjs';
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const clone=x=>structuredClone(x);
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const options={simultaneousDimensions:true,crossDimensionalSensors:true,hyperspaceReserves:true,concealJumpPointOrigins:true,advancedDriveNoScatter:true};
const ownersAt=(s,b)=>{
 const actors=requiredActors(b),ownShips=b.ships.filter(u=>live(u,b.turn)||actors.includes(u.owner_id));
 // Escape survivors remain legitimate local actors even after the carrier is
 // destroyed. A dead or departed ship grants no remote observation by itself.
 return new Set([...ownShips,...(b.shuttles??[]).filter(c=>c.status==='deployed'),...(b.fighterFlights??[]).filter(c=>c.status==='deployed'&&c.fighters.some(f=>!f.destroyed&&!f.droppedOut))].map(u=>u.owner_id));
};
const boardBy=(s,id)=>s.boards.find(b=>b.locationId===id);
const locBy=(s,id)=>s.topology.locations.find(l=>l.id===id);
const shipBy=(s,id)=>s.boards.flatMap(b=>b.battle.ships).find(u=>u.id===id);
const moves=(u)=>{const m=trial(u).movement?.state;return {q:u.q,r:u.r,facing:u.facing,speed:u.speed,motionFacing:m?.motionFacing??u.facing,rolled:!!m?.rolled}};
function localBattle(template,loc,ships,shuttles=[],fighters=[]){
 const b=clone(template);Object.assign(b,{ships,shuttles,fighterFlights:fighters,dimensionalBoard:true,mapEnvironment:loc.dimension,scenario:{...b.scenario,terrainType:loc.dimension==='hyperspace'?'hyperspace':'clear-space'},journal:[],approaches:{},jumpPoints:[],arrivalVortices:[],lastHexEntry:{},locks:{},unitPhaseLocks:{}});
 return b;
}
export function createOperationalDimensionalBattle(rows,players,{reserveIds=[],mapPreset='standard',maximumLocations=16,simultaneous=true,agreement=[],initialDie=rollDie}={}){
 const owners=players.map(p=>p.user_id);
 check(Array.isArray(agreement)&&agreement.length===2&&owners.every(o=>agreement.includes(o)),'Both owners must agree to dimensional rules');
 check(Array.isArray(reserveIds)&&new Set(reserveIds).size===reserveIds.length&&reserveIds.every(id=>rows.some(r=>r.id===id)),'Invalid reserve ship selection');
 check(simultaneous||!reserveIds.length,'Refuge mode cannot use hidden reserve maps');
 for(const row of rows){
  const t=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial,h=hullProfile(t?.libraryId);
  const admission=dimensionalHullAdmission(h);check(admission.allowed,'Dimensional hull unavailable: '+admission.reasons.join('; '));
  check(dimensionalPurchaseAdmission(t,h),'Only reviewed aboard Heavy Fighter complements; no unsupported specialist purchases');
 }
 const base=createBattle(rows,players,mapPreset,{operations:true,combatFlow:'guided',interactiveDice:false,initialDie});
 check(base.fighterFlights.every(x=>x.status==='aboard'&&x.flightType==='vorlon-heavy-fighter-v2-2e-sf')&&base.shuttles.every(x=>x.status==='aboard'),'Dimensional trial requires reviewed carried craft');
 const units=base.ships.map(u=>({id:u.id,ownerId:u.owner_id,hullId:trial(u).libraryId,...moves(u),reserve:reserveIds.includes(u.id)}));
 const topology=createDimensionalScenario({owners,units,mapPreset,simultaneous,maximumLocations,options:{...options,simultaneousDimensions:simultaneous,hyperspaceReserves:simultaneous}},hullProfile);
 const template=localBattle(base,{dimension:'normal-space'},[]);
 const boards=topology.locations.map(loc=>{const ids=new Set(topology.units.filter(u=>u.locationId===loc.id).map(u=>u.id));return {locationId:loc.id,battle:localBattle(template,loc,base.ships.filter(x=>ids.has(x.id)),base.shuttles.filter(x=>ids.has(x.carrierId)),base.fighterFlights.filter(x=>ids.has(x.carrierId)))};});
 return {schema:1,kind:'operational-dimensional-research',turn:1,status:'active',owners,topology,boards,template,journal:[]};
}
function verifyRoot(s){check(s?.kind==='operational-dimensional-research'&&s.status==='active'&&s.topology.turn===s.turn,'Dimensional battle unavailable');}
function activeBoard(s,b){return b.battle.status==='active'&&b.battle.turn===s.turn&&!b.battle.dimensionalClosureReady&&!b.battle.dimensionalTurnReady;}
function appendLocal(s,b,next){for(const e of next.journal??[])s.journal.push({...e,locationId:b.locationId});next.journal=[];b.battle=next;}
function safeCommand(board,owner,command){
 check(command&&typeof command.type==='string','Invalid local battle command');
 check(command.reverse===undefined||command.reverse===false||command.type==='jump'&&command.open===true&&command.reverse===true,'Invalid reverse formation order');
 check(command.reverseEntrance===undefined||command.reverse===true,'Reverse entrance requires a reverse formation order');
 check(command.enterPointId===undefined,'Use the explicit linked vortex entry choice');
 if(command.type==='enter-jump'){const u=currentMover(board);check(u?.private_state?.trial&&u.owner_id===owner&&board.jumpPoints.some(p=>p.id===command.pointId&&p.linkedProjection),'Only a linked entrance may be entered in this dimensional trial');}
 check(!['pod-attach','grapple-attach','grapple-transfer','crash-attach'].includes(command.type),'Specialist movement or boarding is not released in this dimensional trial');
 if(command.type==='tractor-orders')check(Object.keys(command).every(k=>['type','shipId','attach','release','consent'].includes(k))&&['attach','release','consent'].every(k=>command[k]===undefined||Array.isArray(command[k])&&!command[k].length),'No tractor links in dimensional trial');
 if(command.type==='hangar')check(Object.keys(command).every(k=>['type','shipId','loss','launch','recover','launchFighters','launchFighterSlots','recoverFighters','rejoinFlights','recombineFlights','collectOnLaunch','recoveryBays','replacePilots','reloadAmmo'].includes(k)),'Dimensional local craft operations only; specialist transfers remain unavailable');
 if(command.type==='vortex')check(command.maintain===false,'Dimensional trial closes all transition points');
}
function confirmed(s,u,order){
 const b=boardBy(s,order.sourceId)?.battle,x=b?.ships.find(v=>v.id===u.id),h=x&&hullProfile(trial(x).libraryId);
 const point=b?.jumpPoints.find(p=>p.shipId===u.id&&p.openedTurn===s.turn&&p.status!=='closed');
 if(!x||!point||!live(x,s.turn)||point.forcedClose)return false;
 const e=effectiveCondition(trial(x),s.turn),engine=h.scs.systems.find(z=>z.kind==='jump-engine');
 return !!engine&&!e.powerOff&&!e.destroyedSystems.includes(engine.id)&&!trial(x).powerAllocation?.deactivated?.includes(engine.id);
}
function transferShip(s,b,u,oldLocation,newLocation){
 const source=b.battle,x=source.ships.find(v=>v.id===u.id);check(x,'Missing transfer ship');
 const targetBoard=boardBy(s,newLocation),destination=targetBoard.battle;
 const carried=source.shuttles.filter(c=>c.carrierId===x.id&&c.status==='aboard'),fighters=source.fighterFlights.filter(f=>f.carrierId===x.id&&f.status==='aboard');
 source.ships=source.ships.filter(v=>v.id!==x.id);source.shuttles=source.shuttles.filter(c=>!carried.some(z=>z.id===c.id));source.fighterFlights=source.fighterFlights.filter(f=>!fighters.some(z=>z.id===f.id));
 Object.assign(x,{q:u.q,r:u.r,facing:u.facing,speed:u.speed});delete destination.lastHexEntry?.[x.id];delete destination.lastJumpEntry?.[x.id];const t=trial(x);
 if(t.movement?.state)Object.assign(t.movement.state,{q:u.q,r:u.r,facing:u.facing,motionFacing:u.motionFacing,speed:u.speed,rolled:u.rolled,remaining:0});
 if(u.arrivalScatter)t.dimensionalArrivalPenalty={turn:u.arrivalScatter.turn,penalty:u.arrivalScatter.penalty};else delete t.dimensionalArrivalPenalty;
 x.private_state.trial=projectTrial(t,s.turn);
 destination.arrivalVortices=(destination.arrivalVortices??[]).filter(p=>p.arrivedTurn>=s.turn-1);
 destination.arrivalVortices.push({id:'arrival:'+s.turn+':'+x.id,kind:'jump-point',shipId:x.id,label:'Arrival Vortex',q:u.q,r:u.r,facing:u.facing,status:'open',vortexRole:'exit',visualOnly:true,arrivalComplete:true,arrivedTurn:s.turn});
 destination.ships.push(x);for(const c of carried)destination.shuttles.push({...c,q:u.q,r:u.r,facing:u.facing,motionFacing:u.motionFacing,speed:u.speed});
 for(const f of fighters)destination.fighterFlights.push({...f,q:u.q,r:u.r,facing:u.facing,motionFacing:u.motionFacing,speed:u.speed});
}
function closeFormationPoints(s,b){
 for(const p of b.battle.jumpPoints)if(p.status!=='closed'&&p.openedTurn===s.turn&&!p.reverse&&!p.linkedProjection){closePoint(b.battle,p);}
 for(const e of b.battle.journal??[])s.journal.push({...e,locationId:b.locationId});b.battle.journal=[];
}
// The paired mouth is a projection, not an independent engine. Only the
// coordinator knows both location IDs; remote map views contain opaque IDs.
function prepareReversePair(s,b,owner,ship,command){
 const target=command.reverseEntrance;
 check(s.topology.simultaneous&&b.battle.mapEnvironment==='hyperspace'&&target&&command.transition===undefined,'Reverse formation requires a known normal-space board');
 const known=operationalDimensionalView(s,owner).locations.find(l=>l.id===target.locationId&&l.dimension==='normal-space'&&(l.local||l.scan)&&l.contacts.length);
 const dest=known&&boardBy(s,known.id);
 check(dest&&dest.battle.status==='active'&&dest.battle.turn===s.turn&&boardContains(MAP_PRESETS[dest.battle.mapPreset],target)&&Number.isInteger(target.facing)&&target.facing>=0&&target.facing<6&&!arrivalBlocked(dest.battle,target),'Invalid or blocked reverse entrance');
 // Existing admission is limited to reviewed Vorlon advanced drives, whose
 // agreed supplementary rule allows exact placement. No arbitrary peer map.
 check(dimensionalDriveProfile(hullProfile(trial(ship).libraryId)).type==='advanced'&&s.topology.options.advancedDriveNoScatter,'Reverse pairing requires the reviewed advanced-drive trial');
 check(s.boards.every(x=>x.battle.ships.every(u=>!hullProfile(trial(u).libraryId)?.weaponMounts?.some(m=>m.weaponId==='vortex-disruptor'))),'Cross-board disruptor combat is not released');
 return {dest,geometry:{q:target.q,r:target.r,facing:target.facing}};
}
function registerReversePair(s,b,ship,prepared){
 const point=b.battle.jumpPoints.find(p=>p.shipId===ship.id&&p.openedTurn===s.turn&&p.reverse);
 if(!point||point.status==='closed')return;
 s.reverseLinkSerial=(s.reverseLinkSerial??0)+1;const id='reverse-entrance-'+s.reverseLinkSerial;
 const entrance=reverseEntranceProjection(point,prepared.geometry);
 Object.assign(entrance,{id,shipId:id,label:'Reverse Jump Entrance',owner_id:ship.owner_id});delete entrance.generatorLabel;
 // Keep the destination identity and generator private in the root state.
 prepared.dest.battle.jumpPoints.push(entrance);(s.reverseLinks??=[]).push({id,generatorId:ship.id,pointId:point.id,sourceId:prepared.dest.locationId,destinationId:b.locationId,openedTurn:s.turn,activeTurn:point.activeTurn});
 s.journal.push({turn:s.turn,phase:'jump_formation',type:'reverse_entrance_formed',locationId:prepared.dest.locationId,pointId:id});
}
function linkedTransitIds(s){return new Set(s.boards.flatMap(b=>(b.battle.linkedJumpTransits??[]).filter(t=>t.turn===s.turn).map(t=>t.unitId)));}
function settleReverseLinks(s,top){
 for(const link of s.reverseLinks??[]){
  const src=boardBy(s,link.sourceId)?.battle,dst=boardBy(s,link.destinationId)?.battle,p=dst?.jumpPoints.find(p=>p.id===link.pointId),entrance=src?.jumpPoints.find(p=>p.id===link.id);
  if(!entrance||!p)continue;
  if(link.openedTurn===s.turn){
   if(p.status==='open'&&!p.forcedClose&&!p.disrupted){entrance.status='open';entrance.activeTurn=p.activeTurn;}else {entrance.status='closed';entrance.closeReason='Generator Failed Formation';}
   continue;
  }
  if(link.activeTurn!==s.turn)continue;
  for(const transit of (src.linkedJumpTransits??[]).filter(t=>t.pointId===link.id&&t.turn===s.turn)){
   const x=src.ships.find(u=>u.id===transit.unitId),u=top.units.find(u=>u.id===transit.unitId);
   if(!x||!u||!x.withdrawn||effectiveCondition(trial(x),s.turn).shipDestroyed){if(u)u.active=false;continue;}
   // The trial admits no disruptor-equipped hulls. An ordinary generator
   // failure collapses at closure, but previously entered ships emerge.
   const m=moves(x);Object.assign(u,{q:p.q,r:p.r,facing:p.facing,motionFacing:(p.facing+m.motionFacing-m.facing+6)%6,speed:m.speed,rolled:m.rolled,locationId:link.destinationId,active:true,disengaged:false});
   delete u.arrivalScatter;delete u.escapedTo;delete x.withdrawn;delete x.escaped;delete x.escapedTo;
   s.journal.push({turn:s.turn,phase:'vortex_closure',type:'reverse_entrance_transit_completed',unitId:u.id,locationId:link.destinationId,pointId:link.id});
  }
  entrance.status='closed';entrance.closedTurn=s.turn;entrance.closeReason='Linked Vortex Closed';
  closePoint(dst,p,'Linked Vortex Closed');
 }
 s.reverseLinks=(s.reverseLinks??[]).filter(l=>l.activeTurn>s.turn&&boardBy(s,l.sourceId)?.battle.jumpPoints.some(p=>p.id===l.id&&p.status!=='closed'));
 for(const b of s.boards)b.battle.linkedJumpTransits=(b.battle.linkedJumpTransits??[]).filter(t=>t.turn>s.turn);
}
function reachClosure(s,die){
 if(s.topology.phase!=='jump_formation'||!s.boards.every(b=>b.battle.status==='finished'||b.battle.dimensionalClosureReady))return;
 let top=beginDimensionalMovement(s.topology);const linked=linkedTransitIds(s);
 for(const u of top.units.filter(u=>u.active&&!u.disengaged)){
  const x=shipBy(s,u.id);check(x,'Missing local dimensional ship');
  const active=live(x,s.turn)||linked.has(u.id)&&!effectiveCondition(trial(x),s.turn).shipDestroyed;
  // Withdrawn/off-board units retain their last valid map hex in the
  // topology and are no longer available for transfer.
  top=recordDimensionalUnitSnapshot(top,u.id,active?{...moves(x),active:true}:{q:u.q,r:u.r,facing:u.facing,motionFacing:u.motionFacing,speed:u.speed,rolled:u.rolled,active:false});
 }
 for(const b of top.boardCompletion)top=completeDimensionalBoard(top,b.locationId,()=>true);
 top=beginDimensionalClosure(top);
 const old=new Map(top.units.map(u=>[u.id,u.locationId]));
 const previousJournal=top.journal.length;
 top=resolveDimensionalClosure(top,{resolveProfile:hullProfile,confirmDrive:(u,o)=>confirmed(s,u,o),scatter:({unit,order,arrival,mapPreset})=>{
  const x=shipBy(s,unit.id),h=hullProfile(unit.hullId),dest=boardBy(s,order.destinationId)?.battle;
  const sensorRating=effectiveCondition(trial(x),s.turn).sensorStrength;
  const elint=dest?.ships.some(v=>v.owner_id===unit.ownerId&&live(v,s.turn)&&hullProfile(trial(v).libraryId)?.elint);
  return vortexLocationScatter({arrival,mapPreset,sensorRating,advancedRace:isFirstOneTechnology(h),friendlyElint:!!elint,context:{actorId:unit.ownerId,unitId:unit.id}},die);
 }});
 settleReverseLinks(s,top);
 for(const b of s.boards)closeFormationPoints(s,b);
 // New locations have never hosted combat. Start them sealed at the same
 // closure barrier, with fresh local transients and no copied enemy state.
 for(const loc of top.locations)if(!boardBy(s,loc.id)){
  const b=localBattle(s.template,loc,[]);Object.assign(b,{turn:s.turn,phase:'vortex_closure',dimensionalClosureReady:true});
  s.boards.push({locationId:loc.id,battle:b});
 }
 for(const u of top.units.filter(u=>u.active)){
  const before=old.get(u.id),from=boardBy(s,before);
  if(u.disengaged){const x=from.battle.ships.find(v=>v.id===u.id);x.withdrawn=true;x.escaped=true;x.escapedTo=u.escapedTo;for(const craft of [...from.battle.shuttles,...from.battle.fighterFlights].filter(c=>c.carrierId===x.id&&c.status==='aboard')){craft.status='escaped';craft.escapedTo=u.escapedTo;}}
  else if(before!==u.locationId)transferShip(s,from,u,before,u.locationId);
 }
 s.topology=top;s.journal.push(...top.journal.slice(previousJournal));s.topology.journal=[];
 for(const b of s.boards){
  const battle=b.battle,hasLive=battle.ships.some(u=>live(u,s.turn));
  if(!hasLive){battle.status='finished';delete battle.dimensionalClosureReady;continue;}
  if(battle.status==='finished')Object.assign(battle,{status:'active',winner:null,phase:'vortex_closure',turn:s.turn,dimensionalClosureReady:true});
  appendLocal(s,b,releaseDimensionalLocalClosure(battle,die));
 }
}
function endGlobalTurn(s){
 if(s.topology.phase!=='adjust'||!s.boards.every(b=>b.battle.status==='finished'||b.battle.dimensionalTurnReady))return;
 for(const u of s.topology.units){const ship=shipBy(s,u.id);if(u.active&&!u.disengaged&&ship&&!live(ship,s.turn))u.active=false;}
 s.topology=finishDimensionalTurn(s.topology);s.journal.push(...s.topology.journal);s.topology.journal=[];
 s.turn=s.topology.turn;s.status=s.topology.status;s.winner=s.topology.winner??null;
 if(s.status==='active')for(const b of s.boards)delete b.battle.dimensionalTurnReady;
}
export function executeOperationalDimensionalCommand(state,ownerId,locationId,command,die=rollDie){
 verifyRoot(state);check(state.owners.includes(ownerId),'Unknown dimensional player');
 const s=clone(state);s.journal=[];const b=boardBy(s,locationId);
 // Unknown and non-owned boards have identical rejection; never reveal SFA.
 check(b&&activeBoard(s,b)&&ownersAt(s,b.battle).has(ownerId)&&requiredActors(b.battle).includes(ownerId),'No available action on this local map');
 safeCommand(b.battle,ownerId,command);
 const local=clone(command);let reversePair=null;const ship=command.shipId?b.battle.ships.find(x=>x.id===command.shipId&&x.owner_id===ownerId):b.battle.ships.find(x=>x.owner_id===ownerId&&!b.battle.unitPhaseLocks?.[x.id]&&live(x,s.turn));
 if(command.type==='jump'&&command.open===true){
  check(ship&&b.battle.phase==='jump_formation'&&(command.transition||command.reverse===true),'Announce dimensional destination with jump point formation');
  const h=hullProfile(trial(ship).libraryId),drive=dimensionalDriveProfile(h);
  check(drive.operational,'Drive is not released for dimensional combat');
  if(command.transition?.mode==='proximity')check(operationalDimensionalView(s,ownerId).locations.some(l=>l.id===command.transition.locationId&&(l.local||l.scan)&&l.contacts.length),'Destination is not a known local location');
  check(jumpAvailability(b.battle,ship).ready,'Jump drive unavailable');
  check(![...b.battle.shuttles,...b.battle.fighterFlights].some(c=>c.carrierId===ship.id&&c.status==='deployed')&&!trial(ship).autonomousShuttleOperation&&!trial(ship).fighterHangarOperations?.length,'Recover deployed craft and complete pending hangar operations before dimensional transition');
  // The ordinary jump command performs cost, risk and local geometry checks.
  if(command.reverse===true){reversePair=prepareReversePair(s,b,ownerId,ship,command);b.battle.linkedReverseFormation=true;delete local.reverseEntrance;}
  else {s.topology=announceDimensionalTransition(s.topology,ownerId,ship.id,command.transition,{resolveProfile:hullProfile,authoriseDrive:()=>({ready:true,type:drive.type})});trial(ship).dimensionalTransitionTurn=s.turn;delete local.transition;}
 }else check(command.transition===undefined,'Dimensional destination only during jump formation');
 if(command.type==='fire'&&ship&&s.topology.pending.some(o=>o.unitId===ship.id))check(!command.fire?.shots?.length&&!command.fire?.vorlonOrders?.length,'A departing non-Traveller ship cannot fire on departure turn');
 appendLocal(s,b,executeBattle(b.battle,ownerId,local,die));
 delete b.battle.linkedReverseFormation;if(reversePair)registerReversePair(s,b,ship,reversePair);
 reachClosure(s,die);endGlobalTurn(s);return s;
}
export function operationalDimensionalView(s,ownerId,locationId=null){
 check(s.owners.includes(ownerId),'Unknown dimensional player');
 const scanState=clone(s.topology);for(const u of scanState.units){const ship=shipBy(s,u.id);if(u.active&&!u.disengaged&&ship){if(!live(ship,s.turn))u.active=false;else Object.assign(u,moves(ship));}}
 const topology=dimensionalView(scanState,ownerId,hullProfile,{sensorOperational:u=>{const ship=shipBy(s,u.id);if(!ship)return false;const condition=effectiveCondition(trial(ship),s.turn);return !condition.powerOff&&condition.sensorStrength>0;}});
 const available=s.boards.filter(b=>ownersAt(s,b.battle).has(ownerId));
 // Local escape/critical actors may need to finish an authorised choice even
 // after their last operational ship is lost. Expose that board only to them.
 for(const b of available){const known=topology.locations.find(l=>l.id===b.locationId);if(known){known.local=true;known.scan=false;}else{const l=locBy(s,b.locationId);topology.locations.push({id:l.id,dimension:l.dimension,mapPreset:l.mapPreset,local:true,scan:false,contacts:[]});}}
 const selected=locationId===null?available[0]:available.find(b=>b.locationId===locationId);
 // Only a live friendly unit grants the ordinary local battle projection.
 const local=selected?{locationId:selected.locationId,turn:selected.battle.turn,phaseId:selected.battle.phase,environment:locBy(s,selected.locationId).dimension,waiting:!activeBoard(s,selected),...battleView(selected.battle,ownerId)}:null;
 if(local)local.arrivalVortices=(selected.battle.arrivalVortices??[]).filter(p=>p.arrivedTurn>=s.turn-1&&local.ships.some(u=>u.id===p.shipId&&!u.contactOnly)).map(p=>({...p}));
 return {...topology,status:s.status,turn:s.turn,winner:s.winner??null,local,actionLocations:available.filter(b=>activeBoard(s,b)&&requiredActors(b.battle).includes(ownerId)).map(b=>b.locationId)};
}
