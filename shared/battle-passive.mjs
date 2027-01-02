import {carrierHullForTrial} from './hangar-bays.mjs';
import {compulsoryEWForHull} from './compulsory-defensive-ew.mjs';
import {surrenderPrompt} from './ship-surrender.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {shadowTelepathOptions} from './shadow-special-battle.mjs';
import {meteorPendingView} from './terrain-meteor-strikes.mjs';
import {movementOptions} from './movement-options.mjs';
import {isShadowOutpost} from './shadow-outpost.mjs';
import {aiShadowBombFire,aiShadowRecovery,aiShadowRendezvous,aiOutpostPivot} from './battle-ai-shadow.mjs';
import {shadowBombLaunchOptions,validateShadowBombOrder,shadowRecoveryOptions,shadowFighterDischargeOptions} from './shadow-fighter-bomb-battle.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {fighterAllowedInHangar,fighterFlightData} from './fighter-catalog.mjs';
import {hexDistance} from './phases.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';
import {applyHangar} from './carrier-operations.mjs';
import {commitRepairOrders} from './battle-self-repair.mjs';
import {aiVorlonPower,aiVorlonAdjust} from './battle-ai-vorlon.mjs';
import {shipAIRole} from './battle-ai-roles.mjs';
import {aiHangarCommand,aiFighterMovement,aiFighterPivot,aiFighterOrders,aiFighterBallisticAssignments} from './battle-ai-carrier.mjs';
import {prepareModernFire} from './vorlon-combat-bridge.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {environmentalResistance} from './terrain-hazards.mjs';
import {chooseSatelliteCombatPivot} from './battle-ai-tactics.mjs';
import {satellitePivotOptions} from './orbital-satellite.mjs';
import {aiNavigationCommand} from './battle-ai-navigation.mjs';
import {reactorBatteryValue,aiEWCommand,aiFireCommand,aiReserveBallisticDefence,incomingBallisticThreats} from './battle-ai-combat.mjs';
import {validateFireDeclaration} from './fire-orders.mjs';
import {inDarkMatter,darkMatterContact} from './dark-matter-battle.mjs';
import {AI_LIMITS,aiObservation,decideBasicAI,rankAITargets} from './battle-ai.mjs';
import {purchasedUsableEW} from './sensor-arrays.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
import {passiveCargoLoss} from './cargo-rules.mjs';
import {passiveGravityNetCommand} from './battle-gravity-net.mjs';
import {fixedEWForUnits} from './elint.mjs';
import {hasBackupCommand,availableCommandSystems,chooseCommandSystem} from './command-systems.mjs';
import {repairOptionsForOwner} from './battle-self-repair.mjs';
import {attachedPod,podMovementOptions} from './breaching-pod-battle.mjs';
import {sourceGrapple} from './grappling-claw-battle.mjs';
import {marineOptions} from './boarding-battle.mjs';
import {ballisticDefenceView,aiBallisticDefenceAssignments,ballisticFighterAttacks} from './ballistic-ship-tier.mjs';
import {aiBallisticLaunchCommand} from './ballistic-battle.mjs';
import {passivePowerChoices} from './advanced-ship-state.mjs';
import {hullProfile} from './hull-registry.mjs';
import {incomingShipAspects} from './small-craft-pulse.mjs';
import {battleShieldDecisions,automaticShieldDecisions} from './shield-decisions.mjs';
import {tractorTargetLink} from './battle-tractors.mjs';
import {rollDie} from './ship-condition.mjs';
import {currentMover,activeSmallCraft,hangarOptions} from './vorchan-operations.mjs';
import {fighterExchangePrompt} from './fighter-combat.mjs';
import {facingDirections,enormousBlockingHexes} from './weapon-targeting.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const fail=m=>{throw new RangeError(m)};
import {aiControllerPolicy} from './opponent-behaviour.mjs';
export function runPassiveActions(state,die=rollDie,{requiredActors,ccewEligible,attackShips,executeCommand,policy=null,stepOnly=false}){
 let s=state;const journal=[...(s.journal||[])];
 for(let i=0;i<AI_LIMITS.actionsPerCompletion;i++){
  const required=requiredActors(s),ordered=s.phase==='fire_resolution'&&s.combatStarted&&!s.resolution&&s.pending?.length&&!s.diceRequest&&!s.ballisticPending;
  const id=(ordered?required.slice(0,1):required).find(actor=>aiControllerPolicy(s,actor)!==null);
  if(!id){s.journal=journal;return s;}
  if(s.aiPlayers&&s.turn>state.turn&&required.every(actor=>aiControllerPolicy(s,actor)!==null)){s.journal=journal;return s;}
  // A dice checkpoint is exclusive, even when its snapshot contains other pending actions.
  if(s.diceRequest){
   const request=s.diceRequest;if(request.actorId!==id)fail('AI dice owner mismatch');
   const command={type:request.values?'dice-ok':'dice-roll',requestId:request.id};
   s=executeCommand(s,id,command,die);journal.push(...s.journal);
   if(!stepOnly)journal.push({turn:s.turn,phase:s.phase,type:'passive_action_completed',playerId:id,action:command.type});
   if(stepOnly){s.journal=journal;return s;}
   continue;
  }
  const behaviour=aiControllerPolicy(s,id);
  const candidates=s.ships.filter(x=>x.owner_id===id&&live(x,s.turn));const ship=s.operations&&s.phase==='movement'&&!['shuttle','fighter-flight'].includes(currentMover(s)?.kind)?currentMover(s):candidates.find(x=>!s.unitPhaseLocks?.[x.id])||candidates[0];let command;
  if(surrenderPrompt(s)?.to===id)command={type:'surrender-accept',shipId:surrenderPrompt(s).shipId};
  else if(s.ballisticPending){const p=s.ballisticPending;command={type:'ballistic-choice',attackId:p.attackId,hitIndex:p.hitIndex,value:p.choices[0]};}
  else if(s.forcedJumpPending)command={type:'forced-jump-choice',id:s.forcedJumpPending.id,enter:false};
  else if(s.collisionPending){const p=s.collisionPending;command={type:'collision-action',id:p.id,stage:p.stage,...(p.choices.length?{value:p.choices[0]}:{})};}
  else if(s.energyMinePending){const p=s.energyMinePending;command={type:'energy-mine-action',id:p.id,stage:p.stage,...(p.choices.length?{value:p.choices[0]}:{})};}
  else if(s.meteorPending){const p=meteorPendingView(s,id),gun=[...(p.guns??[])].sort((a,b)=>a.intercept-b.intercept||a.id.localeCompare(b.id))[0];command={type:'meteor-intercept',id:p.id,guns:gun?[gun.id]:[]};}
  else if(s.pulsarPending){const p=s.pulsarPending;command={type:'pulsar-action',id:p.id,stage:p.stage,...(p.choices.length?{value:p.choices[0]}:{})};}
  else if(s.carrierEscape)command={type:'carrier-escape',selected:s.carrierEscape.craft.slice(0,s.carrierEscape.count).map(x=>x.id)};
  else if(s.phase==='telepathic_attacks'){const o=shadowTelepathOptions(s,id)[0],target=behaviour==='basic'?[...o.targets].sort((a,b)=>b.threshold-a.threshold||a.targetId.localeCompare(b.targetId))[0]:null;command={type:'shadow-telepath',unitId:o.unitId,targetId:target?.targetId??null};}
  else if(s.phase==='enormous_ew')command={type:'enormous-ew',redirects:[]};
  else if(s.phase==='close_combat_ew')command={type:'close-combat-ew',shipId:ccewEligible(s).find(x=>x.owner_id===id&&!Object.hasOwn(s.closeCombatEW,x.id)).id,allocation:{}};
  else if(s.podPending)command={type:'pod-security',shift:2};
  else if(s.phase==='movement'&&attachedPod(currentMover(s)))command={type:podMovementOptions(s,currentMover(s)).canDeliver?'pod-deliver':'movement-done'};
  else if(s.grapplePending)command={type:'grapple-security',shift:2};
  else if(s.phase==='movement'&&sourceGrapple(s,currentMover(s)?.id))command={type:'movement-done'};
  else if(s.phase==='boarding_approach')command={type:'boarding-approach-done'};
  else if(s.phase==='marine_attack'){const p=s.boardingPending,o=marineOptions(s,id)[0];command=p?{type:'boarding-security',shift:2}:o?.mission==='havoc'?{type:'marine-havoc',partyId:o.partyId}:o?.mission==='capture'?{type:'marine-capture',partyId:o.partyId}:o?.mission==='satellite-hold'?{type:'marine-hold',partyId:o.partyId}:o?.systems.length?{type:'marine-sabotage',partyId:o.partyId,systemId:o.systems[0].id}:{type:'marine-stand-down',partyId:o.partyId};}
  else if(s.phase==='weapon_movement')command=passiveGravityNetCommand(s,id);
  else if(s.phase==='combat_pivot')command={type:'combat-pivot-done'};
  else if(s.phase==='fighter_orders')command={type:'fighter-orders',orders:[]};
  else if(s.phase==='fighter_aspect')command={type:'fighter-aspect',direction:s.fighterAspects.find(x=>!x.direction).choices[0]};
  else if(s.phase==='fighter_attack_result')command={type:'fighter-attack-ok',attackId:s.fighterResultQueue[0].attackId};
  else if(s.phase==='fighter_ship_damage')command={type:'fighter-ship-damage',choice:s.fighterShipPending.choices[0]};
  else if(s.phase==='fighter_damage'){const p=fighterExchangePrompt(s.fighterExchange),t=p.shadowTendril;command={type:'fighter-damage',slot:t?.slot??p.slots[0],...(t?{tendrilChoice:'tendril:'+([...t.options].sort((a,b)=>b.absorb-a.absorb||a.stored-b.stored||a.tendril-b.tendril)[0].tendril)}:{})};}
  else if(s.phase==='power'){const t=trial(ship),e=effectiveCondition(t,s.turn),h=hullProfile(t.libraryId),o=behaviour==='basic'?aiObservation(s,id,ship,'power'):null;const threatened=!!o?.enemies.some(x=>!x.contactOnly&&!x.destroyed&&!x.withdrawn);command={type:'power',...passivePowerChoices(h,t,s.turn,e.destroyedSystems,e.reactorLoss,threatened,o?mountId=>{const m=h.weaponMounts.find(x=>x.id===mountId);return m?reactorBatteryValue(o,h,t,e,m):0;}:null)};}
  else if(s.phase==='initiative'){const units=[...candidates,...activeSmallCraft(s).filter(x=>x.owner_id===id)];const unit=units.find(x=>(['shuttle','fighter-flight'].includes(x.kind)?x.initiative:trial(x).initiative)?.turn!==s.turn);command={type:'initiative',unitId:unit?.id};}
  else if(s.phase==='ballistic_launch'){command=aiBallisticLaunchCommand(s,id,attackShips(s),{targetPolicy:unitId=>{if(behaviour!=='basic')return {visibleIds:[]};const unit=attackShips(s).find(u=>u.id===unitId),o=aiObservation(s,id,unit,'ballistic-launch');return {preferredId:decideBasicAI(o).targetId,ranked:rankAITargets(o),visibleIds:[...o.enemies.filter(e=>!e.contactOnly).map(e=>e.id),...o.enemyFighters.map(e=>e.id)]};}});}
  else if(s.phase==='ew_commit'){
   command={type:'ew',defensive:0,offensive:{}};
   const t=trial(ship),hull=hullProfile(t.libraryId);
   if(hasBackupCommand(hull)){
    const options=availableCommandSystems(hull,t).map(x=>({id:x.id,e:effectiveCondition(chooseCommandSystem(hull,t,x.id),s.turn)}));
    options.sort((a,b)=>Number(a.e.commandDisabled)-Number(b.e.commandDisabled)||Number(!!a.e.ewLock)-Number(!!b.e.ewLock)||b.e.sensorStrength-a.e.sensorStrength||b.e.initiativeModifier-a.e.initiativeModifier);
    command.commandSystemId=options[0]?.id??null;
   }
   const effective=effectiveCondition(chooseCommandSystem(hull,t,command.commandSystemId),s.turn);
   if(isLightCombatVessel(hull)&&!effective.ewLock){const target=s.ships.find(x=>x.owner_id!==id&&npcAttackAllowed(s,id,x.owner_id)&&live(x,s.turn));const available=effective.sensorStrength+purchasedUsableEW(effective,t.powerAllocation);if(target&&available>2)command.offensive[target.id]=Math.min(available-2,effective.offensiveLimited?Math.floor(available/2):available);}
   if(!effective.ewLock&&hull.compulsoryDefensiveEW){
    const available=effective.sensorStrength+purchasedUsableEW(effective,t.powerAllocation);
    command.defensive=compulsoryEWForHull(hull,t,{available,terrainType:s.scenario?.terrainType,ewLock:effective.ewLock});
    let remaining=available-command.defensive;
    for(const [target,n] of Object.entries(command.offensive)){const value=Math.min(n,remaining);if(value)command.offensive[target]=value;else delete command.offensive[target];remaining-=value;}
   }
   if(effective.ewLock){
    const previous=fixedEWForUnits(effective.ewLock,attackShips(s));
    let remaining=effective.sensorStrength+purchasedUsableEW(effective,t.powerAllocation);
    command.defensive=Math.min(previous.defensive,remaining);remaining-=command.defensive;
    const offensiveLimit=effective.offensiveLimited?Math.floor((effective.sensorStrength+purchasedUsableEW(effective,t.powerAllocation))/2):Infinity;
    let attack=0;
    for(const [id,n] of Object.entries(previous.offensive||{})){const value=Math.min(n,remaining,offensiveLimit-attack);if(value)command.offensive[id]=value;attack+=value;remaining-=value;}
    command.elint={defensive:{},disruption:{},blanket:Math.min(previous.elint?.blanket??0,remaining)};remaining-=command.elint.blanket;
    for(const field of ['defensive','disruption'])for(const [id,n] of Object.entries(previous.elint?.[field]||{})){const value=Math.min(n,remaining);if(value)command.elint[field][id]=value;remaining-=value;}
   }
  }
  else if(s.phase==='ew_disruption'){const r=s.elintDisruptions.find(x=>x.removed===null);let left=r.capacity;const removed={};for(const [key,n] of Object.entries(r.choices)){removed[key]=Math.min(n,left);left-=removed[key];}command={type:'elint-disrupt',scoutId:r.scoutId,targetId:r.targetId,removed};}
  else if(s.phase==='jump_formation')command={type:'jump',open:false};
  else if(s.phase==='vortex_closure')command={type:'vortex',maintain:false};
  else if(s.phase==='link_unlink')command={type:'tractor-orders'};
  else if(s.phase==='shadow_fighter_discharge')command={type:'shadow-fighter-discharge',orders:shadowFighterDischargeOptions(s,id).map(o=>({flightId:o.flightId,slot:o.slot,tendril:[...o.tendrils].sort((a,b)=>b.stored-a.stored||a.tendril-b.tendril)[0].tendril}))};
  else if(s.phase==='adjust')command={type:'self-repair',shipId:repairOptionsForOwner(s,id)[0].shipId,allocations:[]};
  else if(s.phase==='hangar'){const o=hangarOptions(s,ship);command={type:'hangar',loss:o.bays?o.bays.flatMap(b=>b.occupants.slice(0,b.lossRequired).map(x=>x.id)):passiveCargoLoss(o.lossOptions,o.lossRequired)};}
  else if(s.phase==='movement'&&s.operations&&['shuttle','fighter-flight'].includes(currentMover(s)?.kind))command=currentMover(s).movement.remaining?{type:'move',action:{type:'advance'}}:{type:'movement-done'};
  else if(s.phase==='movement')command=tractorTargetLink(s,ship.id)?{type:'movement-done'}:trial(ship).movement.state.remaining?{type:'move',action:{type:'advance',hexes:trial(ship).movement.state.remaining}}:{type:'movement-done'};
  else if(s.phase==='critical_resolution'){const r=s.criticalResolution;command={type:['magazine_choice','diffuser_critical_choice'].includes(r.stage)?'critical-choice':r.stage.endsWith('_roll')?'critical-roll':'critical-ok',stage:r.stage,checkId:r.check.id,...(r.stage==='magazine_choice'?{value:r.magazinePending.choices[0]}:r.stage==='diffuser_critical_choice'?{value:r.diffuserPending.choices.find(id=>!r.diffuserSegments.includes(id))}:{})};}
  else if(s.phase==='fire_commit')command={type:'fire',fire:{shots:[]}};
  else if(s.phase==='fire_resolution'&&s.resolution){
   const r=s.resolution;command={type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice',stage:r.stage,attackId:r.attack.id,...(r.candidates?.length?{value:r.candidates[0]}:{})};
  }else if(s.phase==='fire_resolution'&&s.combatStarted){
   const pending=s.pending[0];const publicId=s.cssShipTier?.attacks.find(x=>x.id===pending.attackId)?.publicId;command={type:'damage-choice',attackId:publicId??pending.attackId,value:pending.choices[0]};
  }else if(s.phase==='fire_resolution'){
   const ships=attackShips(s),directions={};
   for(const [key,choices] of incomingShipAspects(s.declarations,ships,id))directions[key]=choices[0];
   for(const o of [...Object.values(s.fighterOrders||{}).flat(),...Object.values(s.flyerOrders||{}).flat()]){const source=ships.find(x=>x.id===o.attackerId),target=ships.find(x=>x.id===o.targetId);if(!source||!target||target.owner_id!==id)continue;const aspect=facingDirections(source,target);if(aspect.requiresChoice)directions[source.id+':'+target.id]=aspect.choices[0];}
   const ballistic=ballisticDefenceView(s,ships,id),coverage=new Map();
   command={type:'defence',assignments:[],fighterAssignments:aiFighterBallisticAssignments(ships.filter(f=>f.owner_id===id&&f.kind==='fighter-flight'),Object.values(s.fighterOrders??{}).flat(),ballisticFighterAttacks(s,ships,id),s.turn,s.scenario?.firstOneRules??{},coverage),ballisticAssignments:aiBallisticDefenceAssignments(s,ships,id,[],coverage),directions,shieldChoices:automaticShieldDecisions(battleShieldDecisions(s,ships,id)),ballisticDirections:Object.fromEntries(ballistic.filter(a=>a.requiresAspect).map(a=>[a.id,a.aspectChoices[0]])),ballisticShieldChoices:automaticShieldDecisions(ballistic.filter(a=>a.shieldChoices.length).map(a=>({attackId:a.id,choices:a.shieldChoices})))};
  }else fail('Passive opponent reached an unsupported phase');
  if(ship&&['power','ew','jump','vortex','hangar','fire'].includes(command.type))command.shipId=ship.id;
  let decision=null,targetShipId=null;
  if(policy)command=policy({state:s,actorId:id,ship,command,ships:attackShips(s)});
  else if(behaviour==='basic'){
   if(command.type==='ballistic-launch'){const source=s.ships.find(u=>u.id===command.shipId),counts=new Map();for(const m of command.orders??[])for(const a of m.salvos??[])counts.set(a.targetId,(counts.get(a.targetId)??0)+a.count);const targetId=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];if(source&&targetId){targetShipId=source.id;decision={targetId,reason:'ballistic-target-coordination'};}}
   if(command.type==='fighter-orders'){
    const observation=aiObservation(s,id,null,command.type),flights=activeSmallCraft(s).filter(f=>f.kind==='fighter-flight'&&f.owner_id===id).map(f=>({...f,sameHexPrevious:s.approaches?.[f.id]??{}}));
    const validateOrder=order=>{const a=flights.find(f=>f.id===order.attackerId),b=[...s.ships,...activeSmallCraft(s)].find(x=>x.id===order.targetId);try{return !!a&&!!b&&!inDarkMatter(s,b)&&(b.kind==='fighter-flight'?fighterTargeting: fighterShipPreview)(a,b,{turn:s.turn,weaponId:order.weaponId,blockingHexes:enormousBlockingHexes(s.ships)}).allowed;}catch(e){if(e instanceof RangeError)return false;throw e;}};
    command={...command,orders:aiFighterOrders(observation,flights,{validateOrder,ballisticAttacks:ballisticFighterAttacks(s,attackShips(s),id),firstOneRules:s.scenario?.firstOneRules??{},stationHomes:Object.fromEntries(s.ships.filter(x=>x.owner_id===id&&live(x,s.turn)&&shipAIRole(hullProfile(trial(x).libraryId))==='stationary-combat').map(x=>[x.id,true]))})};decision={reason:'specialist-fighter-orders'};
   }
   if(s.operations&&s.phase==='movement'&&['move','movement-done'].includes(command.type)&&currentMover(s)?.kind==='fighter-flight'&&!tractorTargetLink(s,currentMover(s).id)){
    const f=currentMover(s),observation=aiObservation(s,id,null,command.type);
    const station=s.ships.find(x=>x.id===f.carrierId&&x.owner_id===id&&live(x,s.turn)&&shipAIRole(hullProfile(trial(x).libraryId))==='stationary-combat');
    const data=fighterFlightData(f.flightType),damaged=(data.faction==='Vorlon Empire'||!!station)&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut&&(x.pilot==='injured'||x.damage>=Math.ceil(data.structureBoxes*.4)));
    const home=damaged?s.ships.filter(x=>x.owner_id===id&&live(x,s.turn)&&fighterAllowedInHangar(carrierHullForTrial(hullProfile(trial(x).libraryId),trial(x)),data)&&!effectiveCondition(trial(x),s.turn).destroyedSystems.includes('hangar')&&!effectiveCondition(trial(x),s.turn).powerOff).sort((a,b)=>hexDistance(f,a)-hexDistance(f,b)||a.id.localeCompare(b.id))[0]:null;
    const position=x=>({id:x.id,q:x.q,r:x.r,speed:x.speed,facing:x.facing,motionFacing:trial(x).movement?.state?.motionFacing??x.facing});
    const shadowHome=data.specialRules?.shadowFighterBomb?aiShadowRendezvous(f,s.ships.filter(x=>x.id===f.carrierId&&x.owner_id===id&&live(x,s.turn)).map(x=>{const d=trial(x).condition.damage,di=d.specialist?.diffusers;const capacities=(di?.systems??[]).filter(y=>y.marked<y.boxes&&!y.repairLocked).map(y=>(di.segments??[]).filter(t=>t.systemId===y.id&&!t.destroyed).reduce((n,t)=>n+Math.max(0,t.capacity-t.stored),0));return {id:x.id,owner_id:x.owner_id,available:!!d.shadowBombs&&!d.shadowPhase?.escaped,activeLinks:(d.shadowBombs?.links??[]).filter(l=>l.status==='active').map(l=>l.id),capacity:Math.max(0,...capacities),position:position(x)};})):null;
    const recoveryCarrier=shadowHome??(home?position(home):station&&!observation.enemies.some(e=>!e.contactOnly&&!e.destroyed&&!e.withdrawn)&&!observation.enemyFighters.length?position(station):null);
    command=aiFighterMovement(observation,f,command,{nebula:s.scenario?.terrainType==='nebula'&&!environmentalResistance(fighterOperationalStats(f)),recoveryCarrier,stationHome:station?position(station):null});decision={reason:recoveryCarrier?'specialist-fighter-rendezvous':'specialist-fighter-movement'};
   }
   if(command.type==='combat-pivot-done'){
    for(const o of satellitePivotOptions(s,hullProfile,effectiveCondition).filter(x=>x.ownerId===id)){
     const satellite=s.ships.find(x=>x.id===o.shipId),observation=aiObservation(s,id,satellite,command.type);
     const selected=decideBasicAI(observation),facing=chooseSatelliteCombatPivot(observation,o.facings,selected.targetId);
     if(facing!==null){command={type:'satellite-combat-pivot',unitId:o.shipId,facing};decision={...selected,reason:'tactical-satellite-pivot'};targetShipId=o.shipId;break;}
    }
   }
   if(command.type==='combat-pivot-done'){
    const observation=aiObservation(s,id,null,command.type);
    for(const f of activeSmallCraft(s).filter(f=>f.kind==='fighter-flight'&&f.owner_id===id&&!f.shadowTelepathControl?.straightLineOnly&&!tractorTargetLink(s,f.id))){const pivot=aiFighterPivot(observation,f);if(pivot){command=pivot;decision={reason:'specialist-fighter-pivot'};break;}}
   }
   if(command.type==='self-repair'){
    const option=repairOptionsForOwner(s,id).find(x=>x.shipId===command.shipId),unit=[...s.ships,...(s.fighterFlights??[])].find(x=>x.id===command.shipId&&x.owner_id===id);
    if(unit&&option){const proposed=aiVorlonAdjust(aiObservation(s,id,null,command.type),command,option,unit);try{commitRepairOrders(structuredClone(s),id,proposed);command=proposed;decision={reason:'specialist-petals-and-repair'};}catch(e){if(!(e instanceof RangeError))throw e;}}
   }
   const shipAction=['power','ew','fire','hangar'].includes(command.type)||s.phase==='movement'&&['move','movement-done'].includes(command.type)&&(!s.operations||!['shuttle','fighter-flight'].includes(currentMover(s)?.kind));
   if(shipAction&&ship?.owner_id===id&&live(ship,s.turn)){
    targetShipId=ship.id;const observation=aiObservation(s,id,ship,command.type);decision=decideBasicAI(observation);
    command=decision.command??command;
    if(command.type==='power')command=aiVorlonPower(observation,command);
    if(command.type==='hangar'&&hullProfile(trial(ship).libraryId)?.shadow?.fighterBomb)command=aiShadowRecovery(observation,command,shadowRecoveryOptions(s,ship));
     else if(command.type==='hangar')command=aiHangarCommand(ship,hangarOptions(s,ship),command,!!decision.targetId||observation.enemyFighters.length>0,{ownFlights:(s.fighterFlights??[]).filter(f=>f.owner_id===id),validateTransfer:orders=>{try{const copy=structuredClone(s);applyHangar(copy,copy.ships.find(x=>x.id===ship.id),orders);return true;}catch(e){if(e instanceof RangeError)return false;throw e;}}});
    if(command.type==='ew')command=aiEWCommand(observation,command,decision.targetId);
    if(s.phase==='movement'&&['move','movement-done'].includes(command.type)&&!tractorTargetLink(s,ship.id)&&!sourceGrapple(s,ship.id)){
     if(isShadowOutpost(hullProfile(trial(ship).libraryId))){const hull=hullProfile(trial(ship).libraryId),e=effectiveCondition(trial(ship),s.turn),mounts=hull.weaponMounts.filter(m=>!e.destroyedSystems.includes(m.id)&&!trial(ship).powerAllocation?.deactivated?.includes(m.id));const pivot=aiOutpostPivot(observation,movementOptions(ship,s.turn,s.mapPreset),mounts,decision.targetId);command=pivot??{type:'movement-done'};decision.reason=pivot?'stationary-outpost-pivot':'stationary-outpost-hold';}
     else{const navigation=aiNavigationCommand(observation,command,decision.targetId);command=navigation.command;decision.reason=navigation.reason;}
    }
    if(command.type==='fire'){
     // This guard is the normal server declaration validator, not an AI input.
     // It can reject a proposed shot but cannot expose hidden orders to policy.
     const units=attackShips(s).flatMap(u=>{if(u.owner_id===id||!inDarkMatter(s,u))return [u];const contact=darkMatterContact(s,id,u.id);return contact?[{...u,q:contact.q,r:contact.r}]:[];});
     const validateShot=shot=>{try{validateFireDeclaration({playerId:id,ships:units,fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,blockingHexes:terrainBlockingHexes(s.scenario)});return true;}catch(e){if(e instanceof RangeError)return false;throw e;}};
     const validateOrders=orders=>{try{prepareModernFire({ship:units.find(x=>x.id===ship.id),ships:units,trial:trial(ship),turn:s.turn,orders,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});return true;}catch(e){if(e instanceof RangeError)return false;throw e;}};
     const trace=stepOnly?[]:null;
     const heldValues=new Map();
     command=aiFireCommand(observation,command,rankAITargets(observation),decision.targetId,{validateShot,validateOrders,trace,heldValues});
     const offensiveBefore=trace?structuredClone(command.fire?.shots??[]):null;
     const threats=incomingBallisticThreats(s.ballisticSalvos,s.turn,ship.id);
     const fighterCoverage=new Map();
     if(shipAIRole(hullProfile(trial(ship).libraryId))==='stationary-combat'){
      const fighterUnits=attackShips(s);
      aiFighterBallisticAssignments(fighterUnits.filter(f=>f.owner_id===id&&f.kind==='fighter-flight'),s.fighterOrders?.[id]??[],ballisticFighterAttacks(s,fighterUnits,id),s.turn,s.scenario?.firstOneRules??{},fighterCoverage);
     }
     command=aiReserveBallisticDefence(observation,command,threats,validateShot,heldValues,fighterCoverage);
     if(trace)journal.push({type:'research_fire_plan',turn:s.turn,shipId:ship.id,ew:structuredClone(trial(ship).ewAllocation??null),condition:effectiveCondition(trial(ship),s.turn),position:{q:ship.q,r:ship.r,facing:ship.facing},targets:observation.enemies,threats,fighterCoverage:Object.fromEntries(fighterCoverage),offensiveBefore,finalShots:structuredClone(command.fire?.shots??[]),trace});
      const bomb=shadowBombLaunchOptions(s,ship);
      if(bomb?.ready)command=aiShadowBombFire(observation,command,bomb,decision.targetId,{validateOrder:order=>{try{validateShadowBombOrder(s,ship,order);return true;}catch(e){if(e instanceof RangeError)return false;throw e;}}});
    }
   }else if(!decision)decision={command:null,reason:'required-passive-action'};
  }
  const decisionTurn=s.turn,decisionPhase=s.phase,targets=s.aiTargets;
  if(command.type==='power'&&ship&&trial(ship).shadowCloud?.exposure?.inside)command={...command,extraEW:0,extraJumpRecharge:0,doubleArm:[]};
  s=executeCommand(s,id,command,die);journal.push(...s.journal);
  if(targetShipId){s.aiTargets={...targets};if(decision.targetId)s.aiTargets[targetShipId]=decision.targetId;else delete s.aiTargets[targetShipId];}
  else if(targets)s.aiTargets={...targets};
  if(decision)journal.push({turn:decisionTurn,phase:decisionPhase,type:'ai_decision',playerId:id,action:command.type,reason:decision.reason});
  if(stepOnly){s.journal=journal;return s;}
  journal.push({turn:s.turn,phase:s.phase,type:'passive_action_completed',playerId:id,action:command.type});
 }
 if(s.aiPlayers){s.journal=journal;return s;}
 fail('Passive opponent action limit reached');
}
