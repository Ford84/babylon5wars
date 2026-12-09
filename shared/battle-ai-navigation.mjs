import {movementOptions} from './movement-options.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {bearingDegrees} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';

// Stage 4 deliberately uses a modest fixed cruising speed and stand-off.
// Predictive braking, ship-specific ranges and multi-turn search are Stage 5+.
export const AI_NAVIGATION=Object.freeze({cruiseSpeed:2,standOff:3,allocationLimit:32,maxVoluntaryActions:8});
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

export function aiNavigationCommand(observation,baseline,targetId){
 const ship=observation.ownShip,t=ship?.private_state?.trial,move=t?.movement;
 if(!move||move.turn!==observation.turn||ship.withdrawn)return fallback(baseline,'navigation-unavailable');
 const state=move.state,map=MAP_PRESETS[observation.mapPreset]??MAP_PRESETS.standard;
 const target=observation.enemies.find(e=>e.id===targetId&&e.ownerId&&e.ownerId!==observation.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn);
 const options=movementOptions(ship,observation.turn,observation.mapPreset,null,{navigationOnly:true,allocationLimit:AI_NAVIGATION.allocationLimit});
 // Existing extended turns are binding, not optional tactical choices.
 if(state.extendedTurn&&state.extendedTurn.startedTurn<observation.turn){
  const required=choose(options,a=>a.type==='extended-complete'||a.type==='extended-cancel',{allowOverthrust:true})[0];
  if(required)return asCommand(required,'navigation-complete-existing-turn');
 }
 if(!target)return fallback(baseline,'navigation-no-visible-target');
 const voluntary=(state.history??[]).filter(a=>a.type!=='advance').length;
 if(voluntary>=AI_NAVIGATION.maxVoluntaryActions)return fallback(baseline,'navigation-action-budget');
 const distance=hexDistance(ship,target),error=headingError(ship,target);
 const heading=movementHeading(state);
 const next=advanceHex(ship,heading);
 const movingCloser=hexDistance(next,target)<distance;
 const pathSafe=routeInside(map,ship,heading,state.remaining);
 // Choose only an ordinary legal one-hexside turn that strictly improves
 // bearing. A stationary ship may turn this round and accelerate next round.
 const turns=choose(options,a=>a.type==='turn').map(choice=>({
  choice,error:headingError(choice.position,target),
  safePath:routeInside(map,choice.position,(choice.position.facing+(choice.position.speed<0?3:0))%6,choice.remaining)
 })).filter(x=>x.error+1e-6<error).sort((a,b)=>Number(b.safePath)-Number(a.safePath)||a.error-b.error||a.choice.cost-b.choice.cost||a.choice.action.direction-b.choice.action.direction);
 // At the beginning of movement, use a simple speed adjustment only.
 if(!state.started){
  const speed=state.speed;
  let desired=speed;
  if(speed<0)desired=0;
  else if(!pathSafe||speed>AI_NAVIGATION.cruiseSpeed)desired=Math.max(0,Math.min(AI_NAVIGATION.cruiseSpeed,speed-1));
  else if(distance<=AI_NAVIGATION.standOff&&speed>0&&!(state.turnDelayRemaining>0&&error>30))desired=Math.max(0,speed-1);
  else if(speed===0&&state.turnDelayRemaining>0&&error>30)desired=1;
  else if(distance>AI_NAVIGATION.standOff&&error<=30+1e-6&&movingCloser)desired=Math.min(AI_NAVIGATION.cruiseSpeed,speed+1,distance-AI_NAVIGATION.standOff);
  const speeds=choose(options,(a,c)=>a.type==='speed'&&a.change!==0&&Math.abs(c.position.speed-desired)<Math.abs(speed-desired)&&
   (c.position.speed===0||Math.sign(c.position.speed)===Math.sign(speed||1)))
   .filter(c=>routeInside(map,ship,movementHeading({...state,speed:c.position.speed}),c.remaining)||!pathSafe&&c.remaining<state.remaining)
   .sort((a,b)=>Math.abs(a.position.speed-desired)-Math.abs(b.position.speed-desired)||a.cost-b.cost||a.action.change-b.action.change);
  if(speeds.length)return asCommand(speeds[0],speeds[0].position.speed>speed?'navigation-accelerate':'navigation-decelerate');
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
