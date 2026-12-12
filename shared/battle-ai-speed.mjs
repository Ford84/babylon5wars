import {hasBioDrives} from './shadow-stage1.mjs';
import {aiRolePreferences} from './battle-ai-roles.mjs';
import {hullProfile} from './hull-registry.mjs';
import {movementHull} from './battle-tractors.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
import {thrusterGroups} from './manoeuvre-thrusters.mjs';
import {speedThrusterSection} from './advanced-movement.mjs';
import {turnCostAtSpeed,turnChartDivisor} from './staged-movement.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {boardContains} from './battle-setup.mjs';
import {defensiveOnly} from './interception-policy.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {hexDistance} from './phases.mjs';
import {thrusterCostForOutput} from './thruster-criticals.mjs';

// Tactical estimates, not additional movement rules. Actual speed candidates
// are produced by the authoritative movement reducer before this policy runs.
export const AI_SPEED=Object.freeze({horizon:3,maxChange:10,maxProjectedSpeed:16,rangePenaltyBudget:6,maxRange:12});
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const point=p=>({q:p.q,r:p.r});
const safe=c=>!c.overthrust.length;
export function preferredEngagementRange(ship,turn){
 const t=ship.private_state.trial,h=hullProfile(t.libraryId),condition=effectiveCondition(t,turn),ranges=[];
 for(const m of h.weaponMounts??[]){
  if(!m.arc?.verified||condition.destroyedSystems.includes(m.id)||t.powerAllocation?.deactivated?.includes(m.id))continue;
  const w=h.weapons.find(w=>w.id===m.weaponId);
  if(!w||defensiveOnly(w)||w.weaponMovement||w.vorlonDynamicOnly||w.class==='Ballistic'||!Number.isFinite(w.rangePenaltyPerHex))continue;
  const penalty=Math.abs(w.rangePenaltyPerHex-(condition.weapons?.[m.id]?.rangeLoss??0));
  let range=penalty?Math.floor(AI_SPEED.rangePenaltyBudget/penalty)*(w.rangeHexesPerStep??1):AI_SPEED.maxRange;
  if(Number.isFinite(w.maximumRange))range=Math.min(range,w.maximumRange);
  range=clamp(range,1,AI_SPEED.maxRange);
  const n=Math.max(0,independentGunCount(w)-(condition.weapons?.[m.id]?.destroyedGuns?.length??0));
  for(let i=0;i<n;i++)ranges.push(range);
 }
 ranges.sort((a,b)=>a-b);
 const role=aiRolePreferences(ship,turn);
 return clamp(Math.round((ranges.length?ranges[Math.floor((ranges.length-1)/2)]:role.role==='capacitor'?6:3)*role.rangeFactor),1,AI_SPEED.maxRange);
}
export function turnReserve(hull,speed,error=0){
 const one=turnCostAtSpeed(speed,hull.turnCost,turnChartDivisor(hull,'turnCost',2));
 return one*(error>90?2:1);
}
// Conservative next-turn brake capacity: free generation only, no assumed
// purchased thrust, no voluntary overthrust. Reserve a normal turn's thrust.
export function futureBrakeCapacity(ship,turn,speed,error=0){
 const t=ship.private_state.trial,h=movementHull(t),e=effectiveCondition(t,turn);
 if(e.commandDisabled||e.powerOff||!Number.isFinite(h.accelerationCost)||h.accelerationCost<=0||speed===0)return 0;
 let budget=Math.max(0,e.freeThrust-turnReserve(h,speed,error));
 if(!isLightCombatVessel(h)){
  const state=t.movement.state,change=speed>0?-1:1,groups=thrusterGroups(t.libraryId);
  let section=change>0?'aft':'forward';
  if(h.graviticDrive){try{section=speedThrusterSection(state,change,{graviticDrive:true});}catch{return 0;}}
  else if(state.pivotActive)return 0;
  // Estimate the usable delivered output using the exact outlet/efficiency
  // cost function and fresh next-turn ratings. No hidden future damage rolls.
  const outlets=(hasBioDrives(h)?Object.keys(e.thrusterRatings):groups[section]??[]).map(id=>({id,rating:Math.max(0,(e.thrusterRatings[id]??0)-(t.terrainNebulaTurn===turn?1:0)),effects:t.condition.effects.thrusters?.[id]??{}}))
   .sort((a,b)=>(a.effects.efficiencyLosses??0)-(b.effects.efficiencyLosses??0)||(a.effects.outletFailures??0)-(b.effects.outletFailures??0)||a.id.localeCompare(b.id));
  let output=0;
  for(const outlet of outlets){
   const n=Math.min(outlet.rating,Math.max(0,Math.floor((budget-(outlet.effects.outletFailures??0))/(1+(outlet.effects.efficiencyLosses??0)))));
   budget-=thrusterCostForOutput(n,outlet.effects);output+=n;
  }
  budget=output;
 }
 return Math.floor(budget/(h.decelerationCost??h.accelerationCost));
}
// Distance travelled after this turn if braking begins next turn.
export function stoppingDistance(speed,brake){
 const v=Math.abs(speed);
 if(v===0)return 0;
 if(brake<=0)return Infinity;
 const n=Math.max(0,Math.ceil(v/brake)-1);
 return n*v-brake*n*(n+1)/2;
}
function advance(p,heading,steps,map){
 let q=point(p),inside=true;
 for(let i=0;i<steps;i++){q=advanceHex(q,heading);if(!boardContains(map,q)){inside=false;break;}}
 return {position:q,inside};
}
function enemyAdvance(enemy,p,map){
 if(!Number.isInteger(enemy.travelFacing)||enemy.travelFacing<0||enemy.travelFacing>5)return p;
 const result=advance(p,enemy.travelFacing,Math.min(AI_SPEED.maxProjectedSpeed,Math.abs(enemy.speed??0)),map);
 return result.inside?result.position:p;
}
export function rankSpeedChoices({observation,target,choices,map,headingError}){
 const ship=observation.ownShip,t=ship.private_state.trial,state=t.movement.state,h=movementHull(t),e=effectiveCondition(t,observation.turn);
 const role=aiRolePreferences(ship,observation.turn);
 const preferred=preferredEngagementRange(ship,observation.turn),distance=hexDistance(ship,target),error=headingError(ship,target);
 const available=Math.max(0,e.freeThrust+(t.powerAllocation?.purchasedThrust??0)-(t.movement.engineThrustSpent??0));
 const candidates=[{action:null,cost:0,position:ship,remaining:state.remaining,motionFacing:state.motionFacing,turnDelayRemaining:state.turnDelayRemaining,overthrust:[]},...choices.filter(safe)];
 const scored=[];
 for(const c of candidates){
  const v=c.position.speed;
  // A conventional pursuit never intentionally crosses through zero into
  // reverse. Existing reverse momentum is allowed and can be cancelled.
  if(v!==0&&Math.sign(v)!==Math.sign(state.speed||1))continue;
  const heading=movementHeading({...state,speed:v,motionFacing:c.motionFacing??state.motionFacing});
  const now=advance(ship,heading,c.remaining,map);
  const reserve=turnReserve(h,v,error);
  const spare=available-c.cost;
  const brake=futureBrakeCapacity(ship,observation.turn,v,error);
  const stop=stoppingDistance(v,brake);
  const predictedTarget=target.movementPending?enemyAdvance(target,point(target),map):point(target);
  const d1=hexDistance(now.position,predictedTarget);
  let own=now.position,foe=predictedTarget,speed=Math.abs(v),forecast=0,exit=!now.inside;
  // Target's current direction/speed is observable, future commands are not.
  // First turn extrapolates only if the target has not yet moved.
  for(let i=1;i<AI_SPEED.horizon;i++){
   foe=enemyAdvance(target,foe,map);
   speed=Math.max(0,speed-brake);
   const next=advance(own,heading,speed,map);
   own=next.position;exit||=!next.inside;
   forecast+=Math.max(0,preferred-hexDistance(own,foe))*3;
  }
  const forward=advanceHex(ship,heading),closing=hexDistance(forward,target)<distance;
  const pursuitRoom=Math.max(0,hexDistance(ship,predictedTarget)-preferred);
  // At range, favour braking enough to remain in arc. When off-axis, slow
  // down to turn; retain one hex if required to clear an outstanding delay.
  const turnNeeded=error>30+1e-6;
  const targetSpeed=turnNeeded?(c.turnDelayRemaining>0?1:0):Math.max(0,Math.min(role.speedCap,pursuitRoom+(target.travelFacing===heading?Math.min(3,Math.abs(target.speed??0)):0)));
  const targetTravel=target.travelFacing===heading?Math.min(AI_SPEED.maxProjectedSpeed,Math.abs(target.speed??0)):0;
  const stoppingRisk=closing?Math.max(0,c.remaining+stop-pursuitRoom-targetTravel):Math.abs(v)+stop;
  // Check the whole straight braking path even beyond the three-turn scoring horizon.
  const stoppingPath=c.remaining+stop;
  if(Number.isFinite(stoppingPath)&&!advance(ship,heading,stoppingPath,map).inside)exit=true;
  const brakeRisk=Number.isFinite(stoppingRisk)?stoppingRisk:1000;
  const progress=distance-d1;
  // Near target or off-axis, reserve manoeuvrability over raw closing speed.
  // Map exits and unfunded turns dominate the ordinary range preference.
  const score=(exit?10000:0)+(Math.abs(v)>role.speedCap?25*(Math.abs(v)-role.speedCap):0)
   +Math.max(0,reserve-spare)*18
   +Math.abs(v-targetSpeed)*(turnNeeded?12:1.5)
   +Math.abs(d1-preferred)*(turnNeeded?0.5:3)
   +brakeRisk*(turnNeeded?3:7)+forecast
   -Math.max(0,progress)*0.5+c.cost*0.35
   +(v<0?Math.abs(v)*2:0);
  const retreatScore=role.role==='civilian'?((exit?10000:0)+Math.max(0,reserve-spare)*18+Math.max(0,Math.abs(v)-role.speedCap)*25-3*d1+(closing?Math.abs(v)*12:0)+c.cost*.35):score;
  scored.push({choice:c,score:retreatScore,preferred,brake,stoppingDistance:stop,reserve,spare,forecast,exit});
 }
 return scored.sort((a,b)=>a.score-b.score||a.choice.cost-b.choice.cost||Math.abs(a.choice.position.speed)-Math.abs(b.choice.position.speed)||a.choice.position.speed-b.choice.position.speed);
}
