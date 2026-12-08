import {noteEnormousEntry} from './enormous-collision.mjs';
import {recoverHangarGrapple} from './hangar-grapple.mjs';
import {followGrapples,leaveWithGrapples,targetGrapples} from './grappling-claw-battle.mjs';
import {tractorSourceLink,tractorSourceLinks,tractorTargetLink,breakTractorByThrust,moveTractorFollowers,refreshTractorLinks} from './battle-tractors.mjs';
import {sampleSustainedMovement,trackSustainedPrimitive,finishSustainedMovement} from './sustained-movement-history.mjs';
import {currentMover,checkPointRange,noteEntry,entryOptions,enterJump,activeSmallCraft} from './vorchan-operations.mjs';
import {commitMovement} from './movement-commit.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hasBattleChameleon,refreshBattleChameleons,revealForObservedManoeuvre} from './battle-chameleon.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handleMovement(s,playerId,command,die,{ship,t,e,lock},context){
 const {checkVictory,next,beginFighterOrders}=context;
 if(command.type==='hangar-grapple'&&s.operations&&s.phase==='movement'){
  if(currentMover(s)?.id!==ship.id||ship.owner_id!==playerId)fail('Wait for your carrier movement');
  recoverHangarGrapple(s,ship,command);
 }else if(command.type==='move'&&s.phase==='movement'){
  const action=command.action,advanceAfter=command.advanceAfter??0;
  const held=tractorTargetLink(s,ship.id);
  if(held){
   if(held.kind!=='tow'||action?.type==='advance'||!Object.values(action?.thrusters??{}).some(n=>n>0)||e.commandDisabled||e.powerOff||e.freeThrust+(t.powerAllocation?.purchasedThrust??0)<=0)fail('Tractored target must hold or spend thrust to break the tow');
   // Validate the actual powered manoeuvre before releasing the link.
   const preview=commitMovement({ship,privateState:{trial:projectTrial(t,s.turn)},turn:s.turn,action,mapPreset:s.mapPreset});
   if(preview.engineThrustSpent<=(t.movement?.engineThrustSpent??0))fail('Tractor disruption requires actual generated thrust');
   breakTractorByThrust(s,ship.id);
  }
  if(tractorSourceLink(s,ship.id)&&(command.enterPointId||['extended-start','extended-complete','extended-cancel'].includes(action?.type)))fail('Release tractor before jump entry or extended turns');
  if(!int(advanceAfter)||advanceAfter>10000||advanceAfter&&['advance','slide','extended-cancel'].includes(action?.type))fail('Invalid automatic movement segment');
  if(!action||e.commandDisabled&&action.type!=='advance')fail('Command damage permits only inertial movement');
  if(e.powerOff&&action.type!=='advance')fail('Reactor shutdown permits only inertial movement');
  const units=[...s.ships,...activeSmallCraft(s)];
  const before=units.map(x=>({id:x.id,q:x.q,r:x.r}));
  let result;const cssPresent=hasBattleChameleon(s);
  const track=(before,r)=>{noteEnormousEntry(s,before,{...before,...r.nextShip,private_state:r.nextPrivateState});trackSustainedPrimitive(s,before,r);if(cssPresent){const observed=r.movement.history.at(-1);for(const point of observed?.path??[])refreshBattleChameleons(s,effectiveCondition,{id:before.id,...point});if(!s.operations&&s.mapEnvironment==='normal-space'&&observed)revealForObservedManoeuvre(s,ship,observed,hullProfile,before.speed);if(trial(ship).chameleon)r.nextPrivateState.trial.chameleon=trial(ship).chameleon;}if(s.ballisticSalvos?.length&&(before.q!==r.nextShip.q||before.r!==r.nextShip.r)){s.lastHexEntry??={};s.lastHexEntry[before.id]={q:before.q,r:before.r};}};
  const preserveHistory=r=>{
   const records=trial(ship).advancedSystems?.sustainedMovement;
   if(records&&r.nextPrivateState.trial.advancedSystems)r.nextPrivateState.trial.advancedSystems.sustainedMovement=records;
  };
  const apply=(a)=>{const from={q:ship.q,r:ship.r},previous=structuredClone(ship);result=commitMovement({ship,privateState:{trial:projectTrial(trial(ship),s.turn)},turn:s.turn,action:a,mapPreset:s.mapPreset,onStep:track});preserveHistory(result);Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;const followerBefore=new Map([...s.ships,...activeSmallCraft(s)].map(u=>[u.id,structuredClone(u)]));for(const follower of [...moveTractorFollowers(s,previous,ship),...followGrapples(s,previous,ship)]){const prior=followerBefore.get(follower.id);if(prior)noteEnormousEntry(s,prior,follower);sampleSustainedMovement(s,follower);}if(s.operations){noteEntry(s,ship,from);checkPointRange(s,ship);if(command.enterPointId&&entryOptions(s,ship).some(p=>p.id===command.enterPointId))enterJump(s,ship,command.enterPointId);}};
  if(!s.operations){result=commitMovement({ship,privateState:{trial:projectTrial(t,s.turn)},turn:s.turn,action,advanceAfter,mapPreset:s.mapPreset,onStep:track});preserveHistory(result);Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;}
  else{const count=action.type==='advance'?action.hexes:0;if(count){for(let i=0;i<count&&!ship.withdrawn;i++)apply({type:'advance',hexes:1});}else apply(action);for(let i=0;i<advanceAfter&&!ship.withdrawn;i++)apply({type:'advance',hexes:1});if(command.enterPointId&&!ship.escaped)fail('Selected jump point was not crossed through its entry side');}

  if(before.find(x=>x.id===ship.id).q!==ship.q||before.find(x=>x.id===ship.id).r!==ship.r)for(const other of units.filter(x=>x.id!==ship.id&&x.q===ship.q&&x.r===ship.r)){
   const a=before.find(x=>x.id===ship.id),b=before.find(x=>x.id===other.id);
   if(a.q!==b.q||a.r!==b.r){s.approaches[ship.id]={...s.approaches[ship.id],[other.id]:{shooter:a,target:b}};s.approaches[other.id]={...s.approaches[other.id],[ship.id]:{shooter:b,target:a}};}
  }
  revealForObservedManoeuvre(s,ship,action,hullProfile);
  refreshBattleChameleons(s,effectiveCondition);
  const bounds=MAP_PRESETS[s.mapPreset];
  if(!boardContains(bounds,ship)){ship.withdrawn=true;if(targetGrapples(s,ship.id).length)leaveWithGrapples(s,ship);for(const link of tractorSourceLinks(s,ship.id)){const follower=[...s.ships,...(s.shuttles??[])].find(x=>x.id===link.targetId);if(follower){if(follower.kind==='shuttle')follower.status='escaped';else follower.withdrawn=true;}}refreshTractorLinks(s);record(s,'ship_withdrew',{shipId:ship.id});checkVictory(s);}
  if(s.operations&&ship.escaped)checkVictory(s);
  record(s,'ship_moved',{shipId:ship.id,action:action.type,advanceAfter,q:ship.q,r:ship.r,facing:ship.facing,speed:ship.speed,thrustSpent:result.engineThrustSpent,actionThrust:result.engineThrustSpent-(t.movement?.engineThrustSpent??0),thrusters:action.thrusters??{},turnDelayRemaining:result.movement.turnDelayRemaining});
 }else if(command.type==='movement-done'&&s.phase==='movement'){
  const mover=s.operations?currentMover(s):ship;
  if(!tractorTargetLink(s,mover.id)&&(['shuttle','fighter-flight'].includes(mover.kind)?mover.movement.remaining:trial(mover).movement.state.remaining)!==0)fail('Complete the unit’s remaining movement');
  if(s.operations){s.unitLocks[mover.id]=true;if(!currentMover(s))beginFighterOrders(s);}else{lock();if(members(s).every(p=>s.locks[p])){finishSustainedMovement(s);next(s,'fire_commit');}}
 }else return false;
 return true;
}
