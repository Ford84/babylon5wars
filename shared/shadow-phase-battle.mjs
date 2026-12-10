// Authoritative battle adapter. Single-map phase-out is disengagement.
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {hasPhasing,phaseAvailability,startFullPhase,startHalfPhase,halfDriveOptions,rescueEligibility,beginRescue,completeRescue,phaseMode,finishPhase} from './shadow-phasing.mjs';
import {scopedDice} from './dice.mjs';
import {tractorSourceLink,tractorTargetLink} from './battle-tractors.mjs';
import {sourceGrapple,targetGrapples} from './grappling-claw-battle.mjs';
const trial=u=>u.private_state.trial;
const damage=u=>trial(u).condition.damage;
const hull=u=>hullProfile(trial(u).libraryId);
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const link=(s,u)=>!!(tractorSourceLink(s,u.id)||tractorTargetLink(s,u.id)||sourceGrapple(s,u.id)||targetGrapples(s,u.id).length);
const live=u=>!u.withdrawn&&!damage(u).shipDestroyed;
const unit=u=>({...u,trial:trial(u),motionFacing:trial(u).movement?.state?.motionFacing??u.facing});
const options=(s,u)=>{const c=effectiveCondition(trial(u),s.turn);return {powerOff:c.powerOff,lockedSystems:c.destroyedSystems,linked:link(s,u)};};
const same=(a,b)=>a.q===b.q&&a.r===b.r;
const matching=(a,b)=>same(a,b)&&a.speed===b.speed&&a.facing===b.facing&&unit(a).motionFacing===unit(b).motionFacing;
export function shadowPhaseAvailability(s,u){
 const h=hull(u),d=damage(u),rescue=d.shadowRescue?.role==='rescuer';
 const a=phaseAvailability(h,trial(u),s.turn,{...options(s,u),rescue});
 const partner=rescue?s.ships.find(x=>x.id===d.shadowRescue.partnerId):null;
 if(rescue&&(!partner||!live(partner)||!matching(u,partner)||link(s,partner)||damage(partner).shadowRescue?.partnerId!==u.id)){a.ready=false;a.reasons.push('Rescue Partner Unavailable');}
 const rescueTargets=a.ready&&!rescue?s.ships.filter(x=>live(x)&&rescueEligibility({rescuerHull:h,targetHull:hull(x),rescuer:unit(u),target:unit(x),turn:s.turn,linked:link(s,u)||link(s,x)})).map(x=>({id:x.id,label:x.label})):[]; 
 return {...a,phasing:true,rescueTargets};
}
export function announceShadowPhase(s,u,command,die){
 if(s.phase!=='jump_formation'||!hasPhasing(hull(u))||!live(u))throw new RangeError('Phasing announcement unavailable');
 if(command.rescueId!==undefined){
  if(command.open!==false)throw new RangeError('Docking takes a separate full turn');
  const x=s.ships.find(x=>x.id===command.rescueId),a=shadowPhaseAvailability(s,u);
  if(!x||!a.rescueTargets.some(t=>t.id===x.id))throw new RangeError('Invalid rescue target');
  const result=beginRescue({rescuerHull:hull(u),targetHull:hull(x),rescuer:unit(u),target:unit(x),turn:s.turn,linked:link(s,u)||link(s,x)});
  u.private_state.trial=result.rescuer;x.private_state.trial=result.target;
  record(s,'shadow_rescue_started',{shipId:u.id,targetId:x.id});return;
 }
 if(!command.open)return;
 const a=shadowPhaseAvailability(s,u);
 if(!a.ready)throw new RangeError(a.reasons.join('; '));
 const roll=a.risk?scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Phasing Drive Overload'})(100):null;
 u.private_state.trial=projectTrial(startFullPhase(hull(u),trial(u),s.turn,'out',{...options(s,u),rescue:damage(u).shadowRescue?.role==='rescuer'},roll),s.turn);
 record(s,'shadow_phase_out_announced',{shipId:u.id,overload:damage(u).shadowPhase.overload,partnerId:damage(u).shadowRescue?.partnerId??null});
 reconcileShadowRescueDestruction(s);
}
export function shadowHalfOptions(s,u){
 if(!u?.private_state?.trial||!hasPhasing(hull(u))||!live(u))return [];
 const c=effectiveCondition(trial(u),s.turn),a=phaseAvailability(hull(u),trial(u),s.turn,{...options(s,u),mode:'half'});
 if(!a.ready)return [];
 const drives=halfDriveOptions(hull(u),trial(u),c.thrusterRatings,s.turn);
 return drives.filter(x=>drives.some(y=>y.id!==x.id&&x.rating+y.rating<=c.freeThrust));
}
export function declareShadowHalfPhase(s,u,ids){
 if(s.phase!=='movement'||!live(u))throw new RangeError('Half-phasing only during movement');
 const c=effectiveCondition(trial(u),s.turn);
 u.private_state.trial=projectTrial(startHalfPhase(hull(u),trial(u),s.turn,ids,c.thrusterRatings,c.freeThrust,options(s,u)),s.turn);
 record(s,'shadow_half_phase_announced',{shipId:u.id,drives:ids});
}
export function reconcileShadowRescueDestruction(s){
 for(const u of s.ships){
  const d=damage(u),r=d.shadowRescue;
  if(r?.role!=='rescuer')continue;
  const partner=s.ships.find(x=>x.id===r.partnerId);
  if(phaseMode(d,s.turn)==='out'&&d.shipDestroyed&&partner&&!damage(partner).shipDestroyed){damage(partner).shipDestroyed=true;record(s,'shadow_rescue_destroyed',{shipId:u.id,targetId:partner.id});}
  if(!live(u)||!partner||!live(partner)){delete d.shadowRescue;if(partner)delete damage(partner).shadowRescue;}
 }
}
const travel=u=>(trial(u).movement?.state?.history??[]).flatMap(h=>h.path??[]).map(p=>[p.q,p.r]);
const solid=(s,u)=>s.ships.some(x=>x.id!==u.id&&live(x)&&hull(x)?.class==='enormous'&&same(x,u))||(s.scenario?.solidHexes??[]).some(x=>same(x,u));
export function finishShadowPhases(s){
 reconcileShadowRescueDestruction(s);
 for(const u of s.ships){
  const d=damage(u),r=d.shadowRescue;
  if(r?.role!=='rescuer'||r.startedTurn!==s.turn||r.completedTurn)continue;
  const x=s.ships.find(x=>x.id===r.partnerId);
  if(!x||!live(u)||!live(x)){delete d.shadowRescue;if(x)delete damage(x).shadowRescue;continue;}
  const matchingTravel=trial(u).movement?.turn===s.turn&&trial(x).movement?.turn===s.turn&&trial(u).movement.state.remaining===0&&trial(x).movement.state.remaining===0&&JSON.stringify(travel(u))===JSON.stringify(travel(x))&&!link(s,u)&&!link(s,x);
  const result=completeRescue({rescuer:unit(u),target:unit(x),turn:s.turn,matchingTravel});
  u.private_state.trial=result.rescuer;x.private_state.trial=result.target;
  record(s,'shadow_rescue_docking_resolved',{shipId:u.id,targetId:x.id,completed:result.completed});
 }
 for(const u of s.ships){
  const d=damage(u),r=d.shadowRescue,mode=phaseMode(d,s.turn);
  if(!mode)continue;
  const partner=r?.role==='rescuer'?s.ships.find(x=>x.id===r.partnerId):null;
  const paired=partner&&live(partner)&&matching(u,partner)&&!link(s,u)&&!link(s,partner);
  const result=finishPhase(hull(u),trial(u),s.turn,{insideSolid:solid(s,u)});
  u.private_state.trial=projectTrial(result.trial,s.turn+1);
  if(result.departed&&(!r||paired)){
   const destination=s.mapEnvironment==='hyperspace'?'normal-space':'hyperspace';
   for(const x of [u,...(partner?[partner]:[])]){x.withdrawn=true;x.escaped=true;x.escapedTo=destination;delete damage(x).shadowRescue;}
   record(s,'shadow_phase_out_completed',{shipId:u.id,partnerId:partner?.id??null,destination});
  }else if(result.departed&&r&&!paired){delete damage(u).shadowRescue;if(partner)delete damage(partner).shadowRescue;record(s,'shadow_rescue_separated',{shipId:u.id,targetId:partner?.id??null});}
  else record(s,'shadow_phase_completed',{shipId:u.id,mode,destroyed:result.destroyed,arrived:result.arrived});
 }
}
