import {meteorPendingView} from './terrain-meteor-strikes.mjs';
import {cssConventionalDefencesSupported,apparentAdaptiveArmour} from './chameleon-defences.mjs';
// Server-provisioned, ship-only research mode. Never enabled by a client,
// fleet purchase, production start, or a normal CSS save. A complete ordinary
// game view is still required before release.
import {diceRequestView} from './battle-dice.mjs';
import {privatePhaseActor,privatePhaseView} from './battle-private-phases.mjs';
import {hasBattleChameleon,projectedChameleonShip} from './battle-chameleon.mjs';
import {buildCSSPrivatePreview,cssJumpPointView} from './chameleon-privacy.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {requiredActors,executeBattle} from './automated-battle.mjs';
import {attackId} from './weapon-resolution.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {cssReplayMode} from './chameleon-combat.mjs';
import {activeSmallCraft,currentMover,jumpAvailability,entryOptions} from './vorchan-operations.mjs';
import {fighterExchangePrompt} from './fighter-combat.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {fighterDefensiveReserve} from './fighter-defensive-fire.mjs';
import {selectFighterWeapon} from './fighter-weapons.mjs';
import {effectiveCCEWReserve} from './elint.mjs';
import {closeCombatTargets} from './close-combat-ew.mjs';
import {ballisticBattleView} from './ballistic-battle.mjs';
import {ballisticDefenceView,incomingBallisticShips} from './ballistic-ship-tier.mjs';
import {cssBallisticTargetSupported,cssFighterBallisticSupported,cssImpactAlias,cssBallisticPublicId,cssBallisticSalvoView,cssBallisticAliasMap,cssBallisticLauncherSupported,cssBallisticOrderSupported,cssShipMissileTypes,cssMissileRackSupported,cssTorpedoSupported} from './chameleon-ballistics.mjs';
import {cssBoardingCraftSupported,cssBoardingContactsSafe,cssBoardingView} from './chameleon-boarding.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
import {flyerAttackId} from './flyer-fire.mjs';
import {tractorOptions} from './battle-tractors.mjs';
import {repairOptionsForOwner} from './battle-self-repair.mjs';
import {cssRealEquipmentSupported} from './chameleon-equipment-scope.mjs';
import {battleShieldDecisions,validateShieldDecisions} from './shield-decisions.mjs';
const fail=()=>{throw new RangeError('Action unavailable in the restricted battle');};
const trial=u=>u.private_state.trial;
const clone=x=>structuredClone(x);
const basicPhases=['power','initiative','ew_commit','ew_disruption','movement','fire_commit','fire_resolution'];
const fleetPhases=[...basicPhases,'jump_formation','vortex_closure','hangar','combat_pivot','fighter_orders','fighter_aspect','fighter_damage','close_combat_ew','ballistic_launch','boarding_approach','marine_attack','link_unlink','adjust'];
const allowedPhases=s=>s.cssInteractiveResearch===2?fleetPhases:basicPhases;
const units=s=>[...s.ships,...activeSmallCraft(s)];
// Only conventional ship/ordinary shuttle/Rutarian operations are currently
// reviewed for the extended coordinator. No client can set the version.
const fleetScope=s=>s.cssInteractiveResearch===2&&s.operations===true&&s.ships.length>=2&&s.ships.length<=34&&
 !(s.scenario?.terrainHazards??[]).length&&!(s.recoveryObjects??[]).length&&
 (s.shuttles??[]).every(cssBoardingCraftSupported)&&cssBoardingContactsSafe(s)&&
 (s.fighterFlights??[]).every(f=>f.flightType==='centauri-rutarian-v2-2e-sf'||cssFighterBallisticSupported(fighterFlightData(f.flightType).ammunitionWeapon?.id))&&
 (s.ballisticSalvos??[]).every(cssTorpedoSupported);

