import {isBlastWeapon,blastProfile} from './freedom-refit-weapon-rules.mjs';
import {compulsoryEWForHull,allocateCompulsoryEW} from './compulsory-defensive-ew.mjs';
import {saturationInterceptionValue} from './ai-ballistic-value.mjs';
import {shipBallisticProfile} from './ballistic-profiles.mjs';
import {slicerCharge} from './shadow-slicer.mjs';
import {isSlicer,isHeavyStandardPiercing,slicerProfile} from './shadow-stage6-weapons.mjs';
import {fighterOperationalStats,survivingFighter} from './fighter-support.mjs';
import {individualFighterEW} from './elint.mjs';
import {aiRolePreferences} from './battle-ai-roles.mjs';
import {aiVorlonFire} from './battle-ai-vorlon.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {chooseCommandSystem} from './command-systems.mjs';
import {purchasedUsableEW} from './sensor-arrays.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {variableRate,rateReadiness} from './weapon-rate-of-fire.mjs';
import {defensiveInterceptRating} from './defensive-targeting-rules.mjs';
import {conventionalInterception,defensiveOnly,nonStackingInterceptionGroup} from './interception-policy.mjs';
import {checkMountArc,lineOfSight,targetFireControlIndex,weaponRangePenalty,facingDirections} from './weapon-targeting.mjs';
import {guardianAllowsRole} from './guardian-array.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
import {advanceHex} from './movement-rules.mjs';
import {hexDistance} from './phases.mjs';

