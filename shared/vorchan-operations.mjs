const shuttleSourceDefence=([fore,side])=>({forward:fore,aft:fore,port:side,starboard:side});
import {hasIndependentBays,hangarBayStates,configuredCarrierHull,bayFits} from './hangar-bays.mjs';
import {initialiseCarrierBayAssignments,carrierBayOptions,validateCarrierBayOrders} from './carrier-bay-operations.mjs';
import {thresholdExplanation} from './roll-presentation.mjs';
import {fighterRepairOccupants} from './fighter-repair.mjs';
import {fighterHangarOptions,validateFighterHangar,applyFighterHangar,interruptFighterHangar} from './fighter-hangar.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {upgradeEliteShuttles,isEliteArmedShuttle} from './elite-shuttle.mjs';
import {damagedHangarRate,interruptHangarOperations} from './hangar-duration.mjs';
import {boardingPurchase,createBreachingPods,isBreachingPod,podReloadOptions,podReloadDuration,validatePodReload,applyPodReload} from './breaching-pod-rules.mjs';
import {attachedPod} from './breaching-pod-battle.mjs';
import {sourceGrapple,targetGrapples,leaveWithGrapples} from './grappling-claw-battle.mjs';
import {marineLoadOptions,validateMarineLoad,loadMarines} from './boarding-battle.mjs';
import {crewQuality,crewJumpDelay,crewHangarRate} from './crew-rules.mjs';
import {carrierLifeboats} from './civilian-systems.mjs';
import {scopedDice} from './dice.mjs';
import {tractorTargetLink,tractorCaptureOptions,boardTractorCraft,tractorSourceLink} from './battle-tractors.mjs';
import {carrierFlyers,isCombatFlyer,shuttleBoxes,carrierArmedShuttleProfile} from './flyer-shuttle.mjs';
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
// Compendium: Jump Engines / Opening, Closing and Maintaining a Jump Point;
// Hangars / Launching and Landing; Fighter/Shuttle Movement. Vorchan v3 SCS.
import {hexDistance} from './phases.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {smallCraftTurnCost} from './hyperspace-currents.mjs';
import {DEFAULT_MAP_ENVIRONMENT} from './map-environment.mjs';
export const jumpDestination=environment=>environment==='hyperspace'?'normal-space':'hyperspace';
import {effectiveCondition,SYSTEMS} from './ship-condition.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
export const SHUTTLE=Object.freeze({id:'centauri-unarmed-shuttle',thrust:4,boxes:10,armour:0,defence:{forward:8,aft:8,port:10,starboard:10},initiativeBonus:9,turnFraction:1/3});
const fail=m=>{throw new RangeError(m);};
const log=(s,type,data)=>s.journal.push({turn:s.turn,phase:s.phase,type,...data});
export const activeShuttles=s=>(s.shuttles||[]).filter(x=>x.status==='deployed'&&x.escapedTurn!==s.turn);
export const activeFighterFlights=s=>(s.fighterFlights||[]).filter(x=>x.status==='deployed'&&x.escapedTurn!==s.turn&&fighterFlightStatus(x).activeCount>0);
export const activeSmallCraft=s=>[...activeShuttles(s),...activeFighterFlights(s)];
export const currentMover=s=>s.operations?(s.unitMoveOrder||[]).map(id=>[...s.ships,...activeSmallCraft(s)].find(x=>x.id===id)).find(x=>x&&!x.withdrawn&&!s.unitLocks?.[x.id]&&tractorTargetLink(s,x.id)?.kind!=='capture'):null;
export function enableOperations(s){
 s.operations=true;if(s.scenario)s.scenario={...s.scenario,scope:'Ship weapons, EW, movement, damage, criticals, jump points, armed/unarmed shuttles and Larisi crash-landing sabotage. Breaching pods use registered racial equipment profiles; legacy saved pods retain their stats. General ramming is not enabled.'};s.jumpPoints??=[];s.lastHexEntry??={};
 s.shuttles??=s.ships.flatMap(ship=>Array.from({length:hullProfile(ship.public_state?.libraryId)?.shuttles??2},(_,i)=>i+1).map(n=>({id:ship.id+'-shuttle-'+n,kind:'shuttle',owner_id:ship.owner_id,carrierId:ship.id,label:ship.label+' · Shuttle '+n,slot:n,stats:{...SHUTTLE,thrust:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleThrust??4,armour:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleArmour??0,boxes:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleDamageBoxes??10,...(hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleDefence?{defence:shuttleSourceDefence(hullProfile(ship.public_state?.libraryId).hangar.shuttleDefence)}:{})},status:'aboard',damage:0,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0})));
 if(!s.podComplementInitialised){for(const ship of s.ships){const t=ship.private_state.trial,hull=configuredCarrierHull(hullProfile(ship.public_state.libraryId),t.hangarConversions),f=t.fighterComplement?.reduce((n,x)=>n+x.fighters.length,0)??0,p=boardingPurchase(hull,t.boarding??{},f,t.combatFlyers??0);if(p.count){const removed=s.shuttles.filter(x=>x.carrierId===ship.id).slice(0,p.shuttles).map(x=>x.id);s.shuttles=s.shuttles.filter(x=>!removed.includes(x.id));s.shuttles.push(...createBreachingPods(ship,p));}}s.podComplementInitialised=true;}
 if(!s.eliteShuttleComplementInitialised){for(const ship of s.ships){const upgraded=upgradeEliteShuttles(ship,hullProfile(ship.public_state.libraryId),s.shuttles);for(const craft of upgraded)s.shuttles[s.shuttles.findIndex(x=>x.id===craft.id)]=craft;}s.eliteShuttleComplementInitialised=true;}
 // Fixed civilian complements use the same lifecycle, without creating ordinary shuttle substitutes.
 if(!s.lifeboatComplementInitialised){for(const ship of s.ships)for(const craft of carrierLifeboats(ship,hullProfile(ship.public_state?.libraryId)))if(!s.shuttles.some(x=>x.id===craft.id))s.shuttles.push(craft);s.lifeboatComplementInitialised=true;}
 // Purchased armed shuttles are individual craft in the same lifecycle.
 if(!s.flyerComplementInitialised){
  for(const ship of s.ships){const hull=configuredCarrierHull(hullProfile(ship.public_state?.libraryId),ship.private_state.trial.hangarConversions);for(const f of carrierFlyers(ship,hull,ship.private_state.trial.combatFlyers??0))if(!s.shuttles.some(x=>x.id===f.id))s.shuttles.push(f);}
  s.flyerComplementInitialised=true;
 }
 s.fighterFlights??=s.ships.flatMap(ship=>(ship.private_state.trial.fighterComplement||[]).map((flight,i)=>({...structuredClone(flight),id:ship.id+'-flight-'+(i+1),kind:'fighter-flight',owner_id:ship.owner_id,carrierId:ship.id,label:fighterFlightData(flight.flightType).name+' '+(i+1),status:'aboard',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0})));
 for(const x of s.ships){const t=x.private_state.trial,hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);initialiseCarrierBayAssignments(s,x,hull);t.jump??={readyTurn:1,powered:!t.powerAllocation?.reactorShutdown&&!t.powerAllocation?.deactivated?.includes('jump_aft_centre')};if(effectiveCondition(t,s.turn).shipDestroyed||!hasIndependentBays(hull)&&t.condition.damage.tracks.hangar.marked>=hullSystems(t.libraryId).find(x=>x.id==='hangar').boxes)for(const c of s.shuttles.filter(c=>c.carrierId===x.id&&c.status==='aboard')){c.status='destroyed';c.damage=shuttleBoxes(c);}}
 if(s.phase==='movement'&&!s.unitMoveOrder){s.unitMoveOrder=(s.moveOrder||s.ships.map(x=>x.owner_id)).map(id=>s.ships.find(x=>x.owner_id===id)?.id).filter(Boolean);s.unitLocks=Object.fromEntries(s.ships.filter(x=>s.locks[x.owner_id]).map(x=>[x.id,true]));}
 return s;
}
export function shuttleCombatUnit(x){return {...x,public_state:{libraryId:x.stats?.id??SHUTTLE.id,hullClass:'shuttle',rolled:!!x.rolled},private_state:{trial:{ewAllocation:{defensive:0,offensive:{}}}}};}
export function shuttleView(x){return {...x,public_state:{libraryId:x.stats?.id??SHUTTLE.id,hullClass:'shuttle',rolled:!!x.rolled,travelFacing:x.speed===0?null:movementHeading(x),condition:{shipDestroyed:x.status==='destroyed',commandDisabled:false},damage:{shuttleDamage:x.damage}},stats:x.stats||SHUTTLE};}
export function jumpAvailability(s,ship){
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn),j=t.jump||{readyTurn:1};
 if(!hullProfile(t.libraryId)?.jumpDelay)return {ready:false,reasons:['No Jump Engine'],risk:0};
 const reasons=[];
 if(e.shipDestroyed||ship.withdrawn)reasons.push('Ship Unavailable');
 if(e.powerOff||t.powerAllocation?.deactivated?.includes('jump_aft_centre'))reasons.push('Jump Engine Unpowered');
 if(e.destroyedSystems.includes('jump_aft_centre'))reasons.push('Jump Engine Destroyed');
 if(j.readyTurn>s.turn)reasons.push('Recharging Until Turn '+j.readyTurn);
 if(s.jumpPoints?.some(p=>p.shipId===ship.id&&p.status!=='closed'))reasons.push('Jump Point Already Open');
 return {ready:!reasons.length,reasons,risk:Math.floor((t.condition.damage.tracks.jump_aft_centre.marked||0)*100/hullSystems(ship.private_state.trial.libraryId).find(x=>x.id==='jump_aft_centre').boxes)};
}
export function hangarOptions(s,ship){
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn),m=t.movement?.state||{};
 const hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions),independent=hasIndependentBays(hull);
 const capacity=independent?e.hangarCapacity:e.destroyedSystems.includes('hangar')?0:Math.max(0,hullSystems(t.libraryId).find(x=>x.id==='hangar').boxes-t.condition.damage.tracks.hangar.marked);
 const aboard=(s.shuttles||[]).filter(x=>x.carrierId===ship.id&&x.status==='aboard');
 const reasons=[];
 if(e.shipDestroyed||ship.withdrawn)reasons.push('Carrier Unavailable');
 if(e.powerOff||t.jump?.maintaining||!independent&&t.powerAllocation?.deactivated?.includes('hangar'))reasons.push('Hangar Unpowered');
 if(!capacity)reasons.push('Hangar Destroyed');
 if(m.pivotTurn===s.turn||m.agileRollTurn===s.turn||m.rollStartedTurn===s.turn||m.history?.some(x=>x.type?.startsWith('roll')||x.type==='agile-roll')||m.pivotInProgress||m.rollInProgress||m.pivotActive)reasons.push('Carrier Pivoted Or Rolled This Turn');
 const baseRate=damagedHangarRate(hull?.hangarRate??2,t.condition.effects.hangarCollapse),quality=crewQuality(hull);
 const complement=(s.shuttles??[]).filter(x=>x.carrierId===ship.id&&['aboard','deployed'].includes(x.status)).length+(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&['aboard','deployed'].includes(f.status)).reduce((n,f)=>n+fighterFlightStatus(f).activeCount,0);
 const bays=independent?hangarBayStates(hull,t,{destroyedSystems:e.destroyedSystems,powerOff:e.powerOff,blocked:reasons.length>0}):null;
 if(bays&&t.automaticRecovery?.turn===s.turn)for(const b of bays){b.automaticRecoveries=t.automaticRecovery.bays[b.systemId]??0;b.rate=Math.max(0,b.rate-b.automaticRecoveries);}
 const rate=bays?bays.reduce((n,b)=>n+b.rate,0):quality==='standard'?baseRate:crewHangarRate(baseRate,complement,quality);
 if(!rate&&(!bays||!bays.some(b=>b.available)))reasons.push('Launch / Recovery Rate Reduced To Zero');
 const heading=x=>Math.abs(x.speed)===0?null:movementHeading(x);
 const recover=activeShuttles(s).filter(x=>!attachedPod(x)&&(!isBreachingPod(x)||x.originalCarrierId===ship.id)&&!tractorTargetLink(s,x.id)&&x.owner_id===ship.owner_id&&(!isCombatFlyer(x)||x.carrierId===ship.id&&(isEliteArmedShuttle(x)||x.craftType===carrierArmedShuttleProfile(hull).id))&&(!hullProfile(t.libraryId)?.combatFlyers||isCombatFlyer(x))&&x.q===ship.q&&x.r===ship.r&&heading(x)===heading({...ship,motionFacing:m.motionFacing})&&Math.abs(x.speed)>=Math.abs(ship.speed)&&Math.abs(x.speed)<=Math.abs(ship.speed)+(x.stats?.thrust??SHUTTLE.thrust));
 const fighterAboard=(s.fighterFlights||[]).filter(x=>x.carrierId===ship.id&&x.status==='aboard');
 const fighterSlots=fighterAboard.flatMap(f=>[...fighterFlightStatus(f).activeSlots,...fighterRepairOccupants(f).map(x=>x.slot)].map(slot=>({id:f.id+':'+slot,flightId:f.id,slot,label:f.label+' · Fighter '+slot})));const prisoners=(s.shuttles??[]).filter(x=>x.status==='captured'&&x.capturedBy===ship.id);const lossOptions=[...aboard.map(x=>({id:x.id,label:x.label})),...prisoners.map(x=>({id:x.id,label:x.label})),...fighterSlots];
 const result={fighterSupport:fighterHangarOptions(s,ship,hull,!reasons.length,bays),podReload:podReloadOptions(s,ship),podReloadTurns:podReloadDuration(ship),marineLoad:marineLoadOptions(s,ship),tractorRecover:tractorCaptureOptions(s,ship),fighterSlots,lossOptions,fighterAboard:fighterAboard.filter(x=>fighterFlightStatus(x).activeCount).map(x=>({id:x.id,label:x.label,count:fighterFlightStatus(x).activeCount})),capacity,rate,aboard:aboard.map(x=>x.id),recover:recover.map(x=>x.id),lossRequired:Math.max(0,lossOptions.length-capacity),reasons,available:!reasons.length};
 if(bays){Object.assign(result,carrierBayOptions(s,ship,hull,bays,result));result.lossRequired=result.bays.reduce((n,b)=>n+b.lossRequired,0);result.lossOptions=result.bays.flatMap(b=>b.occupants);}
 return result;
}
export function applyHangar(s,ship,{launch=[],recover=[],loss=[],launchFighters=[],tractorRecover=[],marineLoad=[],podReload=[],recoverFighters=[],replacePilots=[],recombineFlights=[],reloadAmmo=[],recoveryBays={}}){
 const o=hangarOptions(s,ship),unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
 if(![launch,recover,loss,launchFighters,tractorRecover].every(unique))fail('Invalid hangar selection');
 const fighterService=validateFighterHangar(s,ship,o,{recoverFighters,replacePilots,recombineFlights,reloadAmmo,launchFighters,loss});
 if(loss.length!==o.lossRequired||loss.some(id=>!o.lossOptions.some(x=>x.id===id)))fail('Select the craft lost with occupied hangar boxes');
 const selected=launchFighters.map(id=>o.fighterAboard.find(x=>x.id===id));
 if(selected.some(x=>!x||!x.count))fail('Fighter flight is not eligible for launch');
 const fighterCount=selected.reduce((n,x)=>n+x.count-loss.filter(id=>id.startsWith(x.id+':')).length,0);
 if((launch.length||recover.length||fighterCount||tractorRecover.length||recoverFighters.length)&&(!o.available||launch.length+recover.length+fighterCount+tractorRecover.length+recoverFighters.length>o.rate))fail(o.reasons.join('; ')||'Hangar launch / recovery rate exceeded');
 if(launch.some(id=>!o.aboard.includes(id)||loss.includes(id))||recover.some(id=>!o.recover.includes(id)))fail('Shuttle is not eligible for this hangar action');
 if(o.lossOptions.length-loss.length-launch.length-fighterCount+recover.length+tractorRecover.length+recoverFighters.length>o.capacity)fail('Insufficient intact hangar boxes');
 if(tractorRecover.some(id=>!o.tractorRecover.some(x=>x.id===id)))fail('Illegal tractor recovery');
 const hull=configuredCarrierHull(hullProfile(ship.private_state.trial.libraryId),ship.private_state.trial.hangarConversions);
 const bayPlan=validateCarrierBayOrders(hull,o,{loss,launch,launchFighters,recover,tractorRecover,recoverFighters,recoveryBays});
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
  const final=[...(s.shuttles??[]).filter(x=>x.carrierId===ship.id&&x.status==='aboard'&&!loss.includes(x.id)&&!launch.includes(x.id)),...recover.map(id=>s.shuttles.find(x=>x.id===id)),...tractorRecover.map(id=>s.shuttles.find(x=>x.id===id))];
  const special=final.filter(x=>isCombatFlyer(x)&&!isEliteArmedShuttle(x)),ordinary=final.filter(x=>(!isCombatFlyer(x)||isEliteArmedShuttle(x))&&(!isBreachingPod(x)||x.podSlot==='shuttles'));
  if(special.some(x=>x.craftType!==carrierArmedShuttleProfile(hull).id)||special.length+final.filter(x=>isBreachingPod(x)&&x.podSlot==='assault').length>hull.hangar.assaultShuttles||ordinary.length>hull.hangar.shuttles)fail('Incompatible or full dedicated shuttle bay');
 }
 validatePodReload(s,ship,podReload,launch,loss,o.available);if(podReload.length+marineLoad.length>(ship.private_state.trial.marineReserve??hull.marineComplement??0))fail('Insufficient Marine reserve');
 validateMarineLoad(s,ship,marineLoad,launch,loss);loadMarines(s,ship,marineLoad);applyPodReload(s,ship,podReload);if(o.bays){for(const b of o.bays.filter(b=>!b.available)){interruptHangarOperations(s,ship,b.systemId);interruptFighterHangar(s,ship,b.systemId);}}else if(!o.available){interruptHangarOperations(s,ship);interruptFighterHangar(s,ship);}
 for(const id of loss){const x=s.shuttles.find(x=>x.id===id);if(x){x.status='destroyed';x.damage=shuttleBoxes(x);log(s,'shuttle_lost_in_hangar',{shipId:ship.id,shuttleId:id});}else{const entry=o.fighterSlots.find(x=>x.id===id),f=s.fighterFlights.find(x=>x.id===entry.flightId),craft=f.fighters.find(x=>x.slot===entry.slot);craft.destroyed=true;craft.damage=fighterFlightData(f.flightType).structureBoxes;if(!fighterFlightStatus(f).activeCount&&!fighterRepairOccupants(f).length)f.status='destroyed';log(s,'fighter_lost_in_hangar',{shipId:ship.id,flightId:f.id,slot:entry.slot});}}
 for(const id of launch){const x=s.shuttles.find(x=>x.id===id);Object.assign(x,{status:'deployed',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state.motionFacing??ship.facing,speed:ship.speed,launchedTurn:s.turn,movement:{turn:s.turn,remaining:0,spent:0,started:true,turnDelay:0,extendedTurn:null}});s.lastHexEntry[x.id]=s.lastHexEntry[ship.id];log(s,'shuttle_launched',{shipId:ship.id,shuttleId:id,q:x.q,r:x.r,facing:x.facing,speed:x.speed});}
 for(const id of recover){Object.assign(s.shuttles.find(x=>x.id===id),{status:'aboard',carrierId:ship.id,recoveredTurn:s.turn,hangarInterruptedTurns:0,hangarInterruptedTurn:null,...(bayPlan?{hangarBayId:bayPlan.destinations[id]}:{})});log(s,'shuttle_recovered',{shipId:ship.id,shuttleId:id});}
 for(const id of launchFighters){const x=s.fighterFlights.find(x=>x.id===id);if(!fighterFlightStatus(x).activeCount)continue;Object.assign(x,{status:'deployed',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state.motionFacing??ship.facing,speed:ship.speed,launchedTurn:s.turn});s.lastHexEntry[x.id]=s.lastHexEntry[ship.id];log(s,'fighter_flight_launched',{shipId:ship.id,flightId:id,count:fighterFlightStatus(x).activeCount,q:x.q,r:x.r,facing:x.facing,speed:x.speed});}
 for(const id of tractorRecover){boardTractorCraft(s,ship,id);if(bayPlan)s.shuttles.find(x=>x.id===id).hangarBayId=bayPlan.destinations[id];}
 applyFighterHangar(s,ship,o,fighterService,log);
 if(launch.length||recover.length||fighterCount||tractorRecover.length||recoverFighters.length)ship.private_state.trial.hangarActionTurn=s.turn;
}
export function jumpCheck(s,ship,die){
 const marked=ship.private_state.trial.condition.damage.tracks.jump_aft_centre.marked,boxes=hullSystems(ship.private_state.trial.libraryId).find(x=>x.id==='jump_aft_centre').boxes,risk=Math.floor(marked*100/boxes);
 if(!risk)return null;
 const roll=scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Jump Engine Check',presentation:thresholdExplanation({title:'Jump Engine Check Results',threshold:risk,lines:[marked+' Of '+boxes+' Jump Engine Boxes Damaged','Explosion Risk: '+risk+'%'],success:'Engine Explodes; Ship Destroyed',failure:'Engine Survives'})})(100),exploded=roll<=risk,result={roll,risk,exploded};
 ship.private_state.trial.jump.lastCheck={turn:s.turn,...result};
 if(exploded){ship.private_state.trial.condition.damage.shipDestroyed=true;for(const p of s.jumpPoints.filter(p=>p.shipId===ship.id&&p.status!=='closed'))p.forcedClose=true;}
 log(s,'jump_engine_check',{shipId:ship.id,...result});return result;
}
export function openJumpPoint(s,ship,{q,r,facing},die){
 const a=jumpAvailability(s,ship),bounds=MAP_PRESETS[s.mapPreset];
 if(!a.ready)fail(a.reasons.join('; '));
 if(![q,r,facing].every(Number.isInteger)||facing<0||facing>5||!boardContains(bounds,{q,r})||hexDistance(ship,{q,r})>4)fail('Choose a jump-point hex within four hexes and an entry side');
 if(s.jumpPoints.some(p=>p.status!=='closed'&&p.q===q&&p.r===r))fail('A jump point already occupies that hex');
 const check=jumpCheck(s,ship,die);if(check?.exploded)return check;
 const p={id:ship.id+'-jump-'+s.turn,kind:'jump-point',shipId:ship.id,owner_id:ship.owner_id,label:ship.label+' · Jump Point',q,r,facing,openedTurn:s.turn,activeTurn:s.turn+1,status:'forming',sourceEnvironment:s.mapEnvironment??DEFAULT_MAP_ENVIRONMENT,destinationEnvironment:jumpDestination(s.mapEnvironment)};s.jumpPoints.push(p);log(s,'jump_point_opened',{shipId:ship.id,point:{...p}});return check;
}
export function checkPointRange(s,ship){for(const p of s.jumpPoints||[])if(p.shipId===ship.id&&p.status!=='closed'&&hexDistance(ship,p)>4)p.forcedClose=true;}
export function noteEntry(s,unit,from){if(unit.q!==from.q||unit.r!==from.r)s.lastHexEntry[unit.id]={q:from.q,r:from.r};}
export function entryOptions(s,unit){if(attachedPod(unit))return [];if(sourceGrapple(s,unit.id))return [];if(tractorSourceLink(s,unit.id)||tractorTargetLink(s,unit.id))return [];return (s.jumpPoints||[]).filter(p=>p.status==='open'&&p.activeTurn<=s.turn&&(!p.sourceEnvironment||p.sourceEnvironment===(s.mapEnvironment??DEFAULT_MAP_ENVIRONMENT))&&p.q===unit.q&&p.r===unit.r&&(()=>{const from=s.lastHexEntry?.[unit.id],edge=advanceHex(p,p.facing);return from&&from.q===edge.q&&from.r===edge.r;})());}
export function enterJump(s,unit,id){
 if(tractorSourceLink(s,unit.id)||tractorTargetLink(s,unit.id))fail('Release tractor before jump entry');
 const p=entryOptions(s,unit).find(p=>p.id===id);if(!p)fail('Enter an active jump point through its marked entry side');
 if(unit.kind==='shuttle'||unit.kind==='fighter-flight')unit.status='escaped';else{unit.withdrawn=true;unit.escaped=true;}
 unit.escapedTo=p.destinationEnvironment??jumpDestination(s.mapEnvironment);if(targetGrapples(s,unit.id).length)leaveWithGrapples(s,unit);
 if(unit.movement)unit.movement.remaining=0;
 if(unit.private_state?.trial.movement)unit.private_state.trial.movement.state.remaining=0;
 const own=s.jumpPoints.find(p=>p.shipId===unit.id&&p.status!=='closed');if(own)own.forcedClose=true;
 log(s,'unit_entered_jump_point',{shipId:unit.id,pointId:p.id,destinationEnvironment:unit.escapedTo});
}
export function closePoint(s,p){p.status='closed';const ship=s.ships.find(x=>x.id===p.shipId),t=ship.private_state.trial;const hull=hullProfile(t.libraryId);const readyTurn=s.turn+crewJumpDelay(hull.jumpDelay,crewQuality(hull));t.jump.readyTurn=readyTurn;t.jump.maintaining=false;log(s,'jump_point_closed',{shipId:p.shipId,pointId:p.id,readyTurn});}
export function vortexClosure(s,ship,maintain){
 if(typeof maintain!=='boolean')fail('Choose whether to maintain the jump point');
 const p=s.jumpPoints.find(p=>p.shipId===ship.id&&p.status==='open');if(!p)fail('No active jump point');
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn);
 if(maintain&&(p.forcedClose||ship.withdrawn||e.shipDestroyed||e.powerOff||e.destroyedSystems.includes('jump_aft_centre')||hexDistance(ship,p)>4||s.turn>=p.activeTurn+3))fail('This jump point must close');
 if(maintain){t.jump.maintaining=true;log(s,'jump_point_maintained',{shipId:ship.id,pointId:p.id});}else closePoint(s,p);
}
export function newShuttleMovement(x,turn=(x.movement?.turn||0)+1){x.combatPivoted=false;x.movement={remaining:Math.abs(x.speed),spent:0,started:false,turnDelay:x.movement?.turnDelay||0,slideDirection:null,normalSinceSlide:true,turn,extendedTurn:x.movement?.extendedTurn||null};}
export function moveShuttle(x,action){
 const n=structuredClone(x),m=n.movement,costs={advance:0,speed:Math.abs(action.change),turn:smallCraftTurnCost(n)+(action.shortenBy||0),slide:1,pivot:Math.abs(action.steps),roll:1,'extended-start':action.initialThrust,'extended-complete':m.extendedTurn?m.extendedTurn.totalCost-m.extendedTurn.initialThrust:NaN,'extended-cancel':0};
 if(action.type==='turn'&&action.steps!==undefined&&action.steps!==1)fail('Shuttles cannot snap turn');
 if(!m||!Object.hasOwn(costs,action.type))fail('Invalid shuttle manoeuvre');
 if(m.extendedTurn&&!['advance','extended-complete','extended-cancel'].includes(action.type))fail('Complete The Extended Shuttle Turn First');
 const cost=costs[action.type];if(!Number.isInteger(cost)||cost<0||m.spent+cost>(n.stats?.thrust??SHUTTLE.thrust))fail('Insufficient shuttle thrust');
 const heading=movementHeading(n),offset=(n.facing-n.motionFacing+6)%6;
 if(action.type==='speed'){
  if(m.started||!Number.isInteger(action.change)||action.change===0||![0,3].includes(offset))fail('Change shuttle speed before movement, while aligned with travel');
  const oldDelay=Math.ceil(Math.abs(n.speed)/3),since=Math.max(0,oldDelay-m.turnDelay);n.speed+=action.change;if(m.turnDelay)m.turnDelay=Math.max(0,Math.ceil(Math.abs(n.speed)/3)-since);m.remaining=Math.abs(n.speed);
 }else if(action.type==='advance'){
  if(m.extendedTurn&&m.extendedTurn.startedTurn!==m.turn)fail('Complete The Extended Shuttle Turn Before Moving');
  if(m.remaining<1)fail('No shuttle movement remains');Object.assign(n,advanceHex(n,heading));m.remaining--;m.turnDelay=Math.max(0,m.turnDelay-1);m.normalSinceSlide=true;
 }else if(action.type==='turn'){
  if(![-1,1].includes(action.direction)||m.turnDelay)fail('Shuttle turn delay is not satisfied');
  if(!Number.isInteger(action.shortenBy||0)||(action.shortenBy||0)<0||(action.shortenBy||0)>Math.max(0,Math.ceil(Math.abs(n.speed)/3)-1))fail('Invalid Shuttle Turn Shortening');
  const travel=(heading+action.direction+6)%6;n.facing=travel;n.motionFacing=travel;n.speed=Math.abs(n.speed);m.turnDelay=Math.ceil(Math.abs(n.speed)/3)-(action.shortenBy||0);
 }else if(action.type==='slide'){
  if(![-1,1].includes(action.direction)||!m.remaining||m.normalSinceSlide===false||m.slideDirection!==null&&m.slideDirection!==action.direction)fail('Invalid consecutive shuttle slide');
  Object.assign(n,advanceHex(n,(heading+action.direction+6)%6));m.remaining--;m.turnDelay=Math.max(0,m.turnDelay-1);m.slideDirection=action.direction;m.normalSinceSlide=false;
 }else if(action.type==='pivot'){
  if(!Number.isInteger(action.steps)||!action.steps||Math.abs(action.steps)>3)fail('Invalid shuttle pivot');n.facing=(n.facing+action.steps+6)%6;if((n.facing-n.motionFacing+6)%6===3){n.motionFacing=n.facing;n.speed=-n.speed;}
 }else if(action.type==='extended-start'){
  const totalCost=smallCraftTurnCost(n);
  if(m.started||m.turnDelay||![-1,1].includes(action.direction)||totalCost<2||action.initialThrust<Math.ceil(totalCost/4)||action.initialThrust>=totalCost)fail('Invalid Extended Shuttle Turn');
  m.extendedTurn={totalCost,initialThrust:action.initialThrust,direction:action.direction,startedTurn:m.turn};
 }else if(action.type==='extended-complete'){
  const ext=m.extendedTurn;if(!ext||ext.startedTurn!==m.turn-1||m.started)fail('Complete The Extended Turn At The Start Of Next Movement');
  const travel=(heading+ext.direction+6)%6;n.facing=travel;n.motionFacing=travel;n.speed=Math.abs(n.speed);m.turnDelay=Math.ceil(Math.abs(n.speed)/3);m.extendedTurn=null;
 }else if(action.type==='extended-cancel'){
  const ext=m.extendedTurn;if(!ext||ext.startedTurn!==m.turn-1||m.started||ext.totalCost-ext.initialThrust<=(n.stats?.thrust??4))fail('Only An Impossible Extended Turn Can Be Cancelled');m.extendedTurn=null;
 }else n.rolled=!n.rolled;
 m.spent+=cost;m.started=true;return n;
}
export function shuttleMovementOptions(x){
 const max=x.stats?.thrust??SHUTTLE.thrust;
 const actions=[{type:'advance'},{type:'turn',direction:-1},{type:'turn',direction:1},{type:'slide',direction:-1},{type:'slide',direction:1},{type:'roll'},{type:'extended-complete'},{type:'extended-cancel'},...[-3,-2,-1,1,2,3].map(steps=>({type:'pivot',steps})),...Array.from({length:max*2+1},(_,i)=>i-max).filter(Boolean).map(change=>({type:'speed',change}))];
 for(const direction of [-1,1])for(let initialThrust=Math.ceil(smallCraftTurnCost(x)/4);initialThrust<smallCraftTurnCost(x)&&initialThrust<=max;initialThrust++)actions.push({type:'extended-start',direction,initialThrust});
 for(const direction of [-1,1])for(let shortenBy=1;shortenBy<Math.ceil(Math.abs(x.speed)/3)&&shortenBy<max;shortenBy++)actions.push({type:'turn',direction,shortenBy});
 return actions.flatMap(action=>{try{const next=moveShuttle(x,action);return [{action,next,cost:next.movement.spent-x.movement.spent}];}catch{return [];}});
}

