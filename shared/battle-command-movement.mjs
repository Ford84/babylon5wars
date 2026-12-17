import {recordDewMovementEnd} from './battle-dew-mines.mjs';
import {triggerBattleMineEntry} from './battle-mine-attacks.mjs';
import {observeBattleMineMovement} from './battle-minefield.mjs';
import {refreshShadowTelepathy} from './shadow-special-battle.mjs';
import {solidTerrainAt,expandPlanetaryDebris} from './terrain-physical.mjs';
import {resolveTerrainSurface,applyDebrisEntry} from './terrain-surface.mjs';
import {resolveWhirlpoolDrift} from './battle-hyperspace-whirlpool.mjs';
import {resolveHyperspaceEntry} from './hyperspace-effect-stack.mjs';
import {clearForcedApproach} from './forced-jump-entry.mjs';
import {moveBattleWaveforms} from './battle-hyperspace-waveforms.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {declareShadowHalfPhase} from './shadow-phase-battle.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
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
import {terrainEntries,hexInHazard,resolveAtmospherePass,resolveAsteroidImpact} from './terrain-hazards.mjs';
import {applyTerrainShipDamage,applyTerrainSmallCraftDamage} from './terrain-hazard-damage.mjs';
import {resolveDustPass} from './terrain-hazards.mjs';
import {startMeteorExposure,meteorTerrainEntries} from './terrain-meteor-strikes.mjs';
import {noteDarkMatterMovement} from './dark-matter-battle.mjs';
import {movementHeading,movementCompletionStatus} from './movement-rules.mjs';
import {hasBattleChameleon,refreshBattleChameleons,revealForObservedManoeuvre} from './battle-chameleon.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
function travelSide(ship){const heading=movementHeading({facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state?.motionFacing??ship.facing,speed:ship.speed});const relative=((heading-ship.facing)%6+6)%6;return relative===0?'forward':relative===3?'aft':relative===1||relative===2?'port':'starboard';}
export function resolveDustAfterMovement(s,die){
 if(s.movementHazardsResolvedTurn===s.turn)return true;
 if(!resolveWhirlpoolDrift(s,'after',die))return false;
 expandPlanetaryDebris(s);
 moveBattleWaveforms(s,die);
 for(const ship of s.ships.filter(x=>live(x,s.turn))){
  const exposure=trial(ship).terrainAtmosphere;
  if(exposure?.turn!==s.turn||!exposure.effectiveThickness)continue;
  const before=Math.abs(ship.speed),after=Math.max(0,before-exposure.effectiveThickness),sign=Math.sign(ship.speed||1);
  ship.speed=sign*after;if(trial(ship).movement?.state){trial(ship).movement.state.speed=ship.speed;trial(ship).movement.state.remaining=0;}
  record(s,'terrain_atmosphere_drag',{shipId:ship.id,effectiveThickness:exposure.effectiveThickness,speedBefore:before,speedAfter:after});
 }
 const hazards=(s.scenario?.terrainHazards??[]).filter(h=>h.type==='dust');
 for(const ship of s.ships.filter(x=>live(x,s.turn)))for(const hazard of hazards)if(hexInHazard(hazard,ship)){
  const hull=hullProfile(trial(ship).libraryId),effect=resolveDustPass({speed:Math.abs(ship.speed),profile:hull}),result=applyTerrainShipDamage({ship,damage:effect.damage,incoming:travelSide(ship),die,linkedStructure:true});
  record(s,'terrain_hazard_resolved',{shipId:ship.id,hazardId:hazard.id,hazardType:'dust',q:ship.q,r:ship.r,speed:Math.abs(ship.speed),...effect,damage:effect.damage,damageTrace:result.trace});
 }
 for(const unit of activeSmallCraft(s)){
  const exposure=unit.terrainAtmosphere;if(exposure?.turn===s.turn&&exposure.effectiveThickness){const before=Math.abs(unit.speed),after=Math.max(0,before-exposure.effectiveThickness),sign=Math.sign(unit.speed||1);unit.speed=sign*after;if(unit.movement)unit.movement.remaining=0;record(s,'terrain_atmosphere_drag',{shipId:unit.id,effectiveThickness:exposure.effectiveThickness,speedBefore:before,speedAfter:after});}
  for(const hazard of hazards)if(hexInHazard(hazard,unit)){
   const heading=movementHeading(unit),relative=((heading-unit.facing)%6+6)%6,direction=relative===0?'forward':relative===3?'aft':relative===1||relative===2?'port':'starboard',effect=resolveDustPass({speed:Math.abs(unit.speed),profile:terrainUnitProfile(unit),smallCraft:true}),result=applyTerrainSmallCraftDamage({unit,damage:effect.damage,direction,die,turn:s.turn});
   record(s,'terrain_hazard_resolved',{shipId:unit.id,hazardId:hazard.id,hazardType:'dust',q:unit.q,r:unit.r,speed:Math.abs(unit.speed),...effect,damage:effect.damage,damageTrace:result.trace});
  }
 }
 s.movementHazardsResolvedTurn=s.turn;return true;
}
export function handleMovement(s,playerId,command,die,{ship,t,e,lock},context){
 const {checkVictory,next,beginFighterOrders}=context;
 if(command.type==='half-phase'&&s.phase==='movement'&&s.operations){
  if(currentMover(s)?.id!==ship.id||ship.owner_id!==playerId)fail('Wait for your movement step');declareShadowHalfPhase(s,ship,command.drives);
 }else if(command.type==='hangar-grapple'&&s.operations&&s.phase==='movement'){
  if(phaseRestrictions(t.condition.damage,s.turn).fighterBlocked)fail('Phasing prevents recovery');
  if(currentMover(s)?.id!==ship.id||ship.owner_id!==playerId)fail('Wait for your carrier movement');
  recoverHangarGrapple(s,ship,command);
 }else if(command.type==='move'&&s.phase==='movement'){
  const action=command.action,advanceAfter=command.advanceAfter??0;
  if(s.operations&&(currentMover(s)?.id!==ship.id||ship.owner_id!==playerId||command.shipId&&command.shipId!==ship.id))fail('Wait for your movement step');
  if(action?.type==='advance'&&(!int(action.hexes,1)||action.hexes>t.movement.state.remaining))fail('Invalid movement segment');
  if(t.shadowTelepathControl?.turn===s.turn&&t.shadowTelepathControl.straightLineOnly&&action?.type!=='advance')fail('Vorlon telepath must maintain straight-line movement');
  if(t.condition.damage.shadowRescue&&(action?.type!=='advance'||command.enterPointId))fail('Rescue pair must maintain matched straight-line movement during docking and escape');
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
  let result,stopForJump=false;const cssPresent=hasBattleChameleon(s);
  const track=(before,r)=>{const observed=r.movement.history.at(-1),hazards=s.scenario?.terrainHazards??[],path=observed?.path??[],stop=path.findIndex(p=>solidTerrainAt(s.scenario,p));if(stop>=0){const point=path[stop];Object.assign(r.nextShip,point);Object.assign(r.movement,point);observed.path=path.slice(0,stop+1);}const hazardShip={...ship,...r.nextShip,private_state:r.nextPrivateState};for(const entry of meteorTerrainEntries(hazards,observed?.path??[])){if(hazardShip.private_state.trial.condition.damage.shipDestroyed)break;const hazard=hazards.find(x=>x.id===entry.hazardId),hull=hullProfile(trial(ship).libraryId),relative=((r.movement.motionFacing-r.movement.facing)%6+6)%6,incoming=relative===0?'forward':relative===3?'aft':relative===1||relative===2?'port':'starboard';if(entry.hazardType==='atmosphere'){
    const speed=Math.abs(r.movement.speed),effect=resolveAtmospherePass({thickness:hazard.thickness,speed,profile:hull,atmosphericCapable:hull?.atmosphericCapable===true});let atmosphere=r.nextPrivateState.trial.terrainAtmosphere;
    if(!atmosphere||atmosphere.turn!==s.turn)atmosphere={turn:s.turn,effectiveThickness:0};atmosphere.effectiveThickness=Math.max(atmosphere.effectiveThickness,effect.effectiveThickness);r.nextPrivateState.trial.terrainAtmosphere=atmosphere;
    const applied=effect.damage?applyTerrainShipDamage({ship:hazardShip,damage:effect.damage,incoming,die,armourBypass:true}):{trace:[]};
    record(s,'terrain_hazard_resolved',{shipId:before.id,...entry,effectiveThickness:effect.effectiveThickness,speedDuringPass:speed,damage:effect.damage,damageType:effect.damage?'unarmoured-atmospheric-volley':null,damageTrace:applied.trace});
   }else if(entry.hazardType==='asteroid'){
    if(phaseRestrictions(r.nextPrivateState.trial.condition.damage,s.turn).half){record(s,'shadow_half_phase_asteroid_pass',{shipId:before.id,...entry});continue;}
    const speed=Math.abs(r.movement.speed),roll=die(10),impact=resolveAsteroidImpact({speed,roll,profile:hull}),applied=applyTerrainShipDamage({ship:hazardShip,damage:impact.damage,incoming,die,mode:'raking'});
    record(s,'terrain_hazard_resolved',{shipId:before.id,...entry,...impact,roll,damage:impact.damage,damageTrace:applied.trace});
   }else if(entry.hazardType==='debris'){applyDebrisEntry(s,{...hazardShip,q:entry.q,r:entry.r},hazard,incoming,die);
   }else if(entry.hazardType==='meteor-swarm'){
    if(!startMeteorExposure(s,hazardShip,entry,hazard,die))break;
   }else record(s,'terrain_hazard_entered',{shipId:before.id,...entry});
   if(hazardShip.private_state.trial.condition.damage.shipDestroyed){const point={q:entry.q,r:entry.r};Object.assign(r.nextShip,point);Object.assign(r.movement,point,{remaining:0});observed.path=observed.path.slice(0,observed.path.findIndex(p=>p.q===point.q&&p.r===point.r)+1);break;}
  }if(!s.meteorPending&&!hazardShip.private_state.trial.condition.damage.shipDestroyed&&(before.q!==r.nextShip.q||before.r!==r.nextShip.r)){for(const point of observed?.path??[]){const contact=resolveTerrainSurface(s,{...hazardShip,...point},die);if(contact?.crashed){Object.assign(r.nextShip,point);Object.assign(r.movement,point,{remaining:0});break;}}}if(!hazardShip.private_state.trial.condition.damage.shipDestroyed)observeBattleMineMovement(s,hazardShip,observed?.path??[]);noteDarkMatterMovement(s,{...ship,...r.nextShip,private_state:r.nextPrivateState},{q:before.q,r:before.r},{q:r.nextShip.q,r:r.nextShip.r});noteEnormousEntry(s,before,{...before,...r.nextShip,private_state:r.nextPrivateState});trackSustainedPrimitive(s,before,r);if(cssPresent){for(const point of observed?.path??[])refreshBattleChameleons(s,effectiveCondition,{id:before.id,...point});if(!s.operations&&s.mapEnvironment==='normal-space'&&observed)revealForObservedManoeuvre(s,ship,observed,hullProfile,before.speed);if(trial(ship).chameleon)r.nextPrivateState.trial.chameleon=trial(ship).chameleon;}if((s.ballisticSalvos?.length||s.minefield?.combatResearch)&&(before.q!==r.nextShip.q||before.r!==r.nextShip.r)){s.lastHexEntry??={};s.lastHexEntry[before.id]={q:before.q,r:before.r};}};
  const preserveHistory=r=>{
   const records=trial(ship).advancedSystems?.sustainedMovement;
   if(records&&r.nextPrivateState.trial.advancedSystems)r.nextPrivateState.trial.advancedSystems.sustainedMovement=records;
  };
  const apply=(a)=>{const from={q:ship.q,r:ship.r},previous=structuredClone(ship);result=commitMovement({ship,privateState:{trial:projectTrial(trial(ship),s.turn)},turn:s.turn,action:a,mapPreset:s.mapPreset,onStep:track});preserveHistory(result);Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;if(s.operations){noteEntry(s,ship,from);checkPointRange(s,ship);}if(!triggerBattleMineEntry(s,ship,from,die))return;if(!s.meteorPending){const entered={q:ship.q,r:ship.r};resolveHyperspaceEntry(s,ship,from,die);if(ship.q!==entered.q||ship.r!==entered.r)clearForcedApproach(s,ship);}else s.meteorPending.from=from;if(!live(ship,s.turn))return;const followerBefore=new Map([...s.ships,...activeSmallCraft(s)].map(u=>[u.id,structuredClone(u)]));for(const follower of [...moveTractorFollowers(s,previous,ship),...followGrapples(s,previous,ship)]){const prior=followerBefore.get(follower.id);if(prior)noteEnormousEntry(s,prior,follower);sampleSustainedMovement(s,follower);}if(s.operations&&!trial(ship).condition.damage.shipDestroyed){checkPointRange(s,ship);if(!s.meteorPending&&command.enterPointId&&entryOptions(s,ship).some(p=>p.id===command.enterPointId))enterJump(s,ship,command.enterPointId);else if(!s.meteorPending&&!command.enterPointId&&(from.q!==ship.q||from.r!==ship.r)&&entryOptions(s,ship).length)stopForJump=true;}if(s.shadowTelepaths){s.approaches??={};for(const other of s.ships.filter(x=>x.id!==ship.id&&x.q===ship.q&&x.r===ship.r&&(previous.q!==x.q||previous.r!==x.r))){s.approaches[ship.id]={...s.approaches[ship.id],[other.id]:{q:previous.q,r:previous.r}};s.approaches[other.id]={...s.approaches[other.id],[ship.id]:{q:other.q,r:other.r}};}refreshShadowTelepathy(s);}};
  const meteorTerrain=(s.scenario?.terrainHazards??[]).some(h=>h.type==='meteor-swarm');
  if(meteorTerrain){
   // Single-step even a combined manoeuvre/travel command so no future
   // hex is entered or rolled before a pending strike has been decided.
   if(action.type==='advance'){
    if(!int(action.hexes,1)||action.hexes>trial(ship).movement.state.remaining)fail('Invalid movement segment');
    for(let i=0;i<action.hexes&&!stopForJump&&!s.minePending&&!s.meteorPending&&live(ship,s.turn)&&trial(ship).movement.state.remaining>0;i++)apply({type:'advance',hexes:1});
   }else{
    apply(action);
    for(let i=0;i<advanceAfter&&!stopForJump&&!s.minePending&&!s.meteorPending&&live(ship,s.turn)&&trial(ship).movement.state.remaining>0;i++)apply({type:'advance',hexes:1});
   }
   if(!s.minePending&&!s.meteorPending&&command.enterPointId&&!ship.withdrawn&&!ship.whirlpoolExpelled&&live(ship,s.turn))fail('Selected jump point was not crossed through its entry side');
  }else if(s.hyperspaceWhirlpoolState||s.hyperspaceWaveformState){
   if(action.type==='advance'){if(!int(action.hexes,1)||action.hexes>trial(ship).movement.state.remaining)fail('Invalid movement segment');for(let i=0;i<action.hexes&&!stopForJump&&!s.minePending&&!s.meteorPending&&live(ship,s.turn)&&trial(ship).movement.state.remaining>0;i++)apply({type:'advance',hexes:1});}
   else {apply(action);for(let i=0;i<advanceAfter&&!stopForJump&&!s.minePending&&!s.meteorPending&&live(ship,s.turn)&&trial(ship).movement.state.remaining>0;i++)apply({type:'advance',hexes:1});}
   if(!s.minePending&&!s.meteorPending&&command.enterPointId&&!ship.withdrawn&&!ship.whirlpoolExpelled&&live(ship,s.turn))fail('Selected jump point was not crossed through its entry side');
  }else if(!s.operations){if(action.type==='advance'&&!advanceAfter){for(let i=0;i<action.hexes&&!ship.withdrawn&&!trial(ship).condition.damage.shipDestroyed;i++){if(trial(ship).movement.state.remaining<=0)break;apply({type:'advance',hexes:1});}}else{result=commitMovement({ship,privateState:{trial:projectTrial(t,s.turn)},turn:s.turn,action,advanceAfter,mapPreset:s.mapPreset,onStep:track});preserveHistory(result);Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;}}
  else{const count=action.type==='advance'?action.hexes:0;if(count){for(let i=0;i<count&&!stopForJump&&!s.minePending&&!s.meteorPending&&!ship.withdrawn&&!trial(ship).condition.damage.shipDestroyed;i++)apply({type:'advance',hexes:1});}else apply(action);for(let i=0;i<advanceAfter&&!stopForJump&&!s.minePending&&!s.meteorPending&&!ship.withdrawn&&!trial(ship).condition.damage.shipDestroyed;i++)apply({type:'advance',hexes:1});if(!s.minePending&&!s.meteorPending&&command.enterPointId&&!ship.withdrawn&&!trial(ship).condition.damage.shipDestroyed)fail('Selected jump point was not crossed through its entry side');}

  if(before.find(x=>x.id===ship.id).q!==ship.q||before.find(x=>x.id===ship.id).r!==ship.r)for(const other of units.filter(x=>x.id!==ship.id&&x.q===ship.q&&x.r===ship.r)){
   const a=before.find(x=>x.id===ship.id),b=before.find(x=>x.id===other.id);
   if(a.q!==b.q||a.r!==b.r){s.approaches[ship.id]={...s.approaches[ship.id],[other.id]:{shooter:a,target:b}};s.approaches[other.id]={...s.approaches[other.id],[ship.id]:{shooter:b,target:a}};}
  }
  if(stopForJump)record(s,'movement_paused_for_jump',{shipId:ship.id,q:ship.q,r:ship.r,remaining:trial(ship).movement.state.remaining});
  revealForObservedManoeuvre(s,ship,action,hullProfile);
  refreshBattleChameleons(s,effectiveCondition);
  const bounds=MAP_PRESETS[s.mapPreset];
  if(!boardContains(bounds,ship)){ship.withdrawn=true;if(targetGrapples(s,ship.id).length)leaveWithGrapples(s,ship);for(const link of tractorSourceLinks(s,ship.id)){const follower=[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].find(x=>x.id===link.targetId);if(follower){if(['shuttle','fighter-flight','combat-flyer'].includes(follower.kind))follower.status='escaped';else follower.withdrawn=true;}}refreshTractorLinks(s);record(s,'ship_withdrew',{shipId:ship.id});checkVictory(s);}
  if(!s.meteorPending&&trial(ship).condition.damage.shipDestroyed){if(s.operations)s.unitLocks[ship.id]=true;else lock();checkVictory(s,die);}else if(s.operations&&ship.escaped||(s.hyperspaceWhirlpoolState||s.hyperspaceWaveformState)&&!live(ship,s.turn))checkVictory(s,die);
  record(s,'ship_moved',{shipId:ship.id,action:action.type,advanceAfter,q:ship.q,r:ship.r,facing:ship.facing,speed:ship.speed,thrustSpent:result.engineThrustSpent,actionThrust:result.engineThrustSpent-(t.movement?.engineThrustSpent??0),thrusters:action.thrusters??{},turnDelayRemaining:result.movement.turnDelayRemaining});
 }else if(command.type==='movement-done'&&s.phase==='movement'){
  const mover=s.operations?currentMover(s):ship;
  if(!mover||mover.owner_id!==playerId||command.shipId&&command.shipId!==mover.id)fail('Wait for your movement step');
  const completion=movementCompletionStatus(['shuttle','fighter-flight'].includes(mover.kind)?mover.movement:trial(mover).movement.state,{held:!!tractorTargetLink(s,mover.id)});
  if(!completion.canFinish)fail('Complete the unit’s remaining movement');
  if(s.operations){recordDewMovementEnd(s,mover);s.unitLocks[mover.id]=true;}else{lock();if(members(s).every(p=>s.locks[p])){resolveDustAfterMovement(s,die);if((s.hyperspaceWhirlpoolState||s.hyperspaceWaveformState)&&checkVictory(s,die))return true;finishSustainedMovement(s);next(s,'fire_commit');}}
 }else return false;
 return true;
}
