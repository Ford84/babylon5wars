import {escapeAllowance} from './carrier-escape.mjs';
import {flightReady,surpriseRestricted} from './campaign-readiness.mjs';
import {inheritJumpApproach} from './jump-point-placement.mjs';
import {validateCapturedPilotLoss} from './captured-pilot-battle.mjs';
import {capturedFighter,destroyCapturedFighter} from './fighter-tractor-capture.mjs';
import {hasFighterBombCarrier} from './shadow-fighter-bombs.mjs';
import {shadowHangarOptions} from './shadow-fighter-bomb-battle.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {fighterHangarBoxCost} from './fighter-catalog.mjs';
import {isCapacitorHull,reviewedVorlonFighterCarrier,vorlonAutonomous} from './vorlon-power.mjs';
import {autonomousShuttlePlan} from './vorlon-autonomous-shuttles.mjs';
import {shuttleEffectiveThrust} from './breaching-pod-catalog.mjs';
import {cargoRecoveryCompatible,nativeCargoCapacity,isCargoFlyer,hangarBoxCost,cargoLossValid} from './cargo-rules.mjs';
import {cargoHangarView,prepareBattleCargoTransfer,commitBattleCargoTransfer,reconcileBattleCargo} from './battle-cargo.mjs';
import {planFighterLaunches,launchFighterGroup,fighterRendezvousOptions,validateFighterRendezvous,applyFighterRendezvous,collectLaunchedFighters} from './partial-fighter-launch.mjs';
import {isYacht,yachtCapacity} from './armed-yacht.mjs';
import {hasIndependentBays,hangarBayStates,configuredCarrierHull,bayFits} from './hangar-bays.mjs';
import {carrierBayOptions,validateCarrierBayOrders} from './carrier-bay-operations.mjs';
import {fighterRepairOccupants} from './fighter-repair.mjs';
import {fighterHangarOptions,validateFighterHangar,applyFighterHangar,interruptFighterHangar} from './fighter-hangar.mjs';
import {isEliteArmedShuttle} from './elite-shuttle.mjs';
import {damagedHangarRate,interruptHangarOperations} from './hangar-duration.mjs';
import {isBreachingPod,podReloadOptions,podReloadDuration,validatePodReload,applyPodReload} from './breaching-pod-rules.mjs';
import {attachedPod} from './breaching-pod-battle.mjs';
import {marineLoadOptions,validateMarineLoad,loadMarines} from './boarding-battle.mjs';
import {crewQuality,crewHangarRate} from './crew-rules.mjs';
import {tractorTargetLink,tractorCaptureOptions,boardTractorCraft} from './battle-tractors.mjs';
import {isCombatFlyer,shuttleBoxes,carrierArmedShuttleProfile} from './flyer-shuttle.mjs';
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
import {movementHeading} from './movement-rules.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {SHUTTLE,activeShuttles} from './small-craft-state.mjs';
import {failBattle as fail,recordBattleEvent as log} from './battle-state-access.mjs';
export function hangarOptions(s,ship){
 if(hasFighterBombCarrier(hullProfile(ship.private_state.trial.libraryId)))return shadowHangarOptions(s,ship);
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn),m=t.movement?.state||{};
 const hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions),independent=hasIndependentBays(hull);
 const hangar=hullSystems(t.libraryId).find(x=>x.id==='hangar'),capacity=independent?e.hangarCapacity:!hangar||e.destroyedSystems.includes('hangar')?0:Math.max(0,hangar.boxes-(t.condition.damage.tracks.hangar?.marked??0));
 const aboard=(s.shuttles||[]).filter(x=>x.carrierId===ship.id&&x.status==='aboard');
 const reasons=[];
 if(e.shipDestroyed||ship.withdrawn)reasons.push('Carrier Unavailable');
 if(phaseRestrictions(t.condition.damage,s.turn).fighterBlocked)reasons.push('Shadow phasing prevents launch and recovery');
 if(e.powerOff||t.jump?.maintaining&&!isCapacitorHull(hull)||!independent&&((e.burstPower?.forced??[]).includes('hangar')||!surpriseRestricted(t,s.turn)&&t.powerAllocation?.deactivated?.includes('hangar')))reasons.push('Hangar Unpowered');
 if(!capacity)reasons.push(!independent&&!hangar?'No Hangar':'Hangar Destroyed');
 if(m.pivotTurn===s.turn||m.agileRollTurn===s.turn||m.rollStartedTurn===s.turn||m.history?.some(x=>x.type?.startsWith('roll')||x.type==='agile-roll')||m.pivotInProgress||m.rollInProgress||m.pivotActive)reasons.push('Carrier Pivoted Or Rolled This Turn');
 const baseRate=damagedHangarRate(hull?.hangarRate??2,t.condition.effects.hangarCollapse),quality=crewQuality(hull);
 const complement=(s.shuttles??[]).filter(x=>x.carrierId===ship.id&&['aboard','deployed'].includes(x.status)).length+(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&['aboard','deployed'].includes(f.status)).reduce((n,f)=>n+fighterFlightStatus(f).activeCount,0);
 const bays=independent?hangarBayStates(hull,t,{destroyedSystems:e.destroyedSystems,inactiveSystems:e.burstPower?.forced??[],powerOff:e.powerOff,blocked:reasons.length>0}):null;
 if(bays&&t.automaticRecovery?.turn===s.turn)for(const b of bays){b.automaticRecoveries=t.automaticRecovery.bays[b.systemId]??0;b.rate=Math.max(0,b.rate-b.automaticRecoveries);}
 const rate=bays?bays.reduce((n,b)=>n+b.rate,0):quality==='standard'?baseRate:crewHangarRate(baseRate,complement,quality);
 if(!rate&&(!bays||!bays.some(b=>b.available)))reasons.push('Launch / Recovery Rate Reduced To Zero');
 const compatibleCargo=x=>isCargoFlyer(x)?cargoRecoveryCompatible(x,hull):independent||!nativeCargoCapacity(hull);
 const heading=x=>Math.abs(x.speed)===0?null:movementHeading(x);
 const recover=activeShuttles(s).filter(x=>compatibleCargo(x)&&!attachedPod(x)&&(!isBreachingPod(x)||x.originalCarrierId===ship.id)&&!tractorTargetLink(s,x.id)&&x.owner_id===ship.owner_id&&(isBreachingPod(x)||!isCombatFlyer(x)||x.carrierId===ship.id&&(isEliteArmedShuttle(x)||isYacht(x)&&x.originalCarrierId===ship.id&&yachtCapacity(hull)>0||x.craftType===carrierArmedShuttleProfile(hull).id))&&(!hullProfile(t.libraryId)?.combatFlyers||isCombatFlyer(x)||isBreachingPod(x))&&x.q===ship.q&&x.r===ship.r&&heading(x)===heading({...ship,motionFacing:m.motionFacing})&&Math.abs(x.speed)>=Math.abs(ship.speed)&&Math.abs(x.speed)<=Math.abs(ship.speed)+shuttleEffectiveThrust(x,SHUTTLE.thrust));
 const fighterAboard=(s.fighterFlights||[]).filter(x=>x.carrierId===ship.id&&x.status==='aboard');
 const fighterSlots=fighterAboard.flatMap(f=>[...fighterFlightStatus(f).activeSlots,...fighterRepairOccupants(f).map(x=>x.slot)].map(slot=>({id:f.id+':'+slot,flightId:f.id,slot,label:f.label+' · Fighter '+slot,...(fighterHangarBoxCost(fighterFlightData(f.flightType))===2?{boxes:2,individual:true}:{})})));const prisoners=[...(s.shuttles??[]),...(s.fighterFlights??[]).filter(capturedFighter)].filter(x=>x.status==='captured'&&x.capturedBy===ship.id);const lossOptions=[...aboard.map(x=>({id:x.id,label:x.label})),...prisoners.map(x=>({id:x.id,label:x.label})),...fighterSlots];
 const result={fighterSupport:fighterHangarOptions(s,ship,hull,!reasons.length,bays),podReload:podReloadOptions(s,ship),podReloadTurns:podReloadDuration(ship),marineLoad:marineLoadOptions(s,ship),tractorRecover:tractorCaptureOptions(s,ship).filter(x=>x.fighter?!nativeCargoCapacity(hull)||independent:compatibleCargo(s.shuttles.find(c=>c.id===x.id))),fighterSlots,lossOptions,fighterAboard:fighterAboard.filter(x=>fighterFlightStatus(x).activeCount).map(x=>({id:x.id,label:x.label,count:fighterFlightStatus(x).activeCount,activeSlots:fighterFlightStatus(x).activeSlots,...(fighterHangarBoxCost(fighterFlightData(x.flightType))===2?{boxesPerFighter:2,individual:true}:{})})),rejoinFlights:fighterRendezvousOptions(s,ship),capacity,rate,aboard:aboard.map(x=>x.id),recover:recover.map(x=>x.id),lossRequired:Math.max(0,lossOptions.length-capacity),reasons,available:!reasons.length};
 if(bays){Object.assign(result,carrierBayOptions(s,ship,hull,bays,result));result.lossRequired=result.bays.reduce((n,b)=>n+b.lossRequired,0);result.lossOptions=result.bays.flatMap(b=>b.occupants);}
 if(!bays&&(fighterSlots.some(x=>x.boxes===2)||result.fighterSupport.recover.some(x=>x.boxes===2)||[...aboard,...prisoners,...recover,...result.tractorRecover.map(x=>s.shuttles.find(c=>c.id===x.id))].some(isCargoFlyer))){
  const weights=Object.fromEntries([...aboard,...prisoners,...recover,...result.tractorRecover.map(x=>s.shuttles.find(c=>c.id===x.id))].filter(Boolean).map(c=>[c.id,hangarBoxCost(c,hull)]));
  for(const x of [...fighterSlots,...result.fighterSupport.recover])if(x.boxes===2)weights[x.id]=2;
  result.boxWeights=weights;result.lossOptions=result.lossOptions.map(x=>({...x,boxes:weights[x.id]??1}));
  result.occupiedBoxes=result.lossOptions.reduce((n,x)=>n+x.boxes,0);result.lossRequired=Math.max(0,result.occupiedBoxes-capacity);
 }
 if(t.autonomousShuttleOperation)result.autonomousShuttleOperation=structuredClone(t.autonomousShuttleOperation);
 const cargo=cargoHangarView(s,ship,result.available,bays);if(cargo)result.cargo=cargo;
 if(t.campaignReadiness){
  result.fighterAboard=result.fighterAboard.filter(f=>flightReady(t,f.id,s.turn)&&!(t.campaignReadiness?.mode==='surprised'&&s.turn<=4&&hull.hangar?.bays?.some(b=>b.systemId===fighterAboard.find(x=>x.id===f.id)?.hangarBayId&&b.fighterInstallation?.startsWith('external-'))));
  result.fighterSupport.combine=result.fighterSupport.combine.filter(g=>g.flightIds.every(id=>flightReady(t,id,s.turn)));
  if(surpriseRestricted(t,s.turn)){
   // Recovery remains permitted; no launches or other hangar service.
   result.aboard=[];result.fighterAboard=[];result.rejoinFlights=[];result.podReload=[];result.marineLoad=[];result.tractorRecover=[];
   result.fighterSupport={...result.fighterSupport,pilots:[],combine:[],ammo:[]};
  }
 }
 return result;
}
// Stage 3: a transfer under limited autonomy spans two consecutive hangar
// steps. Validate the full transaction before reserving the exact craft slots.
// The existing pilot/recombination/ammunition timers already use vorlonHangarSlow.
export function applyHangar(s,ship,orders={},die){
 if(hasFighterBombCarrier(hullProfile(ship.private_state.trial.libraryId)))throw new RangeError('Use dedicated Fighter Bomb recovery, not conventional hangar servicing');
 const t=ship.private_state.trial,hull=hullProfile(t.libraryId),pending=t.autonomousShuttleOperation;
 if(!reviewedVorlonFighterCarrier(hull))return applyHangarImmediate(s,ship,orders,die);
 const keys=['launch','recover','launchFighters','launchFighterSlots','tractorRecover','recoverFighters'];
 const transferring=keys.some(k=>Array.isArray(orders[k])&&orders[k].length);
 const validate=cmd=>{const copy=structuredClone(s),carrier=copy.ships.find(x=>x.id===ship.id);applyHangarImmediate(copy,carrier,cmd);};
 if(pending?.kind==='carrier-transfer'){
  if(transferring||['rejoinFlights','marineLoad','podReload','replacePilots','recombineFlights','reloadAmmo','cargoTransfers'].some(k=>orders[k]?.length)||orders.collectOnLaunch)fail('Finish the pending autonomous carrier transfer before declaring new orders');
  if(s.turn<pending.completeTurn)fail('Pending autonomous carrier transfer is not ready');
  // Mandatory losses are settled even if movement, damage or a changed
  // rendezvous invalidates the reserved transfer.
  const lossOnly={loss:orders.loss??[]};validate(lossOnly);
  const complete={...pending.orders,...lossOnly};let valid=s.turn===pending.completeTurn;
  if(valid)try{validate(complete);}catch(e){if(!(e instanceof RangeError))throw e;valid=false;}
  applyHangarImmediate(s,ship,valid?complete:lossOnly);delete t.autonomousShuttleOperation;
  log(s,valid?'autonomous_carrier_transfer_completed':'autonomous_carrier_transfer_cancelled',{shipId:ship.id});return;
 }
 if(!vorlonAutonomous(hull,t)||!transferring)return applyHangarImmediate(s,ship,orders);
 validate(orders);
 const selected=planFighterLaunches(hangarOptions(s,ship),orders);
 const transfer={...Object.fromEntries(keys.map(k=>[k,structuredClone(orders[k]??[])])),launchFighters:[],launchFighterSlots:selected.slots,collectOnLaunch:!!orders.collectOnLaunch};
 const service={...orders,...Object.fromEntries(keys.map(k=>[k,[]])),collectOnLaunch:false};
 applyHangarImmediate(s,ship,service);
 t.autonomousShuttleOperation={kind:'carrier-transfer',startedTurn:s.turn,completeTurn:s.turn+1,orders:transfer};
 log(s,'autonomous_carrier_transfer_started',{shipId:ship.id,completeTurn:s.turn+1});
}
function applyHangarImmediate(s,ship,{launch=[],recover=[],loss=[],launchFighters=[],launchFighterSlots=[],rejoinFlights=[],collectOnLaunch=false,tractorRecover=[],marineLoad=[],podReload=[],recoverFighters=[],replacePilots=[],recombineFlights=[],reloadAmmo=[],recoveryBays={},cargoTransfers=[]},die){
 if(surpriseRestricted(ship.private_state.trial,s.turn)&&(launch.length||launchFighters.length||launchFighterSlots.length||rejoinFlights.length||collectOnLaunch||tractorRecover.length||marineLoad.length||podReload.length||replacePilots.length||recombineFlights.length||reloadAmmo.length||cargoTransfers.length))fail('Surprised carrier may only recover craft and settle mandatory losses');
 reconcileBattleCargo(s);
 const o=hangarOptions(s,ship),unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
 if(![launch,recover,loss,launchFighters,tractorRecover].every(unique))fail('Invalid hangar selection');
 if(!cargoLossValid(o.lossOptions,loss,o.lossRequired))fail('Select the craft lost with occupied hangar boxes');
 validateCapturedPilotLoss(s,ship,o,loss);
 const shuttleHull=hullProfile(ship.private_state.trial.libraryId),shuttlePlan=autonomousShuttlePlan(shuttleHull,ship.private_state.trial,s.turn,o,{launch,recover,loss});
 launch=shuttlePlan.launch;recover=shuttlePlan.recover;
 if(shuttlePlan.defer||shuttlePlan.completed){
  if([...launch,...recover].some(id=>{const x=s.shuttles.find(c=>c.id===id);return !x||isCombatFlyer(x)||isBreachingPod(x)||isCargoFlyer(x);})||launchFighters.length||launchFighterSlots.length||tractorRecover.length||recoverFighters.length||marineLoad.length||cargoTransfers.length)fail('Autonomous Battle Destroyer operation supports ordinary shuttles only');
 }
 const fighterLaunch=planFighterLaunches(o,{launchFighters,launchFighterSlots,loss}),launchingFlightIds=fighterLaunch.groups.map(g=>g.flightId),fighterCount=fighterLaunch.slots.length;
 if(typeof collectOnLaunch!=='boolean')fail('Invalid fighter collection choice');
 const rejoin=validateFighterRendezvous(o,rejoinFlights);
 if(rejoin.some(g=>g.flightIds.some(id=>recoverFighters.some(k=>k.startsWith(id+':')))))fail('Cannot recover and rejoin the same flight');
 const fighterService=validateFighterHangar(s,ship,o,{recoverFighters,replacePilots,recombineFlights,reloadAmmo,launchFighters:launchingFlightIds,launchFighterSlots:fighterLaunch.slots,loss});
 if((launch.length||recover.length||fighterCount||tractorRecover.length||recoverFighters.length)&&(!o.available||launch.length+recover.length+fighterCount+tractorRecover.length+recoverFighters.length>o.rate))fail(o.reasons.join('; ')||'Hangar launch / recovery rate exceeded');
 if(launch.some(id=>!o.aboard.includes(id)||loss.includes(id))||recover.some(id=>!o.recover.includes(id)))fail('Shuttle is not eligible for this hangar action');
 const weight=ids=>ids.reduce((n,id)=>n+(o.boxWeights?.[id]??1),0);
 if((o.occupiedBoxes??o.lossOptions.length)-weight(loss)-weight(launch)-weight(fighterLaunch.slots)+weight(recover)+weight(tractorRecover)+weight(recoverFighters)>o.capacity)fail('Insufficient intact hangar boxes');
 if(tractorRecover.some(id=>!o.tractorRecover.some(x=>x.id===id)))fail('Illegal tractor recovery');
 const hull=configuredCarrierHull(hullProfile(ship.private_state.trial.libraryId),ship.private_state.trial.hangarConversions);
 if(!o.bays){const incoming=o.tractorRecover.filter(x=>tractorRecover.includes(x.id)&&x.friendlyReturn).length;const staying=o.fighterSlots.filter(x=>!loss.includes(x.id)&&!fighterLaunch.slots.includes(x.id)).reduce((n,x)=>n+(x.boxes??1),0);if(incoming&&staying+weight(recoverFighters)+incoming>o.fighterSupport.capacity)fail('Fighter hangar capacity exceeded');}
 const bayPlan=validateCarrierBayOrders(hull,o,{loss,launch,launchFighters,launchFighterSlots:fighterLaunch.slots,recover,tractorRecover,recoverFighters,recoveryBays});
 if(bayPlan){
  for(const item of fighterService.recover)item.bayId=bayPlan.destinations[item.id];
  const occupancy=Object.fromEntries(bayPlan.plan.map(b=>[b.systemId,b.remaining.slice()]));
  for(const group of fighterService.combine){
   const ready=new Set(o.fighterSlots.filter(x=>group.flightIds.includes(x.flightId)&&s.fighterFlights.find(f=>f.id===x.flightId)?.fighters.some(f=>f.slot===x.slot&&!f.destroyed&&!f.droppedOut)).map(x=>x.id));
   const moved=Object.values(occupancy).flat().filter(c=>ready.has(c.id));
   for(const id of Object.keys(occupancy))occupancy[id]=occupancy[id].filter(c=>!ready.has(c.id));
   occupancy[group.bayId].push(...moved);
  }
  for(const b of o.bays)if(!bayFits(hull,b,occupancy[b.systemId]))fail('Recombination exceeds compatible hangar space');
 }
 if(hull?.assaultShuttleComplement&&!o.bays){
  const final=[...(s.shuttles??[]).filter(x=>(x.carrierId===ship.id&&x.status==='aboard'||x.capturedBy===ship.id&&x.status==='captured')&&!loss.includes(x.id)&&!launch.includes(x.id)),...recover.map(id=>s.shuttles.find(x=>x.id===id)),...tractorRecover.map(id=>s.shuttles.find(x=>x.id===id)).filter(Boolean)];
  const special=final.filter(x=>isCombatFlyer(x)&&!isBreachingPod(x)&&!isEliteArmedShuttle(x)),ordinary=final.filter(x=>isBreachingPod(x)?x.podSlot==='shuttles':!isCombatFlyer(x)||isEliteArmedShuttle(x));
  if(special.some(x=>x.craftType!==carrierArmedShuttleProfile(hull).id)||special.length+final.filter(x=>isBreachingPod(x)&&x.podSlot==='assault').length>hull.hangar.assaultShuttles||ordinary.length>hull.hangar.shuttles)fail('Incompatible or full dedicated shuttle bay');
 }
 const cargoPlan=prepareBattleCargoTransfer(s,ship,cargoTransfers,launch,loss,o.available,o.bays??null);
 validatePodReload(s,ship,podReload,launch,loss,o.available);if(podReload.length+marineLoad.length>(ship.private_state.trial.marineReserve??hull.marineComplement??0))fail('Insufficient Marine reserve');
 validateMarineLoad(s,ship,marineLoad,launch,loss);loadMarines(s,ship,marineLoad);applyPodReload(s,ship,podReload);if(o.bays){for(const b of o.bays.filter(b=>!b.available)){interruptHangarOperations(s,ship,b.systemId);interruptFighterHangar(s,ship,b.systemId);}}else if(!o.available){interruptHangarOperations(s,ship);interruptFighterHangar(s,ship);}
 const railEscapes=new Set();
 for(const b of o.bays??[]){
  if(!b.fighterInstallation?.startsWith('external-'))continue;
  const affected=loss.filter(id=>b.occupants.some(x=>x.id===id&&x.kind==='fighter'));
  if(!affected.length)continue;
  if(typeof die!=='function')fail('External rail escape requires a battle die');
  const roll=die(20),count=escapeAllowance(affected.length,roll);
  const eligible=affected.filter(id=>{const x=o.fighterSlots.find(x=>x.id===id);return x&&fighterFlightStatus(s.fighterFlights.find(f=>f.id===x.flightId)).activeSlots.includes(x.slot);});
  for(const id of eligible.slice(0,count))railEscapes.add(id);
  log(s,'external_rail_escape_rolled',{shipId:ship.id,bayId:b.systemId,roll,affected:affected.length,escaped:Math.min(count,eligible.length)});
 }
 for(const id of loss){if(railEscapes.has(id))continue;const prisoner=(s.fighterFlights??[]).find(f=>f.id===id&&capturedFighter(f)&&f.capturedBy===ship.id);if(prisoner){destroyCapturedFighter(prisoner);log(s,'fighter_lost_in_hangar',{shipId:ship.id,flightId:id,slot:prisoner.fighters[0]?.slot});continue;}const x=s.shuttles.find(x=>x.id===id);if(x){x.status='destroyed';x.damage=shuttleBoxes(x);log(s,'shuttle_lost_in_hangar',{shipId:ship.id,shuttleId:id});}else{const entry=o.fighterSlots.find(x=>x.id===id),f=s.fighterFlights.find(x=>x.id===entry.flightId),craft=f.fighters.find(x=>x.slot===entry.slot);craft.destroyed=true;craft.damage=fighterFlightData(f.flightType).structureBoxes;if(!fighterFlightStatus(f).activeCount&&!fighterRepairOccupants(f).length)f.status='destroyed';log(s,'fighter_lost_in_hangar',{shipId:ship.id,flightId:f.id,slot:entry.slot});}}
 for(const id of railEscapes){
  const entry=o.fighterSlots.find(x=>x.id===id);
  const escaped=launchFighterGroup(s,ship,{flightId:entry.flightId,slots:[entry.slot]},log);
  Object.assign(escaped,{normalExternalRailLaunch:false,emergencyLaunchTurn:s.turn,escapedTurn:s.turn});
  log(s,'external_rail_fighter_escaped',{shipId:ship.id,flightId:escaped.id,slot:entry.slot});
 }
 if(shuttlePlan.defer){ship.private_state.trial.autonomousShuttleOperation=shuttlePlan.pending;log(s,'autonomous_shuttle_operation_started',{shipId:ship.id,completeTurn:shuttlePlan.pending.completeTurn});launch=[];recover=[];}
 else if(shuttlePlan.completed||shuttlePlan.cancelled){delete ship.private_state.trial.autonomousShuttleOperation;log(s,shuttlePlan.completed?'autonomous_shuttle_operation_completed':'autonomous_shuttle_operation_cancelled',{shipId:ship.id});}
 for(const id of launch){const x=s.shuttles.find(x=>x.id===id);Object.assign(x,{status:'deployed',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state.motionFacing??ship.facing,speed:ship.speed,launchedTurn:s.turn,movement:{turn:s.turn,remaining:0,spent:0,started:true,turnDelay:0,extendedTurn:null}});inheritJumpApproach(s,x,ship);log(s,'shuttle_launched',{shipId:ship.id,shuttleId:id,q:x.q,r:x.r,facing:x.facing,speed:x.speed});}
 for(const id of recover){Object.assign(s.shuttles.find(x=>x.id===id),{status:'aboard',carrierId:ship.id,recoveredTurn:s.turn,hangarInterruptedTurns:0,hangarInterruptedTurn:null,...(bayPlan?{hangarBayId:bayPlan.destinations[id]}:{})});log(s,'shuttle_recovered',{shipId:ship.id,shuttleId:id});}
 applyFighterRendezvous(s,rejoin,log);
 for(const group of fighterLaunch.groups){const launched=launchFighterGroup(s,ship,group,log);if(collectOnLaunch)collectLaunchedFighters(s,ship,launched,log);}
 for(const id of tractorRecover)boardTractorCraft(s,ship,id,bayPlan?.destinations[id]??null);
 applyFighterHangar(s,ship,o,fighterService,log);
 commitBattleCargoTransfer(s,ship,cargoPlan);reconcileBattleCargo(s);
 if(launch.length||recover.length||fighterCount||tractorRecover.length||recoverFighters.length)ship.private_state.trial.hangarActionTurn=s.turn;
}
