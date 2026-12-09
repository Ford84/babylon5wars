import {cssConventionalDefencesSupported,apparentAdaptiveArmour} from './chameleon-defences.mjs';
// Server-provisioned, ship-only research mode. Never enabled by a client,
// fleet purchase, production start, or a normal CSS save. A complete ordinary
// game view is still required before release.
import {diceRequestView} from './battle-dice.mjs';
import {privatePhaseActor,privatePhaseView} from './battle-private-phases.mjs';
import {hasBattleChameleon,projectedChameleonShip} from './battle-chameleon.mjs';
import {buildCSSPrivatePreview} from './chameleon-privacy.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {requiredActors,executeBattle} from './automated-battle.mjs';
import {attackId} from './weapon-resolution.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {cssReplayMode} from './chameleon-combat.mjs';
const fail=()=>{throw new RangeError('Action unavailable in the restricted battle');};
const trial=u=>u.private_state.trial;
const clone=x=>structuredClone(x);
const allowedPhases=['power','initiative','ew_commit','ew_disruption','movement','fire_commit','fire_resolution'];
export function cssResearchInteractive(s){
 return s?.cssInteractiveResearch===1&&hasBattleChameleon(s)&&s.operations!==true&&s.combatFlow==='automatic'&&!s.passivePlayerId&&s.mapEnvironment==='normal-space'&&s.ships.length===2&&new Set(s.ships.map(u=>u.owner_id)).size===2&&s.ships.every(u=>{
  const t=trial(u),h=hullProfile(t.libraryId),apparent=t.chameleon?.disguiseHullId?hullProfile(t.chameleon.disguiseHullId):null;
  return h&&!isStarbase(h)&&!isOrbitalSatellite(h)&&!t.advancedSystems&&!Object.keys(t.ballisticLaunchers??{}).length&&(!apparent||cssConventionalDefencesSupported(apparent)&&(!apparent.adaptiveArmour&&!apparent.scs.systems.some(x=>['shield','jammer','shield-generator'].includes(x.kind))||!!t.chameleon.apparentDefences));
 });
}
// Public declarations describe weapon types; actual mount identifiers and
// gun numbering stay private. IDs are unrelated to the source mount.
function declarations(s){
 if(s.phase!=='fire_resolution')return [];
 return (s.declarations??[]).flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive')).map((shot,i)=>{
  const u=s.ships.find(x=>x.id===shot.shipId),h=hullProfile(trial(u).libraryId),m=h.weaponMounts.find(x=>x.id===shot.mountId);
  return {id:'decl-'+s.turn+'-'+(i+1),internalId:attackId(shot),shipId:u.id,targetId:shot.targetId,weaponId:m.weaponId,mode:shot.mode,order:shot.order};
 });
}
function incomingDirections(s,playerId,attacks){
 const choices=new Map();
 for(const a of attacks){
  const source=s.ships.find(u=>u.id===a.shipId),target=s.ships.find(u=>u.id===a.targetId);
  if(target.owner_id!==playerId)continue;
  const f=facingDirections(source,target,{sameHexPrevious:s.approaches?.[source.id]?.[target.id]});
  if(f.requiresChoice)choices.set(source.id+':'+target.id,{id:source.id+':'+target.id,sourceId:source.id,targetId:target.id,choices:f.choices});
 }
 return [...choices.values()];
}
export function cssResearchView(s,playerId){
 if(!cssResearchInteractive(s))fail();
 const v=buildCSSPrivatePreview(s,playerId,{lookup:hullProfile,condition:effectiveCondition,requiredActors});
 const owns=s.ships.filter(u=>u.owner_id===playerId),attacks=declarations(s);
 // These fields are an owner's local trial, not a command checkpoint, firing
 // snapshot or opposing trial. No authoritative private data enters a mirror.
 const ownFields=['id','ownerId','libraryId','shipDataRevision','condition','movement','powerAllocation','ewAllocation','initiative','weaponReadiness','destroyedSystems','systemDamage','thrusterDamageBoxes','thrusterCriticalEffects','verifiedEngineThrustLoss','verifiedReactorPowerLoss','criticalDamageAdjudicated','activeCommandSystemId','jump','crew','officers','baseRotation','stable','rulesRevision','version'];
 for(const u of v.ships){
  const real=s.ships.find(x=>x.id===u.id),t=trial(real),own=u.owner_id===playerId;
  u.sameHexPrevious=clone(s.approaches?.[u.id]??{});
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
 const incoming=attacks.filter(a=>s.ships.find(u=>u.id===a.targetId)?.owner_id===playerId).map(({internalId,...a})=>a);
 // A request is a public roll, not a copy of its private replay checkpoint.
 // No presentation metadata may disclose the actual hidden hull or damage.
 const request=diceRequestView(s);
 const diceRequest=request?Object.fromEntries(['id','actorId','label','sides','count','unitId','targetId','formula','values'].filter(k=>Object.hasOwn(request,k)).map(k=>[k,clone(request[k])])):null;
 const privatePhase=privatePhaseView(s,playerId);
 return {...v,...(privatePhase?{privatePhase}:{}),diceRequest,interactive:true,locked:privatePhase?false:!!s.locks[playerId],needsAction:requiredActors(s).includes(playerId),unitPhaseLocks:Object.fromEntries(owns.map(u=>[u.id,!!s.unitPhaseLocks?.[u.id]])),movingUnitId:s.phase==='movement'&&requiredActors(s).includes(playerId)?own.id:null,
  researchDefence:s.phase==='fire_resolution'&&!s.combatStarted?{incoming,reserves,directions:incomingDirections(s,playerId,attacks)}:null,
  elintDisruption:s.phase==='ew_disruption'?clone((s.elintDisruptions??[]).find(x=>x.removed===null&&x.actorId===playerId)??null):null,
  shuttles:[],fighterFlights:[],tractorLinks:[],elintContext:null};
}
const commands={power:['power'],initiative:['initiative'],ew_commit:['ew'],ew_disruption:['elint-disrupt'],movement:['move','movement-done'],fire_commit:['fire'],fire_resolution:['defence','damage-choice']};
export function executeCSSResearchCommand(s,playerId,command,die){
 if(!cssResearchInteractive(s)||s.status!=='active'||!allowedPhases.includes(s.phase)||!requiredActors(s).includes(playerId))fail();
 if(s.diceRequest){if(!['dice-roll','dice-ok'].includes(command?.type)||Object.keys(command).some(k=>!['type','requestId'].includes(k))||command.requestId!==s.diceRequest.id)fail();const next=executeBattle(s,playerId,command,die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases.includes(next.phase))fail();return next;}
 if(privatePhaseActor(s)){
  if(command?.type!=='private-phase-complete')fail();
  const next=executeBattle(s,playerId,command,die);if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases.includes(next.phase))fail();return next;
 }
 if(!commands[s.phase]?.includes(command?.type))fail();
 const c=clone(command),own=s.ships.find(u=>u.owner_id===playerId);
 if(!own||c.shipId!==undefined&&c.shipId!==own.id||c.unitId!==undefined&&c.unitId!==own.id)fail();
 c.shipId=own.id;
 if(c.type==='fire'){
  if(!Array.isArray(c.fire?.shots)||c.fire.shots.some(x=>x.shipId!==own.id||!cssReplayMode(x,(()=>{const h=hullProfile(trial(own).libraryId),m=h.weaponMounts.find(m=>m.id===x.mountId);return h.weapons.find(w=>w.id===m?.weaponId);})())||x.targetIds!==undefined||x.calledShot!=null))fail();
 }
 if(c.type==='move'&&(c.enterPointId||c.action?.retainPivot))fail();
 if(c.type==='defence'){
  const known=new Map(declarations(s).filter(a=>s.ships.find(u=>u.id===a.targetId)?.owner_id===playerId).map(a=>[a.id,a.internalId]));
  if(!Array.isArray(c.assignments)||c.assignments.some(a=>a.shipId!==own.id||!known.has(a.attackId)))fail();
  // Do not accept hidden mount-based IDs, fighter allocations or raw rolls.
  c.assignments=c.assignments.map(a=>({shipId:a.shipId,mountId:a.mountId,gun:a.gun,attackId:known.get(a.attackId)}));
  if(Object.keys(c).some(k=>!['type','shipId','assignments','directions'].includes(k)))fail();
 }
 const next=executeBattle(s,playerId,c,die);
 if(!cssResearchInteractive(next)||next.status==='active'&&!allowedPhases.includes(next.phase))fail();
 return next;
}