export function cssResearchInteractive(s){
 return s&&hasBattleChameleon(s)&&((s.cssInteractiveResearch===1&&s.operations!==true&&s.ships.length===2)||fleetScope(s))&&s.combatFlow==='automatic'&&!s.passivePlayerId&&s.mapEnvironment==='normal-space'&&(new Set(s.ships.map(u=>u.owner_id)).size===2||s.status==='finished'&&new Set(s.ships.map(u=>u.owner_id)).size<=2)&&s.ships.every(u=>{
  const t=trial(u),h=hullProfile(t.libraryId),apparent=t.chameleon?.disguiseHullId?hullProfile(t.chameleon.disguiseHullId):null;
  return h&&!isStarbase(h)&&!isOrbitalSatellite(h)&&(s.cssInteractiveResearch===2?cssRealEquipmentSupported(h,t.advancedSystems):!t.advancedSystems)&&(s.cssInteractiveResearch!==2||!h.scs.systems.some(x=>['aegis-sensor-pod','cargo'].includes(x.kind)))&&Object.keys(t.ballisticLaunchers??{}).every(id=>s.cssInteractiveResearch===2&&cssBallisticLauncherSupported(h.weaponMounts.find(m=>m.id===id)?.weaponId))&&(!chameleonDisguised(t.chameleon)||!h.scs.systems.some(x=>['self-repair','tractor','tractor-beam'].includes(x.kind)))&&(!apparent||cssConventionalDefencesSupported(apparent)&&(!apparent.adaptiveArmour&&!apparent.scs.systems.some(x=>['shield','jammer','shield-generator'].includes(x.kind))||!!t.chameleon.apparentDefences));
 });
}
// Public declarations describe weapon types; actual mount identifiers and
// gun numbering stay private. IDs are unrelated to the source mount.
function declarations(s){
 if(s.phase!=='fire_resolution'||s.combatStarted)return [];
 const fire=(s.declarations??[]).flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive')).map((shot,i)=>{
  const u=s.ships.find(x=>x.id===shot.shipId),h=hullProfile(trial(u).libraryId),m=h.weaponMounts.find(x=>x.id===shot.mountId);
  return {id:'decl-'+s.turn+'-'+(i+1),internalId:attackId(shot),shipId:u.id,targetId:shot.targetId,weaponId:m.weaponId,mode:shot.mode,order:shot.order};
 });
 const flights=activeSmallCraft(s).filter(x=>x.kind==='fighter-flight');
 const fighter=Object.values(s.fighterOrders??{}).flat().filter(o=>o.role!=='defensive').flatMap((o,i)=>{
  const source=flights.find(f=>f.id===o.attackerId),target=units(s).find(x=>x.id===o.targetId);
  if(!source||!target)return [];
  const w=selectFighterWeapon(fighterFlightData(source.flightType),source,s.turn,o.weaponId??'primary');
  return [{id:'flight-decl-'+s.turn+'-'+(i+1),internalId:JSON.stringify(['fighter-flight',source.id,s.turn,w.id]),shipId:source.id,targetId:target.id,weaponId:w.id,mode:'Fighter',interceptable:w.interceptable===true}];
 });
 const flyers=activeCombatFlyers(s);
 const individual=Object.values(s.flyerOrders??{}).flat().flatMap((o,i)=>{
  const source=flyers.find(f=>f.id===o.attackerId),target=units(s).find(u=>u.id===o.targetId);
  if(!source||!target)return [];
  return [{id:'craft-decl-'+s.turn+'-'+(i+1),internalId:flyerAttackId(source.id,s.turn,o.gun),shipId:source.id,targetId:target.id,weaponId:armedShuttleProfile(source).weapon.id,mode:'Individual',interceptable:true}];
 });
 return [...fire,...fighter,...individual];
}
function incomingDirections(s,playerId,attacks){
 const choices=new Map();
 for(const a of attacks){
  const source=units(s).find(u=>u.id===a.shipId),target=units(s).find(u=>u.id===a.targetId);
  if(!source||!target||target.owner_id!==playerId)continue;
  const f=facingDirections(source,target,{sameHexPrevious:s.approaches?.[source.id]?.[target.id]});
  if(f.requiresChoice)choices.set(source.id+':'+target.id,{id:source.id+':'+target.id,sourceId:source.id,targetId:target.id,choices:f.choices});
 }
 return [...choices.values()];
}
// Defender-only aliases are independent of the attacking mount. Include
// automatic collateral entries too, which do not appear in declarations().
function cssShieldOptions(s,playerId){
 if(s.phase!=='fire_resolution'||s.combatStarted)return [];
 return battleShieldDecisions(s,units(s),playerId).map((o,n)=>({...o,id:'shield-'+s.turn+'-'+(n+1)}));
}
const shieldChoiceView=o=>({id:o.id,sourceId:o.sourceId,targetId:o.targetId,choices:o.choices.map(c=>({id:c.id,strength:c.strength,absorptionDisabled:c.absorptionDisabled===true}))});
function translateShields(options,choices={}){
 if(!choices||typeof choices!=='object'||Array.isArray(choices)||Object.keys(choices).some(id=>!options.some(o=>o.id===id)))fail();
 return validateShieldDecisions(options,Object.fromEntries(options.filter(o=>Object.hasOwn(choices,o.id)).map(o=>[o.attackId,choices[o.id]])));
}
export function cssResearchView(s,playerId){
 if(!cssResearchInteractive(s))fail();
 const v=buildCSSPrivatePreview(s,playerId,{lookup:hullProfile,condition:effectiveCondition,requiredActors});
 const owns=s.ships.filter(u=>u.owner_id===playerId),attacks=declarations(s);
 // These fields are an owner's local trial, not a command checkpoint, firing
 // snapshot or opposing trial. No authoritative private data enters a mirror.
 const ownFields=['id','ownerId','libraryId','shipDataRevision','condition','movement','powerAllocation','ewAllocation','initiative','weaponReadiness','advancedSystems','guardianModes','tractorTowTargetLibraryId','ballisticLaunchers','marineReserve','marineCapture','marineHavoc','grappleMovement','grappleAttached','capturedWeaponsLocked','destroyedSystems','systemDamage','thrusterDamageBoxes','thrusterCriticalEffects','verifiedEngineThrustLoss','verifiedReactorPowerLoss','criticalDamageAdjudicated','activeCommandSystemId','jump','crew','officers','baseRotation','stable','rulesRevision','version'];
 for(const u of v.ships){
  const real=s.ships.find(x=>x.id===u.id),t=trial(real),own=u.owner_id===playerId;
  u.sameHexPrevious=clone(s.approaches?.[u.id]??{});
  if(!chameleonDisguised(t.chameleon)){if(real.public_state?.grappling)u.public_state.grappling=clone(real.public_state.grappling);if(real.public_state?.capture)u.public_state.capture=clone(real.public_state.capture);}
  if(own){
   const prior=u.private_state.trial;
   u.private_state={...u.private_state,trial:{...prior,...Object.fromEntries(ownFields.filter(k=>Object.hasOwn(t,k)).map(k=>[k,clone(t[k])]))}};
   u.public_state.condition=effectiveCondition(t,s.turn);
  }
  // Only announced EW, never the available output, unallocated power or
  // hidden critical/weapon information. Before EW is locked it stays private.
  if(['movement','fire_commit','fire_resolution'].includes(s.phase)&&t.ewAllocation?.turn===s.turn){
   u.public_state.ew={defensive:t.ewAllocation.defensive,offensive:clone(t.ewAllocation.offensive??{}),elint:clone(t.ewAllocation.elint??{})};
  }
 }
 const own=owns[0],reserves=(s.declarations??[]).filter(d=>d.playerId===playerId).flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive')).map(x=>({shipId:x.shipId,mountId:x.mountId,gun:x.gun}));
 const incoming=attacks.filter(a=>units(s).find(u=>u.id===a.targetId)?.owner_id===playerId).map(({internalId,...a})=>a);
 const fighterReserves=Object.values(s.fighterOrders??{}).flat().filter(o=>o.role==='defensive').flatMap(o=>{
  const flight=activeSmallCraft(s).find(f=>f.id===o.attackerId&&f.owner_id===playerId&&f.kind==='fighter-flight');
  return flight?fighterDefensiveReserve(flight,s.turn,o.weaponId??'primary').groups.map(g=>({id:g.id,flightId:flight.id,slot:g.slot,rating:g.rating,label:flight.label})):[];
 });
 const mover=s.operations?currentMover(s):null;
 const craftGroups=[...activeSmallCraft(s).filter(x=>x.kind==='fighter-flight'),...activeSmallCraft(s).filter(x=>x.kind==='shuttle').map(x=>({...x,id:x.carrierId+'-shuttle-flight',label:'Shuttle Group'}))];
 const closeCombatOptions=s.phase==='close_combat_ew'?owns.filter(u=>!Object.hasOwn(s.closeCombatEW??{},u.id)&&effectiveCCEWReserve(u,s.elintDisruptions)>0).map(u=>({shipId:u.id,label:u.label,reserved:effectiveCCEWReserve(u,s.elintDisruptions),targets:[...new Map(closeCombatTargets(u,craftGroups).map(x=>[x.id,{id:x.id,label:x.kind==='shuttle'?'Shuttle Group':fighterFlightData(x.flightType).name}])).values()]})).filter(o=>o.targets.length):[];
 const aspect=s.phase==='fighter_aspect'?s.fighterAspects?.find(x=>!x.direction):null;
 const damage=s.phase==='fighter_damage'&&s.fighterExchange?fighterExchangePrompt(s.fighterExchange):null;
 // A request is a public roll, not a copy of its private replay checkpoint.
 // No presentation metadata may disclose the actual hidden hull or damage.
 // Only owner options, and only ship targets in the reviewed tier.
 const labels=new Map([...v.ships,...v.shuttles,...v.fighterFlights].map(u=>[u.id,u.label]));
 const rawBallistics=s.cssInteractiveResearch===2?ballisticBattleView(s,playerId,units(s)):null;
 const ballisticOptions=(rawBallistics?.ballisticOptions??[]).map(o=>({...o,targets:o.targets.filter(t=>units(s).some(u=>u.id===t.id&&cssBallisticTargetSupported(units(s).find(a=>a.id===o.shipId),u))).flatMap(t=>{
  const choices=t.missileChoices?.filter(x=>cssBallisticOrderSupported(hullProfile(trial(s.ships.find(u=>u.id===o.shipId)).libraryId).weaponMounts.find(m=>m.id===o.mountId)?.weaponId,{missileType:x.code,count:1,mode:'normal'},t.kind??'ship')&&cssBallisticTargetSupported(units(s).find(a=>a.id===o.shipId),units(s).find(a=>a.id===t.id),{missileType:x.code}));
  return choices&&!choices.length?[]:[{...t,label:labels.get(t.id)??'Vessel',...(choices?{missileChoices:choices,limit:Math.max(...choices.map(x=>x.limit))}:{})}];
 })}));
 const ballisticSalvos=s.cssInteractiveResearch===2?(s.ballisticSalvos??[]).filter(a=>a.turn===s.turn).map((a)=>cssBallisticSalvoView(a,(s.ballisticSalvos??[]).indexOf(a),{owner:a.ownerId===playerId,scenarioOver:s.status==='finished'})):[];
 const ballisticMarkers=ballisticSalvos.filter(a=>!a.resolved&&!a.cancelled).map(a=>({id:a.id,kind:'ballistic-marker',label:(cssMissileRackSupported(a.weaponId)?'Missile':'Torpedo')+' ×'+a.count,q:a.origin.q,r:a.origin.r,facing:a.launchFacing,owner_id:a.ownerId,targetId:a.targetId}));
 const impactEntries=incomingBallisticShips(s,units(s),playerId),reverse=new Map(impactEntries.map(e=>[e.salvo.id,cssImpactAlias(e.salvo)]));
 const ballisticIncoming=s.cssInteractiveResearch===2&&s.phase==='fire_resolution'&&!s.combatStarted&&s.ballisticResolvedTurn!==s.turn?ballisticDefenceView(s,units(s),playerId).map(a=>({id:reverse.get(a.id),sourceId:a.sourceId,targetId:a.targetId,sourceLabel:labels.get(a.sourceId)??'Vessel',targetLabel:labels.get(a.targetId)??'Vessel',count:a.count,munitionLabel:impactEntries.find(e=>e.salvo.id===a.id)?.salvo.missileType==='M'?'Multiwarhead Submunition':cssMissileRackSupported(impactEntries.find(e=>e.salvo.id===a.id)?.salvo.weaponId)?'Missile':'Torpedo',mode:a.mode,aspectChoices:[...a.aspectChoices],requiresAspect:a.requiresAspect,shieldChoices:a.shieldChoices.map(c=>({id:c.id,strength:c.strength,absorptionDisabled:c.absorptionDisabled===true})),allowedGuns:[...a.allowedGuns]})):[];
 const visibleTractors=(s.tractorLinks??[]).map(l=>({sourceId:l.sourceId,targetId:l.targetId,beamId:l.beamId,kind:l.kind,attachedTurn:l.attachedTurn}));
 const tractorView=s.phase==='link_unlink'?{tractorOptions:tractorOptions(s,playerId).map(o=>({sourceId:o.sourceId,label:labels.get(o.sourceId)??'Vessel',beamId:o.beamId,beamLabel:o.beamLabel,power:o.power,link:visibleTractors.find(l=>l.sourceId===o.sourceId&&l.beamId===o.beamId),choices:o.choices.map(c=>({targetId:c.targetId,label:labels.get(c.targetId)??'Vessel',ownerId:c.ownerId,kind:c.kind,requiredPower:c.requiredPower,resistingPower:c.resistingPower,needsConsent:c.needsConsent}))})),tractorConsentOptions:[...v.ships,...v.shuttles].filter(u=>u.owner_id===playerId&&(u.kind!=='shuttle'||u.status==='deployed')).map(u=>({id:u.id,label:u.label}))}:{};
 const request=diceRequestView(s);
 const diceRequest=request?Object.fromEntries(['id','actorId','label','sides','count','unitId','targetId','formula','values'].filter(k=>Object.hasOwn(request,k)).map(k=>[k,clone(request[k])])):null;
 const privatePhase=privatePhaseView(s,playerId);
 return {...v,...(privatePhase?{privatePhase}:{}),diceRequest,meteorPending:meteorPendingView(s,playerId),interactive:true,locked:privatePhase?false:!!s.locks[playerId],needsAction:requiredActors(s).includes(playerId),unitPhaseLocks:Object.fromEntries(owns.map(u=>[u.id,!!s.unitPhaseLocks?.[u.id]])),movingUnitId:s.phase==='movement'?(s.operations?mover?.id:requiredActors(s).includes(playerId)?own.id:null):null,
  researchDefence:s.phase==='fire_resolution'&&!s.combatStarted?{incoming,reserves,fighterReserves,ballisticIncoming,shieldChoices:cssShieldOptions(s,playerId).map(shieldChoiceView),directions:incomingDirections(s,playerId,attacks)}:null,
  elintDisruption:s.phase==='ew_disruption'?clone((s.elintDisruptions??[]).find(x=>x.removed===null&&x.actorId===playerId)??null):null,
  ...(s.cssInteractiveResearch===2?cssBoardingView(s,playerId,mover,v.ships,v.shuttles):{}),ballisticOptions,ballisticSalvos,ballisticMarkers,tractorLinks:visibleTractors,...tractorView,selfRepairOptions:s.phase==='adjust'?repairOptionsForOwner(s,playerId):[],elintContext:null,closeCombatOptions,
  jumpPoints:s.cssInteractiveResearch===2?(s.jumpPoints??[]).filter(p=>p.status!=='closed').map(cssJumpPointView):[],entryPoints:s.cssInteractiveResearch===2&&mover?.owner_id===playerId?entryOptions(s,mover).map(cssJumpPointView):[],fighterRendezvous:[],
  jumpStatus:s.operations?Object.fromEntries(owns.map(u=>[u.id,jumpAvailability(s,u)])):{},
  fighterAspect:aspect?.actorId===playerId?{actorId:playerId,choices:[...aspect.choices]}:null,
  fighterDamage:damage?.actorId===playerId?{actorId:playerId,targetId:damage.targetId,attackerId:damage.attackerId,volleys:clone(damage.volleys),slots:[...damage.slots],direction:damage.direction,linked:damage.linked,slotDetails:clone(damage.slotDetails)}:null,
  carrierEscape:s.carrierEscape?.actorId===playerId?clone(s.carrierEscape):null};
}
const commands={link_unlink:['tractor-orders'],adjust:['self-repair'],boarding_approach:['pod-attach','grapple-attach','boarding-crash','boarding-approach-done'],marine_attack:['marine-sabotage','marine-havoc','marine-capture','marine-rescue','marine-satellite','marine-hold','marine-stand-down','boarding-security'],ballistic_launch:['ballistic-launch'],power:['power'],initiative:['initiative'],ew_commit:['ew'],ew_disruption:['elint-disrupt'],movement:['move','movement-done','enter-jump','pod-deliver','pod-detach','pod-security','grapple-deliver','grapple-recover','grapple-security'],fire_commit:['fire'],fire_resolution:['defence','damage-choice'],jump_formation:['jump'],vortex_closure:['vortex'],hangar:['hangar'],combat_pivot:['fighter-combat-pivot','flyer-combat-pivot','combat-pivot-done'],fighter_orders:['fighter-orders'],fighter_aspect:['fighter-aspect'],fighter_damage:['fighter-damage'],close_combat_ew:['close-combat-ew']};
export function executeCSSResearchCommand(s,playerId,command,die){
 if(!cssResearchInteractive(s)||s.status!=='active'||!allowedPhases(s).includes(s.phase)||!requiredActors(s).includes(playerId))fail();
 if(s.diceRequest){if(!['dice-roll','dice-ok'].includes(command?.type)||Object.keys(command).some(k=>!['type','requestId'].includes(k))||command.requestId!==s.diceRequest.id)fail();const next=executeBattle(s,playerId,command,die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases(next).includes(next.phase))fail();return next;}
 if(privatePhaseActor(s)){
  if(command?.type!=='private-phase-complete')fail();
  const next=executeBattle(s,playerId,command,die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases(next).includes(next.phase))fail();return next;
 }
 if(s.carrierEscape){
  if(command?.type!=='carrier-escape'||s.carrierEscape.actorId!==playerId)fail();
  const next=executeBattle(s,playerId,command,die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases(next).includes(next.phase))fail();return next;
 }
 if(!commands[s.phase]?.includes(command?.type))fail();
 // Security reactions belong to the defender, not the current moving unit.
 if(s.cssInteractiveResearch===2&&(s.podPending||s.grapplePending||s.boardingPending)){
  const pending=s.podPending??s.grapplePending??s.boardingPending,type=s.podPending?'pod-security':s.grapplePending?'grapple-security':'boarding-security';
  if(pending.actorId!==playerId||command.type!==type||Object.keys(command).some(k=>!['type','shift','shipId'].includes(k)))fail();
  const next=executeBattle(s,playerId,{type,shift:command.shift},die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases(next).includes(next.phase))fail();return next;
 }
 const c=clone(command),owns=s.ships.filter(u=>u.owner_id===playerId),launchFlight=c.type==='ballistic-launch'?activeSmallCraft(s).find(u=>u.id===c.shipId&&u.owner_id===playerId&&u.kind==='fighter-flight'):null,own=c.shipId!==undefined?(launchFlight??owns.find(u=>u.id===c.shipId)):owns.find(u=>!s.unitPhaseLocks?.[u.id]&&!effectiveCondition(trial(u),s.turn).shipDestroyed)??owns[0];
 if(!own||c.unitId!==undefined&&!units(s).some(u=>u.id===c.unitId&&u.owner_id===playerId))fail();
 if(s.cssInteractiveResearch===1&&c.unitId!==undefined&&c.unitId!==own.id)fail();
 if(s.phase==='movement'&&s.operations){const mover=currentMover(s);if(!mover||mover.owner_id!==playerId||c.unitId!==undefined&&c.unitId!==mover.id||c.shipId!==undefined&&mover.kind!=='fighter-flight'&&mover.kind!=='shuttle'&&c.shipId!==mover.id)fail();if(mover.kind==='fighter-flight'||mover.kind==='shuttle')delete c.shipId;else c.shipId=mover.id;}
 else c.shipId=own.id;
 // Jump creation, specialist small craft and ballistic/boarding commands
 // still lack a complete reviewed projection; ordinary hangar and fighter
 // commands use the normal authoritative reducers.
 if(s.cssInteractiveResearch!==2&&(c.type==='jump'&&c.open!==false||c.type==='vortex'&&c.maintain!==false||c.type==='enter-jump')||s.cssInteractiveResearch!==2&&c.type==='fighter-orders'&&(c.flyerOrders??[]).length)fail();
 if(c.type==='ballistic-launch'&&(s.cssInteractiveResearch!==2||!Array.isArray(c.orders)||c.orders.some(o=>{const id=launchFlight?fighterFlightData(launchFlight.flightType).ammunitionWeapon?.id:hullProfile(trial(own).libraryId).weaponMounts.find(m=>m.id===o.mountId)?.weaponId;return !(launchFlight?cssFighterBallisticSupported(id)&&o.mountId===id:cssBallisticLauncherSupported(id))||o.targetHex!=null||!Array.isArray(o.salvos)||o.salvos.some(a=>!units(s).some(u=>u.id===a.targetId&&u.owner_id!==playerId&&cssBallisticTargetSupported(own,u,a)&&cssBallisticOrderSupported(id,a,u.kind??'ship')));})))fail();
 if(['pod-attach','grapple-attach','boarding-crash'].includes(c.type)&&(!s.ships.some(u=>u.id===c.targetId&&u.owner_id!==playerId&&!chameleonDisguised(trial(u).chameleon))||c.type==='grapple-attach'&&!s.ships.some(u=>u.id===c.sourceId&&u.owner_id===playerId&&!chameleonDisguised(trial(u).chameleon))))fail();
 if(c.type==='power'&&chameleonDisguised(trial(own).chameleon)&&Object.values(c.tractorReserve??{}).some(n=>n>0))fail();
 if(c.type==='fire'){
  if(!Array.isArray(c.fire?.shots)||c.fire.shots.some(x=>x.shipId!==own.id||!cssReplayMode(x,(()=>{const h=hullProfile(trial(own).libraryId),m=h.weaponMounts.find(m=>m.id===x.mountId);return h.weapons.find(w=>w.id===m?.weaponId);})())||x.targetIds!==undefined||x.calledShot!=null||s.shuttles?.some(u=>u.id===x.targetId&&u.podAttachment&&(x.mode??'Standard')!=='Standard')))fail();
 }
 if(c.type==='fighter-orders'&&[...(c.orders??[]),...(c.flyerOrders??[])].some(o=>s.shuttles?.some(u=>u.id===o.targetId&&u.podAttachment)))fail();
 if(c.type==='move'&&(c.enterPointId&&s.cssInteractiveResearch!==2||c.action?.retainPivot))fail();
 if(c.type==='defence'){
  const known=new Map(declarations(s).filter(a=>units(s).find(u=>u.id===a.targetId)?.owner_id===playerId).map(a=>[a.id,a.internalId]));
  if(!Array.isArray(c.assignments)||c.assignments.some(a=>!owns.some(u=>u.id===a.shipId)||!known.has(a.attackId)))fail();
  const ownBallistics=new Map(incomingBallisticShips(s,units(s),playerId).map(e=>[cssImpactAlias(e.salvo),e.salvo.id]));
  if(c.ballisticAssignments!==undefined||c.ballisticDirections!==undefined||c.ballisticShieldChoices!==undefined){
   if(s.cssInteractiveResearch!==2)fail();
   if(!Array.isArray(c.ballisticAssignments??[])||(c.ballisticAssignments??[]).some(a=>!owns.some(u=>u.id===a.shipId)||!ownBallistics.has(a.attackId)))fail();
   const directions=c.ballisticDirections??{};if(!directions||typeof directions!=='object'||Array.isArray(directions)||Object.keys(directions).some(id=>!ownBallistics.has(id)))fail();
   c.ballisticAssignments=(c.ballisticAssignments??[]).map(a=>({shipId:a.shipId,mountId:a.mountId,gun:a.gun,attackId:ownBallistics.get(a.attackId)}));
   c.ballisticDirections=Object.fromEntries(Object.entries(directions).map(([id,value])=>[ownBallistics.get(id),value]));
   const shields=c.ballisticShieldChoices??{};if(!shields||typeof shields!=='object'||Array.isArray(shields)||Object.keys(shields).some(id=>!ownBallistics.has(id)))fail();
   c.ballisticShieldChoices=Object.fromEntries(Object.entries(shields).map(([id,value])=>[ownBallistics.get(id),value]));
  }
  // Do not accept hidden mount-based IDs or raw rolls.
  c.assignments=c.assignments.map(a=>({shipId:a.shipId,mountId:a.mountId,gun:a.gun,attackId:known.get(a.attackId)}));
  if(c.fighterAssignments!==undefined){
   for(const [alias,internal] of ownBallistics)known.set(alias,internal);
   if(!Array.isArray(c.fighterAssignments)||c.fighterAssignments.some(a=>!activeSmallCraft(s).some(f=>f.id===a.flightId&&f.owner_id===playerId&&f.kind==='fighter-flight')||!known.has(a.attackId)))fail();
   c.fighterAssignments=c.fighterAssignments.map(a=>({flightId:a.flightId,groupId:a.groupId,attackId:known.get(a.attackId)}));
  }
  c.shieldChoices=translateShields(cssShieldOptions(s,playerId),c.shieldChoices??{});
  if(Object.keys(c).some(k=>!['type','shipId','assignments','directions','fighterAssignments','ballisticAssignments','ballisticDirections','shieldChoices','ballisticShieldChoices'].includes(k)))fail();
 }
 const next=executeBattle(s,playerId,c,die);
 if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases(next).includes(next.phase))fail();
 return next;
}
