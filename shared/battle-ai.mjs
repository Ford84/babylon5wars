import {darkMatterViewUnit} from './dark-matter-battle.mjs';
// Only this restricted observation crosses into the production policy.
// Do not pass the authoritative state, hidden orders, enemy trials, or
// research-policy hooks into a production AI decision.
export const AI_LIMITS=Object.freeze({actionsPerCompletion:500,candidatesPerDecision:64,searchDepth:3});
export function aiObservation(state,actorId,ship,actionType){
 const visible=[];
 for(const raw of state.ships){
  if(raw.owner_id===actorId)continue;
  const unit=darkMatterViewUnit(state,actorId,raw);
  if(!unit)continue;
  if(unit.contactOnly){visible.push({id:unit.id,q:unit.q,r:unit.r,contactOnly:true,contactType:unit.contactType,contactAge:unit.contactAge,contactCurrent:unit.contactCurrent});continue;}
  visible.push({id:unit.id,ownerId:unit.owner_id,q:unit.q,r:unit.r,facing:unit.facing,speed:unit.speed,libraryId:unit.public_state?.libraryId,withdrawn:!!unit.withdrawn});
 }
 const ownShip=ship?.owner_id===actorId?structuredClone(ship):null;
 return {actorId,turn:state.turn,phase:state.phase,mapPreset:state.mapPreset,mapEnvironment:state.mapEnvironment,actionType,ownShip,enemies:visible};
}
// Stage 1: no voluntary manoeuvres, attacks or tactical overrides.
// Later stages can return a validated command using the observation above.
export function decideBasicAI(observation){
 return {command:null,reason:'stage-1-passive-baseline'};
}