// Heuristics only. The real command handler validates and resolves every order.
// No private opponent orders or pending attack declarations are inputs here.
export const AI_FIRE_CHECK_LIMIT=512;
export const supportedMode=m=>['Standard','Pulse','Flash','Raking'].includes(m)||/^Raking \([1-9][0-9]*\)$/.test(m);
const targetEligible=(o,e)=>e&&!e.contactOnly&&!e.destroyed&&!e.withdrawn&&e.ownerId&&e.ownerId!==o.actorId;
// Allocate a lock to useful batteries before adding more points to one lock.
// Use a conservative opening estimate independent of enemy launch orders. Estimate only
// from visible hull types and printed launcher capacity, not enemy inventories.
export function stationaryOpeningBallisticPressure(o){
 if(o.turn!==1)return 0;
 return (o.enemies??[]).filter(e=>targetEligible(o,e)).reduce((sum,e)=>{
  const h=hullProfile(e.libraryId),distance=hexDistance(o.ownShip,e);
  return sum+(h?.weaponMounts??[]).reduce((n,m)=>{
   const p=shipBallisticProfile(m.weaponId);
   if(!p||p.proximity||!Number.isFinite(p.maximumLaunchRange)||distance>p.maximumLaunchRange)return n;
   return n+(p.magazine||p.generated||p.confederationGenerated?1:Math.max(1,p.capacity??1));
  },0);
 },0);
}
export function stationaryEWAllocation(available,cap,candidates,threat,openingPressure=0){
 const offensive={};
 const normalFraction=threat>=3?.35:threat>=1?.5:.7;
 const fraction=Math.min(normalFraction,openingPressure>=8?.25:openingPressure>=4?.35:openingPressure>0?.5:1);
 let remaining=Math.min(cap,Math.ceil(available*fraction));
 const ranked=candidates.filter(x=>x.weight>0).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const piercing=ranked.find(x=>x.piercing);
 if(piercing&&remaining>=4){offensive[piercing.id]=4;remaining-=4;}
 while(remaining>0&&ranked.length){
  const best=[...ranked].sort((a,b)=>b.weight/(1+(offensive[b.id]??0)*.65)-a.weight/(1+(offensive[a.id]??0)*.65)||a.id.localeCompare(b.id))[0];
  offensive[best.id]=(offensive[best.id]??0)+1;remaining--;
 }
 return {offensive,defensive:available-Object.values(offensive).reduce((a,b)=>a+b,0)};
}
// Public hull data only: no enemy EW commitments, readiness or ammunition.
export function stationaryDefensiveEWThreats(o,hull){
 const threats=[];
 for(const enemy of (o.enemies??[]).filter(x=>targetEligible(o,x))){
  const h=hullProfile(enemy.libraryId),distance=hexDistance(enemy,o.ownShip);
  const index=targetFireControlIndex(hull.class);
  const defence=Math.max(0,...Object.values(hull.defence??{}).filter(Number.isFinite));
  for(const mount of h?.weaponMounts??[]){
   const card=h.weapons.find(w=>w.id===mount.weaponId);
   if(!card)continue;
   const ballistic=shipBallisticProfile(mount.weaponId);
   if(ballistic&&!ballistic.proximity&&Number.isFinite(ballistic.maximumLaunchRange)&&distance<=ballistic.maximumLaunchRange){
    const dice=ballistic.damageDice,damage=ballistic.fixedDamage??(dice?dice.count*(dice.sides+1)/2+(dice.bonus??0):0);
    if(damage>0)threats.push({damage:damage*(ballistic.magazine||ballistic.generated||ballistic.confederationGenerated?1:Math.max(1,ballistic.capacity??1)),targetNumber:Math.max(0,defence+4),uncertain:true});
    continue;
   }
   if(defensiveOnly(card)||!Number.isFinite(card.fireControl?.[index])||Number.isFinite(card.maximumRange)&&distance>card.maximumRange)continue;
   const penalty=weaponRangePenalty({range:distance,penaltyPerStep:Math.min(0,card.rangePenaltyPerHex??0),hexesPerStep:card.rangeHexesPerStep??1});
   const damage=Math.max(0,...(card.firingOptions??[]).map(option=>meanDamage(option,distance)));
   if(damage>0)threats.push({damage:damage*independentGunCount(card),targetNumber:defence+card.fireControl[index]+penalty,uncertain:true});
  }
 }
 return threats;
}
// Average over a public, explicit 0..6 hostile OEW prior. Clipping the D20
// probability means extra DEW has no benefit once an attack is suppressed.
export function stationaryDefensiveEWMarginal(threats,defensive){
 const chance=n=>Math.max(0,Math.min(20,n))/20;
 return threats.reduce((sum,t)=>sum+Array.from({length:7},(_,i)=>Math.max(0,chance(t.targetNumber+i-defensive)-chance(t.targetNumber+i-defensive-1))*t.damage).reduce((a,b)=>a+b,0)/7,0);
}
// Allocate each point against the same expected-damage planning scale.
// Preserve the existing four-point piercing lock preference when affordable.
export function stationaryJointEWAllocation(available,cap,candidates,threats,minimumDefensive=0){
 const offensive={};
 const floor=Math.max(0,Math.min(available,Math.floor(minimumDefensive)));
 let defensive=floor,spent=floor,offensiveSpent=0;
 const ranked=candidates.filter(c=>c.weight>0).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const piercing=ranked.find(c=>c.piercing);
 if(piercing&&available-floor>=4&&cap>=4){offensive[piercing.id]=4;spent+=4;offensiveSpent=4;}
 while(spent<available){
  const value=c=>c.weight/(20*(1+(offensive[c.id]??0)*.65));
  const best=offensiveSpent<cap?[...ranked].sort((a,b)=>value(b)-value(a)||a.id.localeCompare(b.id))[0]:null;
  const protection=stationaryDefensiveEWMarginal(threats,defensive);
  if(best&&value(best)>protection){offensive[best.id]=(offensive[best.id]??0)+1;offensiveSpent++;}
  else defensive++;
  spent++;
 }
 return {offensive,defensive};
}
function stationaryEWPlan(o,hull,t,e,available,cap){
 const trial=projectTrial(t,o.turn),shooter={...o.ownShip,libraryId:hull.id,hullClass:hull.class,private_state:{trial}};
 const targets=[...o.enemies.filter(x=>targetEligible(o,x)).map(x=>({...x,hullClass:hullProfile(x.libraryId)?.class})),...stationaryFighterTargets(o)];
 const candidates=targets.flatMap(target=>{
  if(!target.hullClass)return [];
  const distance=hexDistance(shooter,target),index=targetFireControlIndex(target.hullClass);
  let weight=0;
  for(const mount of hull.weaponMounts??[]){
   const card=hull.weapons.find(w=>w.id===mount.weaponId);
   if(!card||defensiveOnly(card)||!Number.isFinite(card.fireControl?.[index])||e.destroyedSystems.includes(mount.id)||trial.powerAllocation?.deactivated?.includes(mount.id))continue;
   if(Number.isFinite(card.maximumRange)&&distance>card.maximumRange)continue;
   // EW precedes movement and base rotation: favour current arcs, but retain
   // some value for batteries that may bear after the movement phase.
   const arc=checkMountArc({shooter,target,arc:mount.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null}).allowed;
   const penalty=Math.abs(weaponRangePenalty({range:distance,penaltyPerStep:Math.min(0,card.rangePenaltyPerHex??0),hexesPerStep:card.rangeHexesPerStep??1}));
   if(penalty>20)continue;
   // Value usable batteries by expected damage per firing cycle, not mount count.
   // EW precedes movement, so retain a discounted contribution outside current arcs.
   let battery=0;
   for(let gun=1;gun<=independentGunCount(card);gun++){
    if(e.weapons?.[mount.id]?.destroyedGuns?.includes(gun))continue;
    let best=0;
    for(const mode of card.modes??[]){
     if(!supportedMode(mode))continue;
     const weapon=weaponForMode(card,mode);
     if(!weapon||!Number.isFinite(weapon.fireControl?.[index]))continue;
     if(!weaponReadiness({trial,mountId:mount.id,gun,turn:o.turn,mode}).ready)continue;
     const option=weapon.firingOptions?.find(x=>x.mode===mode)??weapon.firingOptions?.[0]??weapon;
     const damage=meanDamage(option,distance);
     best=Math.max(best,damage);
    }
    battery+=best;
   }
   weight+=(arc?1:.25)*battery*(1+Math.min(12,penalty)/6)/(1+distance/12);
  }
  const piercing=(o.ownBallistics??[]).some(a=>a.targetId===target.id&&a.missileType==='P'&&(!Number.isFinite(a.maximumTravelRange)||hexDistance(a.origin,target)<=a.maximumTravelRange));
  return [{id:target.id,weight:weight+(piercing?4:0),piercing}];
 });
 // Multi-vector crossfire has a demonstrated blind spot in the public
 // hostile-fire estimate. Retain the pre-optimisation defensive minimum
 // while letting marginal valuation distribute the remaining EW points.
 const visible=o.enemies.filter(x=>targetEligible(o,x)&&hexDistance(shooter,x)<=15);
 const threat=visible.reduce((n,x)=>n+(x.kind==='fighter-flight'?.5:1),0);
 const floor=threat>=2?stationaryEWAllocation(available,cap,candidates,threat,stationaryOpeningBallisticPressure(o)).defensive:0;
 return stationaryJointEWAllocation(available,cap,candidates,stationaryDefensiveEWThreats(o,hull),floor);
}
export function aiEWCommand(o,baseline,targetId){
 const t=o.ownShip?.private_state?.trial,hull=hullProfile(t?.libraryId);
 if(!t||!hull)return baseline;
 const e=effectiveCondition(chooseCommandSystem(hull,t,baseline.commandSystemId),o.turn);
 // Preserve the authoritative previous-allocation lock and specialist baseline.
 if(e.ewLock)return baseline;
 const available=Math.max(0,e.sensorStrength+purchasedUsableEW(e,t.powerAllocation));
 if(o.terrainType==='nebula')return {...baseline,defensive:0,offensive:{}};
 const eligible=o.enemies.filter(x=>targetEligible(o,x));
 const piercingTarget=eligible.filter(x=>(o.ownBallistics??[]).some(a=>a.targetId===x.id&&a.missileType==='P')).sort((a,b)=>Number(b.id===targetId)-Number(a.id===targetId)||a.id.localeCompare(b.id))[0];
 const target=piercingTarget??eligible.find(x=>x.id===targetId);
 const cap=e.offensiveLimited?Math.floor(available/2):available;
 if(hull.compulsoryDefensiveEW){
  const minimum=compulsoryEWForHull(hull,t,{available,terrainType:o.terrainType,ewLock:e.ewLock});
  const role=aiRolePreferences(o.ownShip,o.turn);
  return {...baseline,...allocateCompulsoryEW({available,minimum,offensiveCap:cap,targetId:target?.id,preferredOffensive:Math.ceil(available*role.offensiveFraction)}),elint:{defensive:{},disruption:{},blanket:0},closeCombatReserve:0,pingEW:0,mineDetection:0,mineLocks:{},mineCraftDetection:{}};
 }
 if(isLightCombatVessel(hull)){
  // Compulsory LCV allocation; do not invent a new rule when no lock is possible.
  if(!target)return baseline;
  const offensive=Math.min(cap,Math.max(0,available-2));
  return {...baseline,offensive:offensive?{[target.id]:offensive}:{},defensive:Math.min(2,available-offensive)};
 }
 const role=aiRolePreferences(o.ownShip,o.turn);
 if(role.role==='stationary-combat'&&!hull.elint&&!isCapacitorHull(hull)&&o.terrainType!=='dark-matter')return {...baseline,...stationaryEWPlan(o,hull,t,e,available,cap)};
 if(hull.elint&&hull.faction==='Vorlon Empire'&&target&&available>=5&&cap>=3){
  const linked=(o.friendlyFighters??[]).filter(f=>individualFighterEW(f)&&hexDistance(o.ownShip,f)<=30&&hexDistance(o.ownShip,target)<=30).sort((a,b)=>hexDistance(a,target)-hexDistance(b,target)||a.id.localeCompare(b.id))[0];
  if(linked){const attack=Math.min(cap-1,Math.max(2,Math.floor(available/2)));return {...baseline,offensive:{[linked.id]:1,[target.id]:attack},defensive:available-attack-1,elint:{defensive:{},disruption:{},blanket:0}};}
 }
 if(role.role==='scout'&&available>=4&&!piercingTarget){const blanket= Math.max(4,Math.floor(available*.6));return {...baseline,offensive:{},defensive:available-blanket,elint:{blanket,defensive:{},disruption:{}}};}
 const piercing=target&&(o.ownBallistics??[]).some(a=>a.targetId===target.id&&a.missileType==='P');
 const offensive=target?Math.min(cap,Math.max(piercing?4:0,Math.ceil(available*role.offensiveFraction))):0;
 return {...baseline,offensive:offensive?{[target.id]:offensive}:{},defensive:available-offensive};
}
export function meanDamage(option,distance){
 if(!option)return 0;
 if(Number.isFinite(option.fixedDamage))return Math.max(0,option.fixedDamage);
 const d=option.damageDice;
 if(d)return Math.max(0,d.count*(d.sides+1)/2+(d.bonus??0)+(d.perHex??0)*Math.ceil(distance/(d.rangeHexesPerStep??1)));
 const p=option.pulse;
 if(p)return Math.max(1,Math.min(p.maximumPulses??Infinity,(p.baseDice?.count??1)*((p.baseDice?.sides??6)+1)/2+(p.baseDice?.bonus??0))*(p.damagePerPulse??1));
 // Flash and other implemented non-dice damage still require a valid mode.
 return 1;
}
export function hitEstimate({shooter,target,targetHull,weapon,trial,condition,mount,terrain,turn}){
 const index=targetFireControlIndex(targetHull.class),printed=weapon.fireControl?.[index];
 if(!Number.isFinite(printed))return 0;
 const distance=hexDistance(shooter,target);
 if(Number.isFinite(weapon.maximumRange)&&distance>weapon.maximumRange)return 0;
 const aspect=facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null});
 const directions=aspect.requiresChoice?aspect.choices??[]:[aspect.direction];
 const defence=Math.min(...directions.map(d=>targetHull.defence?.[d]).filter(Number.isFinite));
 if(!Number.isFinite(defence))return 0;
 const offensive=trial.ewAllocation?.turn===turn?trial.ewAllocation.offensive?.[target.id]??0:0;
 const rangeExtra=weapon.class==='Antimatter'&&trial.condition?.effects?.weapons?.[mount.id]?.antimatterRangeReduced?3:0;
 const penalty=weaponRangePenalty({range:distance+rangeExtra,penaltyPerStep:Math.min(0,weapon.rangePenaltyPerHex-(condition.weapons?.[mount.id]?.rangeLoss??0)),hexesPerStep:weapon.rangeHexesPerStep??1});
 const fireControl=terrain==='nebula'?(printed>=0?Math.trunc(printed/2):printed*2):printed;
 // A conservative estimate from observable defence, not a substitute for the
 // engine's full EW, shields, jamming, terrain and guided hit resolution.
 return Math.max(0,Math.min(20,defence+fireControl+offensive-(target.defensiveEW??0)+penalty*(offensive?1:2)+(condition.fireModifier??0)-(target.kind==='fighter-flight'?(target.jinking??0):0)+(target.kind==='fighter-flight'?(weapon.fighterHitBonus??0):0)));
}
// Prefer productive batteries over concentrating every gun on one target.
// Expected damage is a planning estimate, not actual damage or hidden condition.
export function stationaryBlastAmmo(history,{chance=20,defensive=false}={}){
 const ammo=history?.ammo??{};
 if(defensive)return ammo.basic>0?'basic':null;
 if(chance<(ammo.basic<=5?12:8))return null;
 if(ammo.basic>0)return 'basic';
 if(chance>=14&&ammo.penetrating>0)return 'penetrating';
 if(chance>=14&&ammo.cluster>0)return 'cluster';
 return null;
}
// Compare damage per cycle. Waiting adds a turn to the printed interval.
// Keep current EW and facing fixed, projecting only visible motion.
export function stationaryHoldValue(turns,nextDamage){
 return turns>1?nextDamage*turns/(turns+1):0;
}
export function projectedStationTarget(shooter,target,mount,units){
 if(!Number.isInteger(target.travelFacing)||target.travelFacing<0||target.travelFacing>5||!target.speed)return null;
 let position={q:target.q,r:target.r};
 for(let i=0;i<Math.min(3,Math.abs(target.speed));i++)position=advanceHex(position,target.travelFacing);
 const next={...target,...position};
 if(!hexDistance(shooter,next)||hexDistance(shooter,next)>=hexDistance(shooter,target))return null;
 if(!checkMountArc({shooter,target:next,arc:mount.arc}).allowed)return null;
 return lineOfSight({shooter,target:next,units}).clear?next:null;
}
export function stationaryFireScore(chance,damage,target,committed=0){
 const expected=chance*damage/20;
 const saturation=40*(1-.5*Math.max(0,Math.min(1,target.damageFraction??0)));
 return expected/(1+committed/saturation);
}
// Power-phase estimate: use visible targets and printed damage per firing cycle.
 // A small reserve value preserves batteries that may bear after rotation or rearm.
