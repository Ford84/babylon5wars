import {movementOptions} from './movement-options.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {bearingDegrees} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {AI_SPEED,rankSpeedChoices} from './battle-ai-speed.mjs';
import {searchTacticalMovement} from './battle-ai-tactics.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';

// Stage 5 predicts braking before the first committed movement action.
export const AI_NAVIGATION=Object.freeze({allocationLimit:32,maxVoluntaryActions:8});
const normal=a=>((a%360)+360)%360;
export function headingError(ship,target,facing=ship.facing){
 if(hexDistance(ship,target)===0)return 0;
 const bearing=bearingDegrees(ship,target);
 if(!Number.isFinite(bearing.angle))return 0;
 const offset=normal(bearing.angle-(-60+facing*60));
 return Math.min(offset,360-offset);
}
function routeInside(map,position,heading,steps){
 let point={q:position.q,r:position.r};
 for(let n=0;n<steps;n++){point=advanceHex(point,heading);if(!boardContains(map,point))return false;}
 return true;
}
const overthrust=choice=>choice.overthrust.reduce((n,x)=>n+x.excess,0);
const safe=choice=>overthrust(choice)===0;
function choose(options,predicate,{allowOverthrust=false}={}){
 return options.flatMap(x=>x.choices.slice(0,1)).filter(x=>predicate(x.action,x)&&(allowOverthrust||safe(x)));
}
const asCommand=(choice,reason)=>({command:{type:'move',action:choice.action},reason});
const fallback=(baseline,reason)=>({command:baseline,reason});

// Choose only actions returned by the existing movement-option generator.
// Compare the resulting compulsory straight movement against the waypoint;
// do not turn a mission hex or allied ship into a synthetic combat target.
export function npcNavigationChoice(observation,goal,options,baseline){
 const ship=observation.ownShip,state=ship.private_state.trial.movement.state,map=MAP_PRESETS[observation.mapPreset]??MAP_PRESETS.standard;
 const evaluate=(position,remaining,motionFacing,cost=0)=>{
  const heading=movementHeading({...state,...position,motionFacing:motionFacing??state.motionFacing});
  let end={q:position.q,r:position.r};
  for(let n=0;n<remaining;n++){end=advanceHex(end,heading);if(!boardContains(map,end))return -Infinity;}
  const distance=Math.max(0,hexDistance(end,goal)-goal.radius);
  const error=distance?headingError(end,goal,position.facing):0;
  const speed=Math.abs(position.speed??state.speed);
  return -12*distance-error/30-speed*(distance?0.4:3)-cost*0.15;
 };
 const current=evaluate(ship,state.remaining,state.motionFacing);
 const choices=options.flatMap(x=>x.choices.slice(0,1)).filter(x=>['speed','turn','slide','advance','pivot','half-phase'].includes(x.action.type)&&safe(x)).map(choice=>({choice,score:evaluate(choice.position,choice.remaining,choice.motionFacing,choice.cost)}))
 .filter(x=>Number.isFinite(x.score)&&x.score>current+0.05)
 .sort((a,b)=>b.score-a.score||a.choice.cost-b.choice.cost||JSON.stringify(a.choice.action).localeCompare(JSON.stringify(b.choice.action)));
 return choices.length?asCommand(choices[0].choice,'npc-'+goal.type+'-waypoint'):fallback(baseline,'npc-'+goal.type+'-maintain-course');
}

