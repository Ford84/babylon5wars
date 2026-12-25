import {npcHostile,npcRelationship,npcMissionGoal} from './battle-ai-scenario.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {survivingFighter} from './fighter-support.mjs';
import {darkMatterViewUnit} from './dark-matter-battle.mjs';
import {chameleonCombatTarget} from './chameleon-combat.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {hullProfile} from './hull-registry.mjs';
import {physicalMountArc} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
// Only restricted observations cross into the production policy.
export const AI_LIMITS=Object.freeze({actionsPerCompletion:500,candidatesPerDecision:64,searchDepth:3});
export const TARGET_SWITCH_MARGIN=8;
export function aiObservation(state,actorId,ship,actionType){
 const visible=[],friendlyPositions=[],diplomacy=state.scenario?.npcScenario,nonHostilePositions=[];
 const revealedEW=['ew_disruption','jump_formation','movement','collision_resolution','weapon_movement','close_combat_ew','enormous_ew','combat_pivot','fighter_orders','fire_commit','fire_resolution'].includes(state.phase);
 for(const raw of state.ships){
  if(raw.owner_id===actorId){friendlyPositions.push({id:raw.id,q:raw.q,r:raw.r,libraryId:raw.public_state?.libraryId,withdrawn:!!raw.withdrawn,destroyed:!!effectiveCondition(raw.private_state.trial,state.turn).shipDestroyed});continue;}
  const contact=darkMatterViewUnit(state,actorId,raw);
  const unit=contact&&!contact.contactOnly?chameleonCombatTarget(contact):contact;
  if(!unit)continue;
  if(unit.contactOnly){if(diplomacy&&!npcHostile(diplomacy,actorId,raw.owner_id))continue;visible.push({id:unit.id,q:unit.q,r:unit.r,contactOnly:true,contactType:unit.contactType,contactAge:unit.contactAge,contactCurrent:unit.contactCurrent});continue;}
  if(diplomacy&&!npcHostile(diplomacy,actorId,unit.owner_id)){
   const position={id:unit.id,q:unit.q,r:unit.r,libraryId:unit.public_state?.libraryId,withdrawn:!!unit.withdrawn,destroyed:!!unit.destroyed||!!unit.public_state?.condition?.shipDestroyed||!!(unit.private_state?.trial&&effectiveCondition(unit.private_state.trial,state.turn).shipDestroyed)};
   friendlyPositions.push(position);nonHostilePositions.push({...position,ownerId:unit.owner_id,relationship:npcRelationship(diplomacy,actorId,unit.owner_id)});continue;
  }
  const t=unit.private_state?.trial,condition=t?effectiveCondition(t,state.turn):null,hull=hullProfile(unit.public_state?.libraryId);
  const mounts=hull?.weaponMounts??[],destroyed=new Set(condition?.destroyedSystems??[]);
  // These are public ship-condition facts, not power orders or readiness.
  const damagedMounts=mounts.filter(m=>destroyed.has(m.id)).length;
  const damageFraction=mounts.length?damagedMounts/mounts.length:0;
  const speed=unit.speed??0;
  const travelFacing=speed===0?null:movementHeading({facing:unit.facing,motionFacing:t?.movement?.state?.motionFacing,speed});
  visible.push({id:unit.id,ownerId:unit.owner_id,q:unit.q,r:unit.r,facing:unit.facing,speed,travelFacing,movementPending:state.phase==='movement'&&!(state.operations?state.unitLocks?.[unit.id]:state.locks?.[unit.owner_id]),libraryId:unit.public_state?.libraryId,withdrawn:!!unit.withdrawn,destroyed:!!condition?.shipDestroyed||!!unit.destroyed||!!unit.public_state?.condition?.shipDestroyed,damageFraction,rolled:!!t?.movement?.state?.rolled,...(revealedEW&&t?.ewAllocation?.turn===state.turn?{defensiveEW:t.ewAllocation.defensive??0}:{})});
 }
 // Only deployed, identified fighters; no ammunition, planned movement,
 // unrevealed orders or private psychic state cross the observation boundary.
 const fighters=[],friendlyFighters=[];
 for(const raw of state.fighterFlights??[]){
  if(raw.status!=='deployed')continue;
  const u=darkMatterViewUnit(state,actorId,raw);
  if(!u||u.contactOnly||!u.owner_id)continue;
  const d=fighterFlightData(u.flightType);
  if(!u.fighters.some(x=>survivingFighter(x,d)))continue;
  const view={id:u.id,kind:'fighter-flight',flightType:u.flightType,owner_id:u.owner_id,status:'deployed',q:u.q,r:u.r,facing:u.facing,speed:u.speed??0,vorlonPetalsOpen:u.vorlonPetalsOpen===true,jinking:u.jinking??0,flightCriticals:structuredClone(u.flightCriticals??{}),fighters:u.fighters.map(({slot,damage,destroyed,droppedOut,pilot})=>({slot,damage,destroyed,droppedOut,pilot}))};
  if(u.owner_id===actorId)friendlyFighters.push(view);else if(!diplomacy||npcHostile(diplomacy,actorId,u.owner_id))fighters.push(view);
 }
 const ownShip=ship?.owner_id===actorId?structuredClone(ship):null;
 if(ownShip)ownShip.sameHexPrevious=Object.fromEntries(visible.filter(e=>!e.contactOnly&&state.approaches?.[ownShip.id]?.[e.id]).map(e=>[e.id,structuredClone(state.approaches[ownShip.id][e.id])]));
 const ownBallistics=ownShip?(state.ballisticSalvos??[]).filter(a=>a.sourceId===ownShip.id&&a.ownerId===actorId&&a.turn===state.turn&&!a.proximity&&!a.cancelled&&!a.resolved).map(a=>({targetId:a.targetId,count:a.count,origin:{...a.origin},maximumTravelRange:a.maximumTravelRange,missileType:a.missileType})):[];
 const fleetPressure=Object.create(null);
 const add=(targetId,n)=>{if(typeof targetId==='string'&&Number.isFinite(n))fleetPressure[targetId]=(fleetPressure[targetId]??0)+n;};
 const ownIds=new Set(state.ships.filter(x=>x.owner_id===actorId&&x.id!==ownShip?.id&&!x.withdrawn&&!effectiveCondition(x.private_state.trial,state.turn).shipDestroyed).map(x=>x.id));
 for(const id of ownIds)add(state.aiTargets?.[id],1);
 for(const a of [...(state.ballisticSalvos??[]),...(Array.isArray(state.ballisticOrders)?state.ballisticOrders:[]).flatMap(x=>x.salvos??[])])if(a.ownerId===actorId&&a.sourceId!==ownShip?.id&&a.turn===state.turn&&!a.cancelled&&!a.resolved&&!a.proximity)add(a.targetId,a.count);
 for(const d of (state.declarations??[]).filter(d=>d.playerId===actorId))for(const shot of d.fire?.shots??[])if(ownIds.has(shot.shipId)&&shot.role==='offensive')add(shot.targetId,1);
 const previousTargetId=ownShip?state.aiTargets?.[ownShip.id]??null:null;
 return {actorId,turn:state.turn,phase:state.phase,mapPreset:state.mapPreset,mapEnvironment:state.mapEnvironment,actionType,terrainType:state.scenario?.terrainType??'clear-space',ownShip,ownBallistics,fleetPressure:{...fleetPressure},enemies:visible,friendlyPositions,enemyFighters:fighters,friendlyFighters,previousTargetId,...(diplomacy?{nonHostilePositions,missionGoal:npcMissionGoal(diplomacy,actorId,ownShip,friendlyPositions,state.npcObjectiveStatus??[])}: {})};
}
function eligibleTarget(o,e){return e&&e.ownerId&&e.ownerId!==o.actorId&&!e.contactOnly&&!e.withdrawn&&!e.destroyed&&Number.isInteger(e.q)&&Number.isInteger(e.r)&&typeof e.id==='string';}
function projectedDistance(ship,enemy){
 if(!Number.isInteger(enemy.travelFacing)||enemy.travelFacing<0||enemy.travelFacing>5)return hexDistance(ship,enemy);
 let position={q:enemy.q,r:enemy.r};
 // A short projection of visible current motion, not enemy orders.
 for(let i=0;i<Math.min(3,Math.abs(enemy.speed??0));i++)position=advanceHex(position,enemy.travelFacing);
 return hexDistance(ship,position);
}
export function rankAITargets(observation){
 const ship=observation.ownShip;if(!ship||ship.withdrawn)return [];
 const trial=ship.private_state?.trial,hull=hullProfile(trial?.libraryId??ship.public_state?.libraryId);
 const disabled=new Set(trial?effectiveCondition(trial,observation.turn).destroyedSystems:[]);
 const mounts=(hull?.weaponMounts??[]).filter(m=>!disabled.has(m.id)&&m.arc?.verified);
 // Bound the search deterministically: nearest visible enemies first.
 const candidates=observation.enemies.filter(e=>eligibleTarget(observation,e)).map(enemy=>({enemy,distance:hexDistance(ship,enemy)})).sort((a,b)=>a.distance-b.distance||a.enemy.id.localeCompare(b.enemy.id)).slice(0,AI_LIMITS.candidatesPerDecision);
 return candidates.map(({enemy,distance})=>{
  const targetHull=hullProfile(enemy.libraryId);
  const arcFraction=mounts.length&&Number.isInteger(ship.facing)?mounts.filter(m=>physicalMountArc({shooter:ship,target:enemy,arc:m.arc}).allowed).length/mounts.length:0;
  const threat=Math.min(10,(targetHull?.combatPoints??0)/200);
  const vulnerability=6*Math.max(0,Math.min(1,enemy.damageFraction??0));
  const retreat=Math.max(-3,Math.min(3,projectedDistance(ship,enemy)-distance));
  // Integer-ish heuristic scores, not a rules modifier or damage prediction.
  const pressure=observation.fleetPressure?.[enemy.id]??0;
  const coordination=Math.min(5,pressure*2)-Math.min(18,Math.max(0,pressure-3)*(1+2*(enemy.damageFraction??0)));
  // Coordinate with our own live salvos, without pursuing targets outside their travel envelope.
  const committed=(observation.ownBallistics??[]).filter(a=>a.targetId===enemy.id&&a.origin&&(!Number.isFinite(a.maximumTravelRange)||hexDistance(a.origin,enemy)<=a.maximumTravelRange)).reduce((n,a)=>n+Math.max(0,a.count??0),0);
  const ballisticCoordination=Math.min(8,committed*2);
  const score=100-4*distance+12*arcFraction+threat+vulnerability-retreat+coordination+ballisticCoordination;
  return {targetId:enemy.id,score,distance,arcFraction,threat,vulnerability,retreat,ballisticCoordination};
 }).sort((a,b)=>b.score-a.score||a.distance-b.distance||a.targetId.localeCompare(b.targetId));
}
export function selectAITarget(observation){
 const ranked=rankAITargets(observation),best=ranked[0],previous=ranked.find(x=>x.targetId===observation.previousTargetId);
 if(!best)return {targetId:null,reason:'no-visible-live-target'};
 if(previous&&previous.targetId!==best.targetId&&best.score-previous.score<TARGET_SWITCH_MARGIN)return {targetId:previous.targetId,reason:'retain-target'};
 return {targetId:best.targetId,reason:previous?.targetId===best.targetId?'retain-target':'select-target'};
}
// Target selection remains independent of the Stage 3 combat policy.
export function decideBasicAI(observation){
 return {command:null,...selectAITarget(observation)};
}