export function reactorBatteryValue(o,hull,trial,condition,mount){
 const card=hull.weapons.find(w=>w.id===mount.weaponId);
 if(!card)return 0;
 const shooter={...o.ownShip,libraryId:hull.id,hullClass:hull.class};
 const targets=o.enemies.filter(e=>targetEligible(o,e));
 let total=0;
 for(let gun=1;gun<=independentGunCount(card);gun++){
  if(trial.condition?.effects?.weapons?.[mount.id]?.destroyedGuns?.includes(gun))continue;
  let best=0;
  for(const mode of (card.modes??[]).filter(supportedMode)){
   const weapon=weaponForMode(card,mode);
   if(defensiveOnly(weapon))continue;
   for(const target of targets){
    const targetHull=hullProfile(target.libraryId);if(!targetHull)continue;
    const distance=hexDistance(shooter,target);
    const arc=checkMountArc({shooter,target,arc:mount.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null}).allowed;
    const chance=hitEstimate({shooter,target,targetHull,weapon,trial,condition,mount,terrain:o.terrainType,turn:o.turn});
    for(const option of weapon.firingOptions??[]){
     const history=trial.weaponReadiness?.[mount.id]?.[gun];
     const ready=history&&o.turn-history.lastFiredTurn>=option.turns&&o.turn-history.lastActivatedTurn+1>=option.turns;
     best=Math.max(best,stationaryFireScore(chance,meanDamage(option,distance),target)/Math.max(1,option.turns)*(arc?1:.25)*(ready?1:.5));
    }
   }
  }
  // Defensive potential is an estimate, not a declaration or hidden salvo lookup.
  const defence=targets.length?Math.max(0,-(card.intercept??0)):0;
  total+=Math.max(.5,best,defence);
 }
 return total;
}