export function newFighterMovement(x,turn){newShuttleMovement(x,turn);x.movement.turnDelay=0;x.thrustUsed=0;x.jinking=0;x.combatPivoted=false;}
export function moveFighter(x,action){
 const n=structuredClone(x),m=n.movement,d=fighterOperationalStats(n),heading=movementHeading(n);
 if(!m||!action)fail('Invalid fighter manoeuvre');
 let cost=0;
 switch(action.type){
 case 'speed':if(m.started||!Number.isInteger(action.change)||!action.change||![0,3].includes((n.facing-n.motionFacing+6)%6))fail('Change speed before movement while aligned');cost=Math.abs(action.change);n.speed+=action.change;m.remaining=Math.abs(n.speed);break;
 case 'advance':if(m.remaining<1)fail('No movement remains');Object.assign(n,advanceHex(n,heading));m.remaining--;m.normalSinceSlide=true;break;
 case 'turn':{const steps=action.steps??action.direction;if(!Number.isInteger(steps)||!steps||Math.abs(steps)>3)fail('Invalid fighter turn');cost=smallCraftTurnCost(n)*Math.abs(steps);n.facing=(heading+steps+6)%6;n.motionFacing=n.facing;n.speed=Math.abs(n.speed);break;}
 case 'slide':if(![-1,1].includes(action.direction)||!m.remaining||!m.normalSinceSlide||m.slideDirection!==null&&m.slideDirection!==action.direction)fail('Invalid slide');cost=1;Object.assign(n,advanceHex(n,(heading+action.direction+6)%6));m.remaining--;m.slideDirection=action.direction;m.normalSinceSlide=false;break;
 case 'pivot':if(!Number.isInteger(action.steps)||!action.steps||Math.abs(action.steps)>3)fail('Invalid pivot');cost=Math.abs(action.steps);n.facing=(n.facing+action.steps+6)%6;break;
 case 'jink':if(!Number.isInteger(action.levels)||action.levels<1||(n.jinking??0)+action.levels>d.jinkingLimit)fail('Invalid jinking level');cost=action.levels;n.jinking=(n.jinking??0)+cost;break;
 case 'roll':cost=1;n.rolled=!n.rolled;break;
 default:fail('Invalid fighter manoeuvre');
 }
 if(m.spent+cost>d.freeThrust)fail('Insufficient fighter thrust');m.spent+=cost;n.thrustUsed=m.spent;if(action.type!=='jink')m.started=true;return n;
}
export function fighterMovementOptions(x){
 const d=fighterOperationalStats(x),actions=[{type:'advance'},{type:'roll'},...Array.from({length:d.jinkingLimit},(_,i)=>({type:'jink',levels:i+1})),...[-3,-2,-1,1,2,3].flatMap(steps=>[{type:'turn',steps},{type:'pivot',steps}]),...[-1,1].map(direction=>({type:'slide',direction})),...Array.from({length:d.freeThrust*2+1},(_,i)=>i-d.freeThrust).filter(Boolean).map(change=>({type:'speed',change}))];
 return actions.flatMap(action=>{try{const next=moveFighter(x,action);return [{action,next,cost:next.movement.spent-x.movement.spent}];}catch{return [];}});
}

export function fighterCombatPivot(x,steps){if(!Number.isInteger(steps)||!steps||Math.abs(steps)>3||!x.movement||x.movement.remaining!==0||x.combatPivoted)fail('Invalid combat pivot');const cost=2*Math.abs(steps);if(x.movement.spent+cost>fighterOperationalStats(x).freeThrust)fail('Insufficient fighter thrust');const n=structuredClone(x);n.facing=(n.facing+steps+6)%6;n.movement.spent+=cost;n.thrustUsed=n.movement.spent;n.combatPivoted=true;return n;}
