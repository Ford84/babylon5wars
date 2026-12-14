import {resistingPilotAdmission} from './captured-pilot-battle.mjs';
import {tractorFighterTargets,detachTractorFighter,canReturnFighter,friendlyFighterReturn} from './fighter-tractor-capture.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {hasIndependentBays,hangarBayStates,configuredCarrierHull} from './hangar-bays.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {isShadowOutpost} from './shadow-outpost.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite,satelliteReleased} from './orbital-satellite.mjs';
import {activeWeaponBehaviourRoute} from './weapon-behaviours.mjs';
import {grappleMovementProfile} from './grappling-claw-rules.mjs';
import {enhancementMovementHull} from './ship-enhancement-rules.mjs';
import {normaliseHaltedPivot} from './orientation-stage.mjs';
// Stage 11G: authoritative Link/Unlink, power, movement and boarding.
// Rule sources: Rules Compendium Tractor Beam, Kitchen Sink 8.8.1/App A.
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {attachTractor,tractorPowerRequired,releaseTractor,followTractorMovement,boardCapturedCraft,tractorLinkAvailable} from './tractor-beams.mjs';
import {newStagedMovement,turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from './staged-movement.mjs';
import {movementHeading} from './movement-rules.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const t=x=>x?.private_state?.trial;
const hull=x=>hullProfile(t(x)?.libraryId);
const ship=x=>!!t(x)&&!!hull(x);
export const findTractorUnit=(s,id)=>[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].find(x=>x.id===id)??tractorFighterTargets(s).find(x=>x.id===id);
const find=findTractorUnit;
export const tractorConsentTargets=s=>[...s.ships,...(s.shuttles??[]).filter(x=>x.status==='deployed'),...tractorFighterTargets(s)];
const log=(s,type,data)=>s.journal.push({turn:s.turn,phase:s.phase,type,...data});
export const tractorTargetLink=(s,id)=>(s.tractorLinks??[]).find(l=>l.targetId===id);
export const tractorSourceLinks=(s,id)=>(s.tractorLinks??[]).filter(l=>l.sourceId===id);
export const tractorSourceLink=(s,id)=>tractorSourceLinks(s,id)[0];
export const tractorLinkKey=l=>JSON.stringify([l.sourceId,l.beamId]);
const className=c=>({heavy_combat:'hcv',light_combat:'lcv',heavy_combat_vessel:'hcv',light_combat_vessel:'lcv'}[c]??c);
const vec=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
// Hex-vector distance convention: magnitude of the difference in the
// two discrete axial velocity vectors. No floating-point angle estimate.
export function tractorVelocityDifference(a,b){
 const v=u=>vec[movementHeading(u)??u.facing].map(n=>n*Math.abs(u.speed));
 const x=v(a),y=v(b),q=x[0]-y[0],r=x[1]-y[1];return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
}
// The books say thrust currently generated, not printed thrust rating.
 // Discrete movement has no instantaneous thrust stream; use actual current
 // turn engine expenditure, including combat pivots. A just-launched or
 // already-held craft generates no movement thrust for this turn.
export function currentCraftTractorThrust(u,turn,willing=false){
 if(willing||u.disabled||u.launchedTurn===turn)return 0;
 const m=u.movement;
 check(m?.turn===turn&&Number.isSafeInteger(m.spent)&&m.spent>=0,'Missing verified current-turn craft thrust');
 check(m.spent<=(u.tractorThrust??(u.kind==='fighter-flight'?fighterOperationalStats(u).freeThrust:u.stats?.thrust??armedShuttleProfile(u)?.thrust??4)),'Invalid craft thrust expenditure');
 return m.spent;
}
function model(u,turn,willing=false,forAttachment=false){
 if(ship(u)){
  const h=hull(u),e=effectiveCondition(t(u),turn),m=t(u).movement?.state;
  return {...u,kind:'ship',class:isOrbitalSatellite(h)?'medium':className(h.class),rammingFactor:h.rammingFactor,motionFacing:m?.motionFacing??u.facing,rolled:!!m?.rolled,
   destroyed:e.shipDestroyed||u.withdrawn,reactorDestroyed:e.destroyedSystems.includes('reactor'),commandDestroyed:e.destroyedSystems.includes('command'),engineDestroyed:isOrbitalSatellite(h)||e.destroyedSystems.includes('engine'),allThrustersDestroyed:Object.keys(e.thrusterRatings).length>0&&Object.values(e.thrusterRatings).every(n=>n===0),reactorShutdown:e.powerOff,willing};
 }
 return {...u,kind:u.kind==='fighter-flight'?'fighter':'shuttle',destroyed:u.status!=='deployed'||u.kind==='fighter-flight'&&!fighterFlightStatus(u).activeCount,disabled:u.disabled===true,currentThrust:forAttachment?currentCraftTractorThrust(u,turn,willing):0,willing};
}
function beams(u,turn){
 if(!ship(u))return [];
 const h=hull(u),e=effectiveCondition(t(u),turn);
 return h.scs.systems.filter(x=>activeWeaponBehaviourRoute('tractor',x.kind,'equipment')).map(b=>({id:b.id,kind:'tractor',operational:!e.shipDestroyed&&!u.withdrawn&&!e.powerOff&&!e.commandDisabled&&!t(u).jump?.maintaining&&!e.destroyedSystems.includes(b.id)&&!t(u).powerAllocation?.deactivated?.includes(b.id)}));
}
function reservation(u,id,turn){return t(u)?.powerAllocation?.turn===turn?t(u)?.advancedSystems?.tractorReservations?.[id]??0:0;}
function participants(s,a,b,consent=false){
 const source=model(a,s.turn),target=model(b,s.turn,consent,true);
 return {source,target,velocityDifference:['shuttle','fighter'].includes(target.kind)?tractorVelocityDifference(source,target):undefined};
}
const cssVisibleParticipant=(s,u)=>s.cssInteractiveResearch!==2||!chameleonDisguised(t(u)?.chameleon);
export function tractorOptions(s,playerId){
 const links=s.tractorLinks??[],targets=[...s.ships,...(s.shuttles??[]).filter(x=>x.status==='deployed'&&!x.podAttachment),...tractorFighterTargets(s)];
 const out=[];
 for(const a of s.ships.filter(x=>x.owner_id===playerId&&cssVisibleParticipant(s,x)&&!x.public_state?.grappling&&!x.private_state?.trial?.capturedWeaponsLocked)){
  for(const beam of beams(a,s.turn)){
   const link=links.find(l=>l.sourceId===a.id&&l.beamId===beam.id),power=reservation(a,beam.id,s.turn),choices=[];
   if(!link&&beam.operational&&power>0&&!links.some(l=>l.targetId===a.id))for(const b of targets){
    if(b.id===a.id||!cssVisibleParticipant(s,b)||isStarbase(hull(b))||isShadowOutpost(hull(b))||b.public_state?.grappling||links.some(l=>l.targetId===b.id||l.sourceId===b.id))continue;
    try{
     const p=participants(s,a,b,false),optimistic=participants(s,a,b,true);
     // Show targets that would be legal if the other owner consents.
     const willing=tractorPowerRequired(optimistic);if(willing.requiredPower>power||!tractorLinkAvailable(links,a.id,b.id,beam.id,willing.kind))continue;
     const protectedTarget=b.owner_id!==playerId&&!npcAttackAllowed(s,playerId,b.owner_id);
     // A neutral/allied fleet can consent to a tow, never to hostile capture.
     if(protectedTarget&&willing.kind!=='tow')continue;
     let resisting=null;if(!protectedTarget)try{resisting=tractorPowerRequired(p).requiredPower}catch{}
     choices.push({targetId:b.id,label:b.label,ownerId:b.owner_id,kind:willing.kind,requiredPower:willing.requiredPower,resistingPower:resisting,needsConsent:resisting===null||resisting>power});
    }catch{}
   }
   if(link||choices.length)out.push({sourceId:a.id,label:a.label,beamId:beam.id,beamLabel:hull(a).scs.systems.find(b=>b.id===beam.id)?.displayName??'Tractor Beam',power,link,choices});
  }
 }
 return out;
}
export function tractorActors(s){
 const players=[...new Set(s.ships.map(x=>x.owner_id))];
 // Consent is a decision of the target's actual owner, including shuttle owners.
 const owners=new Set();
 for(const id of players)for(const o of tractorOptions(s,id)){
  owners.add(id);for(const b of o.choices)owners.add(b.ownerId);
 }
 return [...owners].filter(id=>!Object.hasOwn(s.tractorOrders??{},id));
}
export function beginTractorPhase(s){s.tractorOrders={};return tractorActors(s).length>0;}
export function commitTractorOrders(s,playerId,{attach=[],release=[],consent=[]}={}){
 check(s.phase==='link_unlink'&&tractorActors(s).includes(playerId),'No tractor decision available');
 check([attach,release,consent].every(Array.isArray),'Invalid tractor orders');
 const opts=tractorOptions(s,playerId);
 const ids=attach.map(o=>o?.sourceId+':'+o?.beamId);
 check(new Set(ids).size===ids.length&&new Set(attach.map(o=>o?.targetId)).size===attach.length,'Duplicate tractor order');
 check(attach.every(o=>opts.some(x=>x.sourceId===o.sourceId&&x.beamId===o.beamId&&x.choices.some(c=>c.targetId===o.targetId))),'Illegal tractor target or beam');
 const releases=release.map(id=>{const matches=opts.filter(x=>x.link&&(tractorLinkKey(x.link)===id||x.link.sourceId===id));check(matches.length===1,'Select a specific owned tractor beam to release');return tractorLinkKey(matches[0].link);});
 check(new Set(releases).size===releases.length,'Duplicate tractor release');
 check(new Set(consent).size===consent.length&&consent.every(id=>find(s,id)?.owner_id===playerId),'Cannot consent for another owner');
 s.tractorOrders??={};s.tractorOrders[playerId]={attach:attach.map(({sourceId,beamId,targetId})=>({sourceId,beamId,targetId})),release:releases,consent:[...consent]};
}
function clearLink(s,l,reason){
 const a=find(s,l.sourceId),b=find(s,l.targetId);
 if(b?.kind==='fighter-flight')delete b.tractorHeld;
 if(b&&isOrbitalSatellite(hull(b)))satelliteReleased(b,s.turn);
 if(t(a)&&l.kind==='tow')delete t(a).tractorTowTargetLibraryId;
 s.tractorLinks=(s.tractorLinks??[]).filter(x=>x!==l);
 const r=releaseTractor({phase:'link-unlink',link:l,reason});log(s,'tractor_released',{...r,beamId:l.beamId});
}
export function resolveTractorOrders(s){
 check(s.phase==='link_unlink'&&!tractorActors(s).length,'Tractor orders incomplete');
 s.tractorLinks??=[];
 const all=Object.values(s.tractorOrders??{});
 for(const o of all)for(const id of o.release){const l=s.tractorLinks.find(l=>tractorLinkKey(l)===id)??(tractorSourceLinks(s,id).length===1?tractorSourceLink(s,id):null);if(l)clearLink(s,l,'voluntary');}
 const consent=new Set(all.flatMap(o=>o.consent));
 for(const o of all)for(const a of o.attach){
  const source=find(s,a.sourceId);let target=find(s,a.targetId);
  try{
   const protectedTarget=source.owner_id!==target.owner_id&&!npcAttackAllowed(s,source.owner_id,target.owner_id);
   check(!protectedTarget||consent.has(target.id),'Non-hostile tow requires target owner consent');
   const p=participants(s,source,target,consent.has(target.id)),power=reservation(source,a.beamId,s.turn);
   const link=attachTractor({phase:'link-unlink',turn:s.turn,...p,beam:beams(source,s.turn).find(b=>b.id===a.beamId),allocatedPower:power,availablePower:power,links:s.tractorLinks});
   check(!protectedTarget||link.kind==='tow','Cannot capture a non-hostile unit');
   // Mid-turn extended manoeuvres and existing offset are not safely
   // composable when mixed drive types lose their specialist capability.
   if(link.kind==='tow'){
    const m=t(source).movement?.state,n=t(target).movement?.state;
    check(![m,n].some(x=>x?.extendedTurn||x?.pivotActive||x?.pivotInProgress||x?.rollInProgress),'Finish active orientation or extended manoeuvres before towing');
    t(source).tractorTowTargetLibraryId=t(target).libraryId;
    if(isOrbitalSatellite(hull(target)))t(target).osatTowed=true;
   }
   link.willing=consent.has(target.id);if(link.kind==='capture'){if(target.tractorOriginalFlight)target=detachTractorFighter(s,target);target.speed=source.speed;target.motionFacing=p.source.motionFacing;target.movement={...target.movement,turn:s.turn,remaining:0,spent:0,started:true,extendedTurn:null};}s.tractorLinks.push(link);log(s,'tractor_attached',{...link});
  }catch(e){log(s,'tractor_failed',{...a,reason:e.message});}
 }
 s.tractorOrders={};
}
export function refreshTractorLinks(s,{checkPower=false,sourceId=null}={}){
 for(const l of [...(s.tractorLinks??[])]){
  if(sourceId&&sourceId!==l.sourceId)continue;
  const a=find(s,l.sourceId),b=find(s,l.targetId);
  let reason=null;
  if(!a||model(a,s.turn).destroyed)reason='source-destroyed';
  else if(!b||model(b,s.turn).destroyed)reason='target-destroyed';
  else if(!beams(a,s.turn).some(x=>x.id===l.beamId&&x.operational))reason=effectiveCondition(t(a),s.turn).powerOff||t(a).jump?.maintaining?'power-lost':'beam-destroyed';
  else if(checkPower&&reservation(a,l.beamId,s.turn)<l.requiredPower)reason='power-lost';
  if(reason)clearLink(s,l,reason);
 }
}
export function releaseTractorForCondition(s,id){for(const l of tractorSourceLinks(s,id))clearLink(s,l,'power-lost');}
export function breakTractorByThrust(s,id){const l=tractorTargetLink(s,id);check(l?.kind==='tow','No ship tow to disrupt');clearLink(s,l,'target-thrust');}
// Costs use the sum of the unrounded printed speed fractions, then round
// once, matching the rulebook example 1/2 + 1 = 3/2. No rounded chart sums.
export function combinedTowingHull(source,target){
 // The satellite has no printed mobile manoeuvre costs to add. Preserve
 // the towing ship's own costs and the existing tractor tow restrictions.
 if(isOrbitalSatellite(target))return {...source,tractorTowing:true};
 const combine=(key,fallback,min)=>{
  const div=1/(1/turnChartDivisor(source,key,fallback)+1/turnChartDivisor(target,key,fallback));
  return {[key+'Divisor']:div,[key+'Ratio']:undefined,[key]:Array.from({length:12},(_,i)=>Math.max(min,Math.ceil((i+1)/div-1e-10)))};
 };
 return {...source,...combine('turnCost',2,1),...combine('turnDelay',3,0),agile:!!(source.agile&&target.agile),graviticDrive:!!(source.graviticDrive&&target.graviticDrive),accelerationCost:source.accelerationCost+target.accelerationCost,...(source.decelerationCost!==undefined||target.decelerationCost!==undefined?{decelerationCost:(source.decelerationCost??source.accelerationCost)+(target.decelerationCost??target.accelerationCost)}:{}),pivotCost:source.pivotCost===null||target.pivotCost===null?null:source.pivotCost.map((n,i)=>n+target.pivotCost[i]),rollCost:source.rollCost===null||target.rollCost===null?null:source.rollCost.map((n,i)=>n+target.rollCost[i]),tractorTowing:true};
}
export function movementHull(trial){
 const a=enhancementMovementHull(hullProfile(trial.libraryId),trial),b=hullProfile(trial.tractorTowTargetLibraryId);
 return trial.grappleMovement?grappleMovementProfile(a,trial.grappleMovement):b?combinedTowingHull(a,b):a;
}
// Copy inertial movement after each validated source primitive. The target
// has no thrust charged and cannot move a second time this turn.
export function moveTractorFollowers(s,before,after){return tractorSourceLinks(s,after.id).map(l=>moveLinkedFollower(s,before,after,l)).filter(Boolean);}
// Legacy single-follower return value retained for existing callers/tests.
export function moveTractorFollower(s,before,after){return moveTractorFollowers(s,before,after)[0]??null;}
function moveLinkedFollower(s,before,after,l){
 const b=find(s,l.targetId);if(!b)return null;
 const n=followTractorMovement({link:l,sourceBefore:model(before,s.turn),sourceAfter:model(after,s.turn),target:model(b,s.turn,l.willing)});
 Object.assign(b,{q:n.q,r:n.r,speed:n.speed,facing:n.facing});
 if(ship(b)){
  const trial=t(b),m=trial.movement?.state??newStagedMovement(b);
  const source=t(after).movement.state;
  Object.assign(m,{q:n.q,r:n.r,speed:n.speed,facing:n.facing,motionFacing:n.motionFacing,remaining:source.remaining,moved:source.moved,started:true,rolled:n.rolled??m.rolled,pivotActive:n.motionFacing!==n.facing,pivotInProgress:source.pivotInProgress,pivotDirection:source.pivotDirection,pivotStartPair:source.pivotStartPair,rollInProgress:source.rollInProgress,turnDelayRemaining:source.turnDelayRemaining,turnDelayOriginal:source.turnDelayOriginal,hexesSinceTurn:source.hexesSinceTurn,pivotTurn:source.pivotTurn,agileRollTurn:source.agileRollTurn,rollStartedTurn:source.rollStartedTurn});
  const normalised=normaliseHaltedPivot(m);b.speed=normalised.speed;b.facing=normalised.facing;
  trial.movement={...trial.movement,turn:s.turn,state:normalised};
 }else{b.motionFacing=n.motionFacing;b.movement={...b.movement,turn:s.turn,remaining:0,spent:0,started:true,extendedTurn:null};}
 s.unitLocks??={};s.unitLocks[b.id]=true;
 log(s,'tractor_followed',{sourceId:after.id,targetId:b.id,q:b.q,r:b.r,speed:b.speed});return b;
}
export function tractorCaptureOptions(s,carrier){
 return (s.tractorLinks??[]).filter(l=>l.kind==='capture'&&l.sourceId===carrier.id&&l.attachedTurn<s.turn).flatMap(l=>{
  const x=find(s,l.targetId);if(!x||x.status!=='deployed'||x.q!==carrier.q||x.r!==carrier.r)return [];
  // Fixed yachts can be voluntarily returned only to their original carrier.
  if(x.craftType==='centauri-armed-yacht'&&l.willing&&x.owner_id===carrier.owner_id&&x.originalCarrierId!==carrier.id)return [];
  if(x.kind==='fighter-flight'&&friendlyFighterReturn(carrier,x,l)&&!canReturnFighter(configuredCarrierHull(hull(carrier),t(carrier).hangarConversions),x))return [];
  const admission=resistingPilotAdmission(s,carrier,x,l);
  if(!admission.allowed)return [];
  return [{id:x.id,label:x.label,willing:l.willing,...(x.kind==='fighter-flight'?{fighter:true,friendlyReturn:friendlyFighterReturn(carrier,x,l)}:{}),...(admission.pilot?{resistingPilot:true,pilotBayIds:admission.bayIds}:{})}];
 });
}
export function boardTractorCraft(s,carrier,id,bayId=null){
 const l=tractorSourceLinks(s,carrier.id).find(l=>l.targetId===id),x=find(s,id);
 check(l?.targetId===id&&tractorCaptureOptions(s,carrier).some(o=>o.id===id),'Illegal tractor recovery');
 const tr=t(carrier),h=configuredCarrierHull(hull(carrier),tr.hangarConversions),e=effectiveCondition(tr,s.turn),independent=hasIndependentBays(h);
 const selected=independent?hangarBayStates(h,tr,{destroyedSystems:e.destroyedSystems,powerOff:e.powerOff}).find(b=>b.systemId===bayId&&b.available):null;
 check(!independent||selected,'Choose an operational physical hangar bay');
 const admission=resistingPilotAdmission(s,carrier,x,l,bayId);check(admission.allowed,'Unsupported resisting pilot capture');
 const slot=admission.pilot?.slotId??(selected?.systemId??'hangar')+':'+id;
 boardCapturedCraft({phase:'hangar-operations',turn:s.turn,link:l,source:carrier,target:{...x,disabled:!!x.disabled},openHangarSlots:[slot],hangarOperational:(independent?!!selected:e.hangarCapacity>0)&&!e.powerOff,slotId:slot});
 if(l.willing&&x.owner_id===carrier.owner_id)Object.assign(x,{status:'aboard',carrierId:carrier.id,...(x.kind==='fighter-flight'?{recoveredTurn:s.turn,hangarInterruptedTurns:0,movement:null}:{})});
 else Object.assign(x,{status:'captured',capturedBy:carrier.id,capturedTurn:s.turn,...(admission.pilot?{resistingPilot:admission.pilot}:{})});
 if(selected)x.hangarBayId=selected.systemId;
 clearLink(s,l,'voluntary');log(s,'tractor_craft_boarded',{shipId:carrier.id,craftId:id,status:x.status});
}