export function stationaryFighterTargets(o){
 return (o.enemyFighters??[]).filter(f=>f.kind==='fighter-flight'&&f.status==='deployed'&&f.owner_id&&f.owner_id!==o.actorId&&!f.contactOnly&&f.fighters?.some(x=>survivingFighter(x,fighterOperationalStats(f)))).map(f=>({...f,hullClass:'fighter'})).sort((a,b)=>hexDistance(o.ownShip,a)-hexDistance(o.ownShip,b)||a.id.localeCompare(b.id)).slice(0,64);
}
export function aiFireCommand(o,baseline,ranked,primaryTargetId,{validateShot=()=>true,validateOrders=()=>true,trace=null,heldValues=null}={}){
 const original=o.ownShip?.private_state?.trial,hull=hullProfile(original?.libraryId);
 if(!original||!hull)return baseline;
 if(isCapacitorHull(hull))return aiVorlonFire(o,baseline,primaryTargetId,{validateOrders});
 const trial=projectTrial(original,o.turn),condition=effectiveCondition(trial,o.turn);
 if(condition.shipDestroyed||condition.commandDisabled||condition.powerOff)return baseline;
 const shooter={...o.ownShip,libraryId:hull.id,hullClass:hull.class,private_state:{trial}};
 const ordered=[...ranked].sort((a,b)=>Number(b.targetId===primaryTargetId)-Number(a.targetId===primaryTargetId)||b.score-a.score||a.targetId.localeCompare(b.targetId));
 const enemies=ordered.flatMap(r=>{
  const e=o.enemies.find(x=>x.id===r.targetId&&targetEligible(o,x)),h=hullProfile(e?.libraryId);
  return e&&h?[{...e,owner_id:e.ownerId,hullClass:h.class,public_state:{libraryId:h.id,rolled:!!e.rolled}}]:[];
 });
 const stationary=aiRolePreferences(o.ownShip,o.turn).role==='stationary-combat';
 const fighters=stationary?stationaryFighterTargets(o):[];
 const shots=[],orders=new Map(),committed=new Map();let checks=0;
 // Station batteries each get a bounded target search; a busy first arc must
 // not consume the entire installation's declaration budget.
 const activeMounts=(hull.weaponMounts??[]).filter(m=>!condition.destroyedSystems.includes(m.id)&&!trial.powerAllocation?.deactivated?.includes(m.id));
 const perGunLimit=stationary?Math.max(1,Math.floor(AI_FIRE_CHECK_LIMIT/Math.max(1,activeMounts.reduce((n,m)=>n+independentGunCount(hull.weapons.find(w=>w.id===m.weaponId)??{}),0)))):AI_FIRE_CHECK_LIMIT;
 for(const mount of stationary?[...activeMounts].sort((a,b)=>Number(isBlastWeapon(a.weaponId))-Number(isBlastWeapon(b.weaponId))):hull.weaponMounts??[]){
  const card=hull.weapons.find(w=>w.id===mount.weaponId);
  if(!card||card.vorlonDynamicOnly||card.weaponMovement||card.specialRules?.jumpPointTargetOnly||condition.destroyedSystems.includes(mount.id))continue;
  // Use only conventional, engine-supported damage modes at this stage.
  const heavy=card.id==='heavy-molecular-slicer-beam';
  const modes=(card.modes??[]).filter(m=>supportedMode(m)||heavy&&m==='Piercing');
  for(let gun=1;gun<=independentGunCount(card);gun++){
   if(stationary)checks=0;
   if(checks>=AI_FIRE_CHECK_LIMIT)return {...baseline,fire:{shots}};
   let best=null,hold=0;
   for(const mode of modes){
    const weapon=weaponForMode(card,mode);
    if(defensiveOnly(weapon)||o.terrainType==='nebula'&&weapon.class==='Electromagnetic'&&!isFirstOneTechnology(hull))continue;
    const charge=isSlicer(weapon)?slicerCharge(trial.weaponReadiness[mount.id][gun],o.turn):0;
    const rates=isSlicer(weapon)?(heavy?Array.from({length:charge},(_,i)=>charge-i):[charge]).filter(r=>r&&slicerProfile(weapon,r).modes.includes(mode)):variableRate(weapon)?[...new Set(weapon.firingOptions.map(x=>x.turns))].sort((a,b)=>b-a):[null];
    for(const rate of rates){
     const readiness=weaponReadiness({trial,mountId:mount.id,gun,turn:o.turn,mode,rateOfFireTurns:rate});
     if(trace)trace.push({mountId:mount.id,gun,mode,rate,ready:readiness.ready,reason:readiness.reason??null});
     if(!readiness.ready)continue;
     const option=rateReadiness({weapon,history:trial.weaponReadiness[mount.id][gun],turn:o.turn,order:rate===null?{}:{rateOfFireTurns:rate}}).option;
     const targets=stationary&&Number.isFinite(weapon.fireControl?.[2])?(card.id==='flak-cannon'?[...fighters,...enemies]:[...enemies,...fighters]):enemies;
     for(const target of targets){
      if(stationary&&!Number.isFinite(weapon.fireControl?.[targetFireControlIndex(target.hullClass)]))continue;
      if(!stationary&&++checks>perGunLimit)break;
      if(!guardianAllowsRole({weapon,trial,mountId:mount.id,role:'offensive',target}))continue;
      const arcAllowed=checkMountArc({shooter,target,arc:mount.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null}).allowed,losClear=lineOfSight({shooter,target,units:[...enemies,...(o.friendlyPositions??[])]}).clear;
      if(trace)trace.push({mountId:mount.id,gun,mode,targetId:target.id,arcAllowed,losClear});
      if(!arcAllowed||!losClear)continue;
      if(stationary&&++checks>perGunLimit)break;
      const targetHull=target.kind==='fighter-flight'?{...fighterOperationalStats(target),class:'fighter'}:hullProfile(target.libraryId);
      const estimatedWeapon=isHeavyStandardPiercing(weapon,mode,rate)?{...weapon,fireControl:[4,2,0]}:weapon;
      const chance=Math.max(0,hitEstimate({shooter,target,targetHull,weapon:estimatedWeapon,trial,condition,mount,terrain:o.terrainType,turn:o.turn})-(heavy&&mode==='Piercing'&&rate!==3?4:0));
      if(trace)trace.push({mountId:mount.id,gun,mode,targetId:target.id,chance});
      const ammo=trial.weaponReadiness[mount.id][gun]?.ammo;
      const ammoType=isBlastWeapon(card.id)?(stationary?stationaryBlastAmmo(trial.weaponReadiness[mount.id][gun],{chance}):['basic','penetrating','cluster'].find(t=>ammo?.[t]>0)):null;
      if(isBlastWeapon(card.id)&&!ammoType)continue;
      const damage=meanDamage(option,hexDistance(shooter,target))+(ammoType==='penetrating'?blastProfile(card.id).penetratingBonus:0);
      if(chance<=0||damage<=0)continue;
      const score=stationary?stationaryFireScore(chance,damage,target,committed.get(target.id)??0)*(target.kind==='fighter-flight'&&card.id==='flak-cannon'?2:1):chance*damage*(target.id===primaryTargetId?1.2:1);
      if(best&&score<=best.score)continue;
      const order=(orders.get(target.id)??0)+1;
      if(order>100)continue;
      const shot={shipId:shooter.id,mountId:mount.id,gun,role:'offensive',targetId:target.id,mode,order,...(ammoType?{ammoType}:{}),...(rate===null?{}:{rateOfFireTurns:readiness.rateOfFireTurns??rate})};
      const valid=validateShot(shot);if(trace)trace.push({mountId:mount.id,gun,mode,targetId:target.id,valid,chance,damage});
      if(valid){
       best={shot,score,expected:chance*damage/20};
       hold=0;
       if(stationary&&rate===null&&option.turns>1&&!ammoType){
        const next=projectedStationTarget(shooter,target,mount,[...enemies,...(o.friendlyPositions??[])]);
        if(next){
         const futureChance=hitEstimate({shooter,target:next,targetHull,weapon:estimatedWeapon,trial,condition,mount,terrain:o.terrainType,turn:o.turn});
         const futureDamage=meanDamage(option,hexDistance(shooter,next));
         hold=stationaryHoldValue(option.turns,stationaryFireScore(futureChance,futureDamage,target,committed.get(target.id)??0));
        }
       }
      }
     }
     if(checks>=perGunLimit)break;
    }
    if(checks>=perGunLimit)break;
   }
   if(best&&hold>best.score){
    heldValues?.set(mount.id+':'+gun,hold);
    if(trace)trace.push({mountId:mount.id,gun,action:'hold-for-better-shot',score:best.score,hold});
    continue;
   }
   if(best){shots.push(best.shot);orders.set(best.shot.targetId,best.shot.order);committed.set(best.shot.targetId,(committed.get(best.shot.targetId)??0)+best.expected);}
  }
 }
 return {...baseline,fire:{shots}};
}

 // Reserve legal interceptors after movement, using revealed incoming launch counts.