export function aiNavigationCommand(observation,baseline,targetId){
 const ship=observation.ownShip,t=ship?.private_state?.trial,move=t?.movement;
 if(!move||move.turn!==observation.turn||ship.withdrawn)return fallback(baseline,'navigation-unavailable');
 const hull=hullProfile(t.libraryId);
 if(isStarbase(hull)||isOrbitalSatellite(hull))return fallback({type:'movement-done'},'stationary-installation-hold');
 const state=move.state,map=MAP_PRESETS[observation.mapPreset]??MAP_PRESETS.standard;
 const target=observation.enemies.find(e=>e.id===targetId&&e.ownerId&&e.ownerId!==observation.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn);
 const options=movementOptions(ship,observation.turn,observation.mapPreset,null,{navigationOnly:true,allocationLimit:AI_NAVIGATION.allocationLimit,speedChangeLimit:AI_SPEED.maxChange});
 // Existing extended turns are binding, not optional tactical choices.
 if(state.extendedTurn&&state.extendedTurn.startedTurn<observation.turn){
  const required=choose(options,a=>a.type==='extended-complete'||a.type==='extended-cancel',{allowOverthrust:true})[0];
  if(required)return asCommand(required,'navigation-complete-existing-turn');
 }
 if(observation.missionGoal&&((state.history??[]).filter(a=>a.type!=='advance').length<AI_NAVIGATION.maxVoluntaryActions))return npcNavigationChoice(observation,observation.missionGoal,options,baseline);
 if(!target)return fallback(baseline,'navigation-no-visible-target');
 const voluntary=(state.history??[]).filter(a=>a.type!=='advance').length;
 if(voluntary>=AI_NAVIGATION.maxVoluntaryActions)return fallback(baseline,'navigation-action-budget');
 const error=headingError(ship,target);
 const heading=movementHeading(state);
 const pathSafe=routeInside(map,ship,heading,state.remaining);
 // Choose only an ordinary legal one-hexside turn that strictly improves
 // bearing. A stationary ship may turn this round and accelerate next round.
 const turns=choose(options,a=>a.type==='turn').map(choice=>({
  choice,error:headingError(choice.position,target),
  safePath:routeInside(map,choice.position,movementHeading({...choice.position,motionFacing:choice.motionFacing??choice.position.facing}),choice.remaining)
 })).filter(x=>x.error+1e-6<error).sort((a,b)=>Number(b.safePath)-Number(a.safePath)||a.error-b.error||a.choice.cost-b.choice.cost||a.choice.action.direction-b.choice.action.direction);
 // Speed changes precede all manoeuvres. Compare maintaining speed with
 // every bounded legal, non-overthrust alternative, then re-plan after it.
 if(!state.started){
  const speeds=choose(options,a=>a.type==='speed'&&a.change!==0);
  const best=speeds.length?rankSpeedChoices({observation,target,choices:speeds,map,headingError})[0]:null;
  if(best?.choice.action)return asCommand(best.choice,Math.abs(best.choice.position.speed)<Math.abs(state.speed)?'navigation-predictive-brake':'navigation-predictive-accelerate');
 }
 // Immobile installations use their separate combat-pivot phase.
 if(!isStarbase(hull)&&!isOrbitalSatellite(hull)){
  const plan=searchTacticalMovement(observation,targetId,{voluntaryRemaining:AI_NAVIGATION.maxVoluntaryActions-voluntary});
  if(plan?.best?.actions.length)return asCommand({action:plan.best.actions[0]},'navigation-tactical-'+plan.best.actions[0].type);
  // If the existing trajectory has the best firing position, do not force a
  // nose-on turn just because it improves bearing.
  if(plan?.baseline)return fallback(baseline,'navigation-tactical-maintain-position');
 }
 if(turns.length&&(turns[0].safePath||!pathSafe))return asCommand(turns[0].choice,'navigation-turn-towards-target');
 // Advance one hex at a time while a legal turn may become available.
 // Straight movement is still compulsory, even when damage or a map edge
 // leaves no safe legal alternative. Never silently discard movement.
 if(state.remaining>0){
  const bulk=state.remaining>8&&(!state.turnDelayRemaining||state.turnDelayRemaining>=state.remaining)?choose(options,a=>a.type==='advance'&&a.hexes===state.remaining,{allowOverthrust:true})[0]:null;
  const single=bulk??choose(options,a=>a.type==='advance'&&a.hexes===1,{allowOverthrust:true})[0];
  if(single)return asCommand(single,state.turnDelayRemaining>0?'navigation-satisfy-turn-delay':'navigation-advance');
  return fallback(baseline,'navigation-compulsory-drift');
 }
 return fallback(baseline,'navigation-hold');
}
