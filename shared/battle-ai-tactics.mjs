import {aiRolePreferences} from './battle-ai-roles.mjs';
import {AI_LIMITS} from './battle-ai.mjs';
import {movementOptions} from './movement-options.mjs';
import {applyVorchanStage} from './vorchan-stage-server.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {hexDistance} from './phases.mjs';
import {hullProfile} from './hull-registry.mjs';
import {movementHull} from './battle-tractors.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {preferredEngagementRange,futureBrakeCapacity,stoppingDistance,turnReserve,AI_SPEED} from './battle-ai-speed.mjs';
import {supportedMode,meanDamage,hitEstimate} from './battle-ai-combat.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {variableRate,rateReadiness} from './weapon-rate-of-fire.mjs';
import {defensiveOnly} from './interception-policy.mjs';
import {guardianAllowsRole} from './guardian-array.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
import {checkMountArc,lineOfSight,facingDirections,bearingDegrees} from './weapon-targeting.mjs';

// Search budgets are policy limits, not ship rules. One primitive is committed,
// then the policy replans from the authoritative result (including damage).
export const AI_TACTICS=Object.freeze({depth:AI_LIMITS.searchDepth,candidates:AI_LIMITS.candidatesPerDecision,beamWidth:3,allocationLimit:8,previewBudget:128,maxTargets:4,maxGuns:48,minimumGain:0.05});
const mod=n=>((n%360)+360)%360;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const tr=s=>s.private_state.trial;
const mstate=s=>tr(s).movement.state;
const eligible=(o,e)=>e&&e.ownerId&&e.ownerId!==o.actorId&&!e.contactOnly&&!e.withdrawn&&!e.destroyed&&Number.isInteger(e.q)&&Number.isInteger(e.r);
function headingError(ship,target){
 if(hexDistance(ship,target)===0)return 180;
 const a=bearingDegrees(ship,target).angle;if(!Number.isFinite(a))return 180;
 const d=mod(a-(-60+60*ship.facing));return Math.min(d,360-d);
}
function projectedEnemy(e,map){
 const h=hullProfile(e.libraryId);
 if(!h)return null;
 let p={q:e.q,r:e.r};
 if(e.movementPending&&Number.isInteger(e.travelFacing)&&e.travelFacing>=0&&e.travelFacing<6){
  for(let i=0;i<Math.min(AI_SPEED.maxProjectedSpeed,Math.abs(e.speed??0));i++){
   const next=advanceHex(p,e.travelFacing);if(!boardContains(map,next))break;p=next;
  }
 }
 return {...e,...p,owner_id:e.ownerId,hullClass:h.class,public_state:{libraryId:h.id,rolled:!!e.rolled}};
}
function weaponProfiles(o,ship,preferred){
 const trial=tr(ship),h=hullProfile(trial.libraryId),condition=effectiveCondition(trial,o.turn),profiles=[];
 for(const mount of h.weaponMounts??[]){
  if(!mount.arc?.verified||condition.destroyedSystems.includes(mount.id)||trial.powerAllocation?.deactivated?.includes(mount.id))continue;
  const card=h.weapons.find(w=>w.id===mount.weaponId);
  if(!card||card.weaponMovement||card.vorlonDynamicOnly||card.class==='Ballistic')continue;
  for(let gun=1;gun<=independentGunCount(card);gun++){
   if(profiles.length>=AI_TACTICS.maxGuns)return profiles;
   let best=null;
   for(const mode of (card.modes??[]).filter(supportedMode)){
    const weapon=weaponForMode(card,mode);
    if(!Number.isFinite(weapon.rangePenaltyPerHex)||defensiveOnly(weapon)||o.terrainType==='nebula'&&weapon.class==='Electromagnetic'&&!isFirstOneTechnology(h))continue;
    for(const rate of variableRate(weapon)?[...new Set(weapon.firingOptions.map(x=>x.turns))]:[null]){
     const ready=weaponReadiness({trial,mountId:mount.id,gun,turn:o.turn,mode,rateOfFireTurns:rate});
     if(!ready.ready)continue;
     const option=rateReadiness({weapon,history:trial.weaponReadiness[mount.id][gun],turn:o.turn,order:rate===null?{}:{rateOfFireTurns:rate}}).option;
     const weight=meanDamage(option,preferred);
     if(Number.isFinite(weight)&&weight>0&&(!best||weight>best.weight))best={mount,weapon,option,gun,weight};
    }
   }
   if(best)profiles.push(best);
  }
 }
 return profiles;
}
export function tacticalContext(observation,targetId){
 const root=observation.ownShip,map=MAP_PRESETS[observation.mapPreset]??MAP_PRESETS.standard;
 const preferred=preferredEngagementRange(root,observation.turn);
 const targets=observation.enemies.filter(e=>eligible(observation,e)).sort((a,b)=>Number(b.id===targetId)-Number(a.id===targetId)||hexDistance(root,a)-hexDistance(root,b)||a.id.localeCompare(b.id)).slice(0,AI_TACTICS.maxTargets).map(e=>projectedEnemy(e,map)).filter(Boolean);
 const primary=targets.find(e=>e.id===targetId)??null;
 const profiles=weaponProfiles(observation,root,preferred);
 const allies=(observation.friendlyPositions??[]).filter(x=>x.id!==root.id&&!x.destroyed&&!x.withdrawn);
 // Other visible large vessels are LOS blockers even if not firing candidates.
 const blockers=observation.enemies.filter(e=>eligible(observation,e)).map(e=>targets.find(t=>t.id===e.id)??e).concat(allies);
 return {observation,root,map,preferred,targets,primary,profiles,allies,blockers,totalWeight:profiles.reduce((n,p)=>n+p.weight,0)};
}
function aspects(shooter,target){
 const a=facingDirections(shooter,target);
 return a.requiresChoice?a.choices??[]:[a.direction];
}
function weaponPositionValue(context,ship,condition){
 const {observation:o,targets,primary,profiles,blockers,totalWeight}=context;
 const trial=tr(ship),h=hullProfile(trial.libraryId),shooter={...ship,libraryId:h.id,hullClass:h.class};
 // A projected position must not reuse an old same-hex approach record.
 if(ship.q!==context.root.q||ship.r!==context.root.r)shooter.sameHexPrevious={};
 let damage=0,arc=0;
 const viable=targets.filter(t=>lineOfSight({shooter,target:t,units:blockers}).clear);
 for(const p of profiles){
  let bestDamage=0,bestArc=0;
  for(const target of viable){
   if(!guardianAllowsRole({weapon:p.weapon,trial,mountId:p.mount.id,role:'offensive',target}))continue;
   if(!checkMountArc({shooter,target,arc:p.mount.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null}).allowed)continue;
   const distance=hexDistance(ship,target),preference=target.id===primary?.id?1:0.85;
   if(Number.isFinite(p.weapon.maximumRange)&&distance>p.weapon.maximumRange)continue;
   bestArc=Math.max(bestArc,p.weight*preference);
   const targetHull=hullProfile(target.libraryId);
   const chance=hitEstimate({shooter,target,targetHull,weapon:p.weapon,trial,condition,mount:p.mount,terrain:o.terrainType,turn:o.turn});
   const d=meanDamage(p.option,distance);
   if(Number.isFinite(chance)&&Number.isFinite(d))bestDamage=Math.max(bestDamage,chance/20*d*preference);
  }
  damage+=bestDamage;arc+=bestArc;
 }
 return {expectedDamage:damage,arcFraction:totalWeight?arc/totalWeight:0,damageFraction:totalWeight?clamp(damage/totalWeight,0,1.5):0};
}
function straightPath(map,ship,steps){
 let p={q:ship.q,r:ship.r};const heading=movementHeading(mstate(ship));
 for(let i=0;i<steps;i++){p=advanceHex(p,heading);if(!boardContains(map,p))return false;}
 return true;
}
function validPreview(context,preview){
 const {map}=context;
 return boardContains(map,preview.nextShip)&&(preview.movement.history.at(-1)?.path??[]).every(p=>boardContains(map,p));
}
function previewShip(ship,result){
 return {...ship,...result.nextShip,private_state:result.nextPrivateState};
}
function finishStraight(context,ship){
 const state=mstate(ship);
 if(!boardContains(context.map,ship))return null;
 if(!state.remaining)return ship;
 if(!straightPath(context.map,ship,state.remaining))return null;
 try{
  const r=applyVorchanStage({ship,privateState:ship.private_state,action:{type:'advance',hexes:state.remaining},turn:context.observation.turn,mapBounds:context.map,allowExit:false});
  return validPreview(context,r)?previewShip(ship,r):null;
 }catch(e){if(e instanceof RangeError)return null;throw e;}
}
// 35 damage, 20 range, 20 future handling, 10 defensive posture,
// 10 thrust economy, 5 cohesion. These are scoring weights, not rules.
export function scoreTacticalPosition(context,ship){
 const {observation:o,primary,preferred,allies,profiles,map}=context;
 if(!primary)return null;
 const t=tr(ship),state=mstate(ship),h=movementHull(t),condition=effectiveCondition(t,o.turn);
 const distance=hexDistance(ship,primary),error=headingError(ship,primary);
 const {expectedDamage,arcFraction,damageFraction}=weaponPositionValue(context,ship,condition);
 const available=Math.max(0,condition.freeThrust+(t.powerAllocation?.purchasedThrust??0));
 const spent=t.movement.engineThrustSpent??0,reserve=turnReserve(h,state.speed,error);
 const brake=futureBrakeCapacity(ship,o.turn,state.speed,error),stop=stoppingDistance(state.speed,brake);
 const futureExit=Number.isFinite(stop)?!straightPath(map,ship,stop):Math.abs(state.speed)>0;
 const offAxis=state.pivotActive?1:0,ongoing=state.pivotInProgress||state.rollInProgress?1:0;
 const ownHull=hullProfile(t.libraryId);
 const defence=aspects(primary,ship).map(d=>ownHull.defence?.[d]).filter(Number.isFinite);
 const defenceValue=defence.length?1-clamp((Math.max(...defence)-8)/16,0,1):0.5;
 const nearest=allies.length?Math.min(...allies.map(x=>hexDistance(ship,x))):0;
 const rangeValue=1/(1+Math.abs(distance-preferred)/Math.max(2,preferred));
 const facingValue=profiles.length?arcFraction:1-error/180;
 const handling=clamp(1-(Math.abs(state.speed)/24+Math.min(6,state.turnDelayRemaining??0)/18+offAxis*0.15+ongoing*0.25+(futureExit?0.65:0)),0,1);
 const economy=available?clamp((available-spent)/available,0,1):1;
 const cohesion=1-clamp((nearest-12)/12,0,1);
 const role=aiRolePreferences(ship,o.turn);
 let score=35*role.damage*(0.8*damageFraction+0.2*facingValue)+20*rangeValue+20*role.handling*handling+10*defenceValue+10*economy+5*cohesion;
 // Keep the approach useful even before weapons enter range or recharge.
 // Guidance is measured from the projected launcher; travel range remains
 // measured from the immutable launch hex. Never reward chasing a spent salvo.
 let guidanceValue=0;
 for(const a of o.ownBallistics??[]){
  const target=context.targets.find(t=>t.id===a.targetId);
  if(!target||!a.origin||Number.isFinite(a.maximumTravelRange)&&hexDistance(a.origin,target)>a.maximumTravelRange)continue;
  if(!condition.powerOff&&!condition.commandDisabled&&!condition.shipDestroyed&&lineOfSight({shooter:ship,target,units:context.blockers}).clear)guidanceValue+=Math.min(4,a.count??1);
 }
 score+=Math.min(8,guidanceValue*2);
 score-=Math.max(0,distance-preferred)*0.65;
 score-=error/180*(profiles.length?1:3);
 score-=Math.max(0,reserve-(available-spent))*0.15;
 if(distance===0)score-=12;
 if(futureExit)score-=12;
 // An extended turn only improves next turn, never the current firing arc.
 if(state.extendedTurn){
  const nextFacing=(ship.facing+state.extendedTurn.direction+6)%6;
  const improvement=error-headingError({...ship,facing:nextFacing},primary);
  score+=Math.max(-2,Math.min(2,improvement/60))-1;
 }
 if(role.role==='civilian'){const next=advanceHex(ship,movementHeading(state));score=3*distance+12*(hexDistance(next,primary)>distance?1:0)+20*handling+10*economy-(futureExit?40:0);}
 return {score,expectedDamage,arcFraction,distance,spent,futureExit,remaining:state.remaining};
}
function key(ship){
 const t=tr(ship),s=mstate(ship);
 return JSON.stringify([s.q,s.r,s.facing,s.motionFacing,s.speed,s.remaining,s.turnDelayRemaining,s.normalSinceSlide,s.slideDirection,s.pivotActive,s.pivotInProgress,s.pivotStartPair,s.pivotTurn,s.agilePivotSteps,s.rolled,s.rollInProgress,s.extendedTurn,t.movement.engineThrustSpent,t.movement.thrusterLedger]);
}
export function searchTacticalMovement(observation,targetId,{voluntaryRemaining=8}={}){
 const context=tacticalContext(observation,targetId);
 if(!context.primary)return null;
 const root=context.root,baseline=finishStraight(context,root);
 const initial=baseline?scoreTacticalPosition(context,baseline):null;
 let best=initial?{...initial,actions:[],finalShip:baseline}:null;
 let frontier=[{ship:root,actions:[],voluntary:0}],evaluated=0;
 const seen=new Set([key(root)]);
 for(let depth=0;depth<AI_TACTICS.depth&&frontier.length&&evaluated<AI_TACTICS.candidates;depth++){
  const next=[];
  for(const node of frontier){
   const templates=movementOptions(node.ship,observation.turn,observation.mapPreset,null,{tacticalSearch:true,allocationLimit:AI_TACTICS.allocationLimit,previewBudget:AI_TACTICS.previewBudget,speedChangeLimit:0});
   // At each node, evaluate at most the best non-overthrust allocation per
   // manoeuvre template. Every legal preview retains its real movement ledger.
   for(const template of templates){
    if(evaluated>=AI_TACTICS.candidates)break;
    const c=template.choices.find(x=>x.action.type==='advance'||x.overthrust.length===0);
    if(!c||!c.preview||!validPreview(context,c.preview))continue;
    const voluntary=node.voluntary+Number(c.action.type!=='advance');
    if(voluntary>voluntaryRemaining)continue;
    const ship=previewShip(node.ship,c.preview),id=key(ship);
    if(seen.has(id))continue;seen.add(id);
    evaluated++;
    const actions=[...node.actions,c.action],terminal=finishStraight(context,ship);
    const value=terminal?scoreTacticalPosition(context,terminal):null;
    if(value){
     const entry={...value,actions,finalShip:terminal};
     // Strict improvement and stable ties prevent idle oscillations.
     if(!best||entry.score>best.score+AI_TACTICS.minimumGain)best=entry;
    }
    // Unsafe straight paths can be corrected by later turns or slides.
    const interim=value??scoreTacticalPosition(context,ship);
    next.push({ship,actions,voluntary,rank:interim.score-(value?0:40)});
   }
   if(evaluated>=AI_TACTICS.candidates)break;
  }
  frontier=next.sort((a,b)=>b.rank-a.rank||a.actions.length-b.actions.length||JSON.stringify(a.actions).localeCompare(JSON.stringify(b.actions))).slice(0,AI_TACTICS.beamWidth);
 }
 return {baseline:initial,best,evaluated};
}
// Satellite pivots are handled in their real combat-pivot phase. Fighters and
// combat flyers retain their passive completion until the specialised stage.
export function chooseSatelliteCombatPivot(observation,facings,targetId){
 const context=tacticalContext(observation,targetId);if(!context.primary)return null;
 // Satellite orientation is evaluated without the mobile movement/stop score.
 const root=context.root;
 const value=ship=>{
  const c=effectiveCondition(tr(ship),observation.turn),v=weaponPositionValue(context,ship,c);
  return v.damageFraction*35+v.arcFraction*7-headingError(ship,context.primary)/180;
 };
 const initial=value(root);
 const ranked=facings.map(facing=>{
  const ship={...root,facing,private_state:{trial:{...tr(root),osatPivotTurn:observation.turn}}};
  return {facing,score:value(ship)};
 }).sort((a,b)=>b.score-a.score||a.facing-b.facing);
 return ranked[0]?.score>initial+AI_TACTICS.minimumGain?ranked[0].facing:null;
}