export function stationaryDefencePriority(card,weapon,alreadyOffensive){
 return -weapon.intercept+(card.id==='flak-cannon'?100:0)+(alreadyOffensive?0:10);
}
// Reserve a modest conventional screen from visible threats only. No access
// to unrevealed enemy fire declarations; this is a tactical prediction.
// Compare marginal prevented damage against the selected offensive shot.
export function stationaryNetDefenceValue(prevented,offensive){return Math.max(0,prevented)-Math.max(0,offensive);}
function offensiveOpportunity(o,shot,h,trial,condition){
 if(!shot||shot.role!=='offensive')return 0;
 const mount=h.weaponMounts.find(m=>m.id===shot.mountId),card=h.weapons.find(w=>w.id===mount?.weaponId);
 const target=[...(o.enemies??[]),...stationaryFighterTargets(o)].find(e=>e.id===shot.targetId);
 if(!card||!target)return 0;
 const targetHull=target.kind==='fighter-flight'?{...fighterOperationalStats(target),class:'fighter'}:hullProfile(target.libraryId);
 if(!targetHull)return 0;
 const weapon=weaponForMode(card,shot.mode);
 const option=rateReadiness({weapon,history:trial.weaponReadiness?.[mount.id]?.[shot.gun],turn:o.turn,order:shot}).option;
 const shooter={...o.ownShip,libraryId:h.id,hullClass:h.class,private_state:{trial}};
 return hitEstimate({shooter,target,targetHull,weapon,trial,condition,mount,terrain:o.terrainType,turn:o.turn})*Math.max(0,meanDamage(option,hexDistance(shooter,target))+(shot.ammoType==='penetrating'&&isBlastWeapon(card.id)?blastProfile(card.id).penetratingBonus:0))/20;
}
export function stationaryScreenDemand(o){
 return Math.min(4,(o.enemies??[]).filter(e=>targetEligible(o,e)&&hexDistance(o.ownShip,e)<=15&&(hullProfile(e.libraryId)?.weaponMounts??[]).length>0).length*2);
}
// Only revealed, unresolved direct attacks on this unit enter the defence plan.
export function incomingBallisticThreats(salvos,turn,targetId){
 const attacks=(salvos??[]).filter(a=>a.turn===turn&&a.targetId===targetId&&!a.cancelled&&!a.resolved&&!a.proximity&&Number.isSafeInteger(a.count)&&a.count>0).map(a=>({id:a.id,sourceId:a.sourceId,mountId:a.mountId,weaponId:a.weaponId,mode:a.mode,count:a.count,saturation:a.mode==='saturation',origin:a.origin?{...a.origin}:null}));
 return {attacks,projectiles:attacks.reduce((n,a)=>n+a.count,0),saturationSalvos:attacks.filter(a=>a.saturation).length};
}
// Exact D20 expectation conditional on a known target number; otherwise
// average over an explicit uniform 1..20 planning prior, not private EW.
export function stationarySalvoBenefit(attack,coverage,gain,automatic=0){
 const p=shipBallisticProfile(attack.weaponId),d=p?.damageDice;
 const damage=Number.isFinite(attack.damage)?attack.damage:p?.fixedDamage??(d?d.count*(d.sides+1)/2+(d.bonus??0):null);
 if(!Number.isFinite(damage))return 0;
 const numbers=Number.isSafeInteger(attack.targetNumber)?[attack.targetNumber]:Array.from({length:20},(_,i)=>i+1);
 return numbers.reduce((sum,targetNumber)=>sum+saturationInterceptionValue({count:attack.count,targetNumber,automatic,step:attack.step??p?.saturationStep??4,damage,modifier:coverage,gain}),0)/numbers.length;
}
// Planning proxy, not a damage-table probability: each 20 expected damage
// carries a 5% conditional loss-of-fire risk. Never used by combat resolution.
export function stationarySurvivalEstimate(expectedDamage){
 return Math.pow(.95,Math.max(0,expectedDamage)/20);
}
export function stationarySurvivalAdjustedValue(prevented,opportunity,totalOffence,expectedDamage){
 const before=stationarySurvivalEstimate(expectedDamage);
 const after=stationarySurvivalEstimate(Math.max(0,expectedDamage-prevented));
 return Math.max(0,prevented)+(after-before)*Math.max(0,totalOffence)-after*Math.max(0,opportunity);
}
export function aiReserveBallisticDefence(o,command,threatCount,validateShot,heldValues=null,fighterCoverage=new Map()){
 // Preserve the per-salvo representation for the subsequent interception planner.
 const threatPlan=typeof threatCount==='object'&&threatCount!==null?threatCount:null;
 if(threatPlan)threatCount=threatPlan.projectiles;
 if(!Number.isFinite(threatCount)||!Array.isArray(command.fire?.shots))return command;
 const t=o.ownShip?.private_state?.trial,h=hullProfile(t?.libraryId);
 if(!h||isCapacitorHull(h))return command;
 const stationary=aiRolePreferences(o.ownShip,o.turn).role==='stationary-combat';
 const screen=stationary?stationaryScreenDemand(o):0;
 if(threatCount<=0&&screen===0)return command;
 const projected=projectTrial(t,o.turn),condition=effectiveCondition(projected,o.turn);
 if(condition.shipDestroyed||condition.commandDisabled||condition.powerOff)return command;
 const shots=[...command.fire.shots],candidates=[];
 for(const m of h.weaponMounts??[]){
  const card=h.weapons.find(w=>w.id===m.weaponId);
  if(!card||isSlicer(card)||card.vorlonDynamicOnly||condition.destroyedSystems.includes(m.id))continue;
  for(let gun=1;gun<=independentGunCount(card);gun++){
   for(const mode of card.modes??[]){
    const w=weaponForMode(card,mode);
    if(!Number.isFinite(w.intercept)||w.intercept>=0)continue;
    const ammo=projected.weaponReadiness?.[m.id]?.[gun]?.ammo;
    const ammoType=isBlastWeapon(card.id)?(stationary?stationaryBlastAmmo(projected.weaponReadiness?.[m.id]?.[gun],{defensive:true}):['basic','penetrating','cluster'].find(t=>ammo?.[t]>0)):null;
    if(isBlastWeapon(card.id)&&!ammoType)continue;
    const shot={shipId:o.ownShip.id,mountId:m.id,gun,role:'defensive',mode,...(ammoType?{ammoType}:{})};
    if(!weaponReadiness({trial:projected,mountId:m.id,gun,turn:o.turn,mode}).ready||!validateShot(shot))continue;
    const index=shots.findIndex(x=>x.mountId===m.id&&x.gun===gun);
    if(index>=0&&shots[index].role==='defensive')continue;
    candidates.push({shot,index,opportunity:stationary?(heldValues?.get(m.id+':'+gun)??offensiveOpportunity(o,shots[index],h,projected,condition)):0,gain:-defensiveInterceptRating(h,m.id,w.intercept),arc:m.arc,group:nonStackingInterceptionGroup(w),flak:card.id==='flak-cannon',score:stationary?stationaryDefencePriority(card,w,index>=0)-(isBlastWeapon(card.id)?20:0):-w.intercept+(index<0?10:0)});
   }
  }
 }
 const used=new Set();let remaining=stationary?candidates.length:Math.min(12,Math.ceil(threatCount));
 let ballisticRemaining=Math.max(0,Math.ceil(threatCount));
 const attacks=threatPlan?.attacks??[],coverage=new Map();
 let totalOffence=stationary?shots.reduce((n,shot)=>n+offensiveOpportunity(o,shot,h,projected,condition),0):0;
 const expectedDamage=()=>attacks.reduce((n,a)=>n+stationarySalvoBenefit(a,(coverage.get(a.id)?.modifier??0)+(fighterCoverage.get(a.id)?.modifier??0),20,fighterCoverage.get(a.id)?.automatic??0),0);
 const bestAssignment=c=>{
  let best=null;
  for(const attack of attacks){
   if(attack.origin&&hexDistance(o.ownShip,attack.origin)>0&&!checkMountArc({shooter:o.ownShip,target:attack.origin,arc:c.arc}).allowed)continue;
   const old=coverage.get(attack.id)??{modifier:0,contributions:[]};
   const contributions=[...old.contributions,{gunId:JSON.stringify([c.shot.shipId,c.shot.mountId,c.shot.gun]),base:-c.gain,nonStackingGroup:c.group}];
   const modifier=-conventionalInterception(contributions).total;
   const gain=Math.max(0,modifier-old.modifier);
   const fighter=fighterCoverage.get(attack.id)??{modifier:0,automatic:0};
   const benefit=stationarySalvoBenefit(attack,old.modifier+fighter.modifier,gain,fighter.automatic);
   if(!best||benefit>best.benefit)best={attack,old,gain,benefit,contributions,modifier};
  }
  return best;
 };
 const value=c=>stationarySurvivalAdjustedValue(bestAssignment(c)?.benefit??0,c.opportunity,totalOffence,expectedDamage());
 while(candidates.length&&remaining>0){
  candidates.sort((a,b)=>(stationary&&threatCount>0?value(b)-value(a):0)||b.score-a.score||a.shot.mountId.localeCompare(b.shot.mountId)||a.shot.gun-b.shot.gun);
  const c=candidates.shift();
  const key=c.shot.mountId+':'+c.shot.gun;if(used.has(key))continue;
  const assignment=stationary?bestAssignment(c):null;
  const profitable=assignment&&assignment.benefit>0&&value(c)>=0;
  if(stationary&&!profitable){
   if(!c.flak||screen<=0||remaining<=0||used.size>=Math.ceil(threatCount)+screen)continue;
   // Dedicated conventional screen only; do not consume heavy offensive guns.
   if(c.opportunity>0)continue;
  }
  used.add(key);remaining--;ballisticRemaining--;
  if(profitable){const {attack,modifier,contributions}=assignment;coverage.set(attack.id,{modifier,contributions});}
  totalOffence=Math.max(0,totalOffence-c.opportunity);
  if(c.index<0)shots.push(c.shot);else shots[c.index]=c.shot;
 }
 return {...command,fire:{...command.fire,shots}};
}
