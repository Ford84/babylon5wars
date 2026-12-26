import {jumpCheck} from './jump-operations.mjs';
import {isCapacitorHull,prepareVorlonAllocation,settleVorlonMovement,vorlonJumpCost,payVorlonJump,capacitorCharge} from './vorlon-power.mjs';
// Rules Compendium pp143–144: scheduled arrivals; private dimensional trial
// is a separate coordinator. Reserve ships remain purchased roster units, not
// spawned units or targets. All arrival orders are agreed at setup.
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {jumpPlacementAllowed} from './jump-point-placement.mjs';
import {vortexLocationScatter} from './vortex-scatter.mjs';
import {recordBattleEvent as record} from './battle-state-access.mjs';
import {crewQuality,crewJumpDelay} from './crew-rules.mjs';
import {recordVortexTransit} from './shadow-vortex-battle.mjs';
const assert=(ok,message)=>{if(!ok)throw new RangeError(message);};
const trial=u=>u.private_state.trial;
const hull=u=>hullProfile(trial(u).libraryId);
const live=(u,turn)=>!u.withdrawn&&!effectiveCondition(trial(u),turn).shipDestroyed;
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function arrivalBlocked(s,hex,ignoreId){
 const enormous=s.ships.filter(u=>live(u,s.turn)&&(hull(u)?.class==='enormous'||isStarbase(hull(u))));
 return !jumpPlacementAllowed({bounds:MAP_PRESETS[s.mapPreset],ship:hex,range:0,point:hex,points:(s.jumpPoints??[]).filter(p=>p.id!==ignoreId),hazards:[...(s.scenario?.terrainHazards??[]),...(s.scenario?.planetCracker?.objects??[])],enormous});
}
export function setupJumpReinforcements(s,requested){
 if(requested===undefined)return;
 assert(s.operations&&s.mapEnvironment==='normal-space'&&!s.dimensionalBoard,'Hyperspace reinforcements require a normal-space operations battle');
 assert(!s.scenario?.npcScenario&&!s.scenario?.planetCracker&&!s.scenario?.shadowAutonomousScenario&&!s.scenario?.shadowTelepathyScenario&&!s.scenario?.shadowEnergyCloudScenario&&!s.scenario?.shadowOutpost,'Reinforcements are not released with specialist scenarios');
 assert(Array.isArray(requested)&&requested.length>0&&requested.length<=s.ships.length,'Invalid reinforcement groups');
 const used=new Set(),groups=[];
 for(let [index,o] of requested.entries()){
  const gate=o?.fixedGate===true?s.jumpPoints?.find(p=>p.fixedGate):null;
  if(o?.fixedGate===true)assert(gate&&s.mapPreset==='tirrith_system','Fixed gate arrival requires Tirrith');
  if(gate)o={...o,generatorId:o.shipIds?.[0],q:gate.q,r:gate.r,facing:(gate.facing+3)%6,historical:true};
  assert(o&&Array.isArray(o.shipIds)&&o.shipIds.length&&new Set(o.shipIds).size===o.shipIds.length&&o.shipIds.includes(o.generatorId),'Choose a purchased reinforcement group and its jump generator');
  assert(integer(o.arrivalTurn,2,99)&&integer(o.facing,0,5)&&Number.isInteger(o.q)&&Number.isInteger(o.r)&&boardContains(MAP_PRESETS[s.mapPreset],o),'Invalid reinforcement arrival turn, hex or facing');
  assert(typeof o.historical==='boolean','Choose historical or scattered arrival');
  const ships=o.shipIds.map(id=>s.ships.find(u=>u.id===id)),generator=ships.find(u=>u?.id===o.generatorId);
  assert(generator&&ships.every(u=>u&&u.owner_id===generator.owner_id&&!used.has(u.id)&&!isStarbase(hull(u))&&!isOrbitalSatellite(hull(u))&&!hull(u)?.scenarioOnly&&!trial(u).chameleon),'Reinforcement ships must be distinct mobile purchased ships from one owner');
  if(!gate)assert(hull(generator)?.jumpDelay>0&&hull(generator).scs.systems.some(x=>x.kind==='jump-engine')&&!effectiveCondition(trial(generator),1).shipDestroyed,'Reinforcement generator requires a working jump engine');
  assert(ships.every(u=>integer(u.speed,-10,10)),'Invalid saved reinforcement speed');
  ships.forEach(u=>used.add(u.id));
  if(o.historical)assert(!arrivalBlocked(s,o,gate?.id)&&!groups.some(g=>g.historical&&g.arrivalTurn===o.arrivalTurn&&g.desired.q===o.q&&g.desired.r===o.r),'Historical reinforcement hex must be clear and unique');
  groups.push({id:'reinforcement-'+(index+1),ownerId:generator.owner_id,shipIds:[...o.shipIds],generatorId:o.generatorId,arrivalTurn:o.arrivalTurn,desired:{q:o.q,r:o.r,facing:o.facing},historical:o.historical,status:'reserve',...(gate?{fixedGate:true}:{})});
 }
 const owners=new Set(s.ships.map(u=>u.owner_id));
 assert([...owners].every(owner=>s.ships.some(u=>u.owner_id===owner&&!used.has(u.id))),'Each player must begin with at least one deployed ship');
 s.jumpReinforcements={groups,ships:s.ships.filter(u=>used.has(u.id)),shuttles:(s.shuttles??[]).filter(u=>used.has(u.carrierId)),fighterFlights:(s.fighterFlights??[]).filter(u=>used.has(u.carrierId))};
 s.ships=s.ships.filter(u=>!used.has(u.id));s.shuttles=s.shuttles.filter(u=>!used.has(u.carrierId));s.fighterFlights=s.fighterFlights.filter(u=>!used.has(u.carrierId));
 // Do not duplicate roster or private condition data in the public scenario.
 delete s.scenario.jumpReinforcements;
}
export function reinforcementOwners(s){return [...new Set((s.jumpReinforcements?.groups??[]).filter(g=>['reserve','forming','transit','arrived'].includes(g.status)).map(g=>g.ownerId))];}
export function reinforcementView(s,viewer){
 const r=s.jumpReinforcements;if(!r)return [];
 return r.groups.map(g=>({id:g.id,ownerId:g.ownerId,arrivalTurn:g.arrivalTurn,status:g.status,...(g.ownerId===viewer?{shipIds:g.shipIds,ships:g.shipIds.map(id=>({id,label:r.ships.find(u=>u.id===id)?.label??s.ships.find(u=>u.id===id)?.label??id})),desired:g.desired,generatorId:g.generatorId,historical:g.historical}:{}),...(g.actual?{actual:g.actual}:{}),...(g.losses?{losses:g.losses}:{}),...(g.cancelReason?{cancelReason:g.cancelReason}:{} )}));
}
function scatter(s,g,generator,die){
 const h=hull(generator),e=effectiveCondition(trial(generator),s.turn),friendly=s.ships.filter(u=>u.owner_id===g.ownerId&&live(u,s.turn)),sensorOperational=u=>{const e=effectiveCondition(trial(u),s.turn);return !e.powerOff&&!e.commandDisabled&&e.sensorStrength>0;};
 if(g.historical){assert(!arrivalBlocked(s,g.desired),'Historical reinforcement vortex is blocked');return {...g.desired,motionFacing:g.desired.facing,initiativePenalty:0,scatter:null};}
 return vortexLocationScatter({arrival:g.desired,mapPreset:s.mapPreset,table:'compendium',sensorRating:e.sensorStrength,minbari:/minbari/i.test(h.faction??''),firstOne:isFirstOneTechnology(h),jumpAccelerator:h.jumpAccelerator===true,expertJumpOfficer:h.officers?.includes('expert-jump-officer')===true,nebula:s.scenario?.terrainType==='nebula',friendlyBase:friendly.some(u=>isStarbase(hull(u))&&sensorOperational(u)),friendlyElint:friendly.some(u=>hull(u)?.elint&&sensorOperational(u)),blocked:p=>arrivalBlocked(s,p),context:{actorId:g.ownerId,unitId:generator.id}},die);
}
function cancelArrival(s,g,reason){g.status='cancelled';g.cancelReason=reason;record(s,'reinforcement_cancelled',{pointId:g.id,reason});}
export function prepareReinforcementFormation(s,die){
 const r=s.jumpReinforcements;if(!r||s.reinforcementFormationTurn===s.turn)return;
 // Offboard ships use default normal allocation; no player internal-order UI yet.
 for(const u of r.ships){const t=trial(u),h=hull(u);if(!live(u,s.turn)||!isCapacitorHull(h))continue;if(t.powerAllocation?.turn!==s.turn){const a=prepareVorlonAllocation({hull:h,trial:t,turn:s.turn,condition:effectiveCondition(t,s.turn)});u.private_state.trial={...t,jump:a.jump??t.jump,vorlonPower:a.state,powerAllocation:a.allocation};}}
 // Form on the preceding turn. The group enters at the following formation;
 // no ordinary movement, targeting or weapon declarations occur in transit.
 for(const g of r.groups){
  if(g.status==='reserve'&&g.arrivalTurn===s.turn+1){
   if(g.fixedGate){g.actual={...g.desired,motionFacing:g.desired.facing,initiativePenalty:0,scatter:null};g.status='forming';continue;}
   const generator=r.ships.find(u=>u.id===g.generatorId),t=trial(generator),h=hull(generator),e=effectiveCondition(t,s.turn),engine=h.scs.systems.find(x=>x.kind==='jump-engine');
   if(e.shipDestroyed||e.powerOff||e.destroyedSystems.includes(engine.id)){cancelArrival(s,g,'Generator unavailable');continue;}
   if(isCapacitorHull(h)){const cost=vorlonJumpCost(h,t,s.turn);if(capacitorCharge(t.vorlonPower)<cost||t.powerAllocation.unusedPower<cost){cancelArrival(s,g,'Insufficient jump capacitor power');continue;}Object.assign(t,payVorlonJump(h,t,s.turn));t.powerAllocation={...t.powerAllocation,unusedPower:t.powerAllocation.unusedPower-cost};}
   if(jumpCheck(s,generator,die)?.exploded){cancelArrival(s,g,'Jump engine exploded');continue;}
   let actual;try{actual=scatter(s,g,generator,die);}catch(err){if(err instanceof RangeError&&/Historical reinforcement vortex is blocked|No legal vortex arrival hex/.test(err.message)){cancelArrival(s,g,err.message);continue;}throw err;}
   g.actual=actual;g.status='forming';
   const p={id:g.id,kind:'jump-point',shipId:g.generatorId,owner_id:g.ownerId,label:'Incoming Reinforcement Vortex',q:actual.q,r:actual.r,facing:actual.facing,status:'forming',openedTurn:s.turn,activeTurn:g.arrivalTurn,sourceEnvironment:'hyperspace',destinationEnvironment:'normal-space',generatorEnvironment:'hyperspace',endpointEnvironment:'normal-space',vortexRole:'exit',reinforcementArrival:true};
   s.jumpPoints.push(p);record(s,'reinforcement_vortex_formed',{pointId:p.id,arrivalTurn:g.arrivalTurn,point:{...p},scatter:actual.scatter});
  }else if(g.status==='forming'&&g.arrivalTurn===s.turn){
   const p=s.jumpPoints.find(x=>g.fixedGate?x.fixedGate:x.id===g.id);
   if(!p||p.status!=='open'||p.disrupted){g.status='cancelled';record(s,'reinforcement_cancelled',{pointId:g.id});continue;}
   g.status='transit';
   if(!g.fixedGate)for(const id of g.shipIds){const u=r.ships.find(x=>x.id===id);recordVortexTransit(s,u,p,{arrival:true});}
   record(s,'reinforcement_transit_announced',{pointId:g.id,shipIds:g.shipIds,arrivalTurn:g.arrivalTurn});
  }
 }
 for(const u of r.ships){const t=trial(u),h=hull(u);if(live(u,s.turn)&&isCapacitorHull(h)&&t.powerAllocation?.turn===s.turn&&!Object.hasOwn(t.vorlonPower.payments,'movement-thrust'))u.private_state.trial=settleVorlonMovement(h,t,s.turn);}
 s.reinforcementFormationTurn=s.turn;
}
export function settleReinforcementClosure(s){
 const r=s.jumpReinforcements;if(!r)return;
 for(const g of r.groups){
  const p=s.jumpPoints.find(x=>x.id===g.id);
  if(g.status==='forming'&&g.arrivalTurn===s.turn+1&&p?.status==='forming'){p.status='open';record(s,'jump_point_activated',{pointId:p.id,shipId:p.shipId,activeTurn:p.activeTurn});}
  if(g.status!=='transit'||g.arrivalTurn!==s.turn)continue;
  const survivors=g.shipIds.filter(id=>!effectiveCondition(trial(r.ships.find(u=>u.id===id)),s.turn).shipDestroyed);
  g.losses=g.shipIds.filter(id=>!survivors.includes(id));g.survivors=survivors;g.status=survivors.length?'arrived':'destroyed';
  if(p&&!g.fixedGate){p.status='closed';p.closedTurn=s.turn;p.closeReason=p.disrupted?'Vortex Disrupted':'Arrival Complete';}
  record(s,'reinforcement_arrival_resolved',{pointId:g.id,shipIds:survivors,lost:g.losses,hex:g.actual,activeTurn:s.turn+1});
 }
}
export function deployArrivedReinforcements(s){
 const r=s.jumpReinforcements;if(!r)return;
 for(const g of r.groups.filter(g=>g.status==='arrived'&&g.arrivalTurn<s.turn)){
  for(const id of g.survivors){
   const u=r.ships.find(x=>x.id===id),t=trial(u),h=hull(u),facing=g.actual.facing;
   Object.assign(u,{q:g.actual.q,r:g.actual.r,facing});delete u.withdrawn;delete u.escaped;delete u.escapedTo;
   t.dimensionalArrivalPenalty={turn:s.turn,penalty:g.actual.initiativePenalty};
   t.jump??={readyTurn:1,powered:true};if(!g.fixedGate&&id===g.generatorId){t.jump.readyTurn=g.arrivalTurn+crewJumpDelay(h.jumpDelay,crewQuality(h));t.jump.maintaining=false;}
   // The offboard approach is not a traversal of an adjacent local hex.
   delete s.lastHexEntry?.[id];delete s.lastJumpEntry?.[id];
   u.private_state.trial=projectTrial(t,s.turn);s.ships.push(u);
   for(const c of r.shuttles.filter(c=>c.carrierId===id&&c.status==='aboard')){Object.assign(c,{q:u.q,r:u.r,facing,motionFacing:facing,speed:u.speed});s.shuttles.push(c);}
   for(const c of r.fighterFlights.filter(c=>c.carrierId===id&&c.status==='aboard')){Object.assign(c,{q:u.q,r:u.r,facing,motionFacing:facing,speed:u.speed});s.fighterFlights.push(c);}
  }
  g.status='deployed';
 }
 const done=new Set(r.groups.filter(g=>['deployed','destroyed','cancelled'].includes(g.status)).flatMap(g=>g.shipIds));
 r.ships=r.ships.filter(u=>!done.has(u.id));r.shuttles=r.shuttles.filter(u=>!done.has(u.carrierId));r.fighterFlights=r.fighterFlights.filter(u=>!done.has(u.carrierId));
}
