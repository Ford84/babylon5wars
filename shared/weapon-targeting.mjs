import {massDriverResearchMount,massDriverResearchTarget,massDriverResearchTerrain,massDriverDarkMatterHexes} from './specialist-warfare.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {primaryOnlyShadow} from './specialist-combat-state.mjs';
import {enhancedSensorDefensiveEW} from './advanced-sensors.mjs';
import {isHeavyStandardPiercing} from './shadow-stage6-weapons.mjs';
import {phaseDefenceModifier,phaseRestrictions} from './shadow-phasing.mjs';
import {warpFiringBlocked} from './battle-warp.mjs';
import {hasShadowLayout,hasIntegratedPilot} from './shadow-stage1.mjs';
import {aegisCalledShotBonus} from './aegis-sensor-pods.mjs';
import {modernShotCard} from './vorlon-modern-weapons.mjs';
import {baseSystemInSection,isStarbase,baseCalledShot,baseBearingSections,basePrimaryWeaponInArc,systemDamageCapacity,ordinaryCalledSystemEligible,ordinaryCalledSideThruster,lightningCalledAspects} from './starbase-rules.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {isBurstBeam,burstTargetEligible} from './burst-beam-resolution.mjs';
import {isCargoFlyer} from './cargo-rules.mjs';
import {isMinesweepingShuttle} from './minefield-scenario.mjs';
import {isElectroPulse} from './weapons/electro-pulse-gun.mjs';
import {electroPulseUnitEligible} from './electro-pulse-resolution.mjs';
import {defensiveOnly} from './interception-policy.mjs';
import {canonicalHexLaneArc,validCompositeArc} from './hex-lane-arcs.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {havocLockOn} from './marine-mission-effects.mjs';
import {isBreachingPod,podFireBlock} from './breaching-pod-rules.mjs';
import {grappleFireRestriction} from './grappling-claw-rules.mjs';
import {crewDefence} from './crew-rules.mjs';
import {isLifeboat} from './civilian-systems.mjs';
import {isCombatFlyer,shuttleDefence} from './flyer-shuttle.mjs';
import {advancedModeForCard} from './advanced-fire-resolution.mjs';
import {defenceRange,shieldForAttack,interceptorWebForAttack,sensorBypasses} from './advanced-defences.mjs';
import {shipModeOrNull} from './weapon-modes.mjs';
import {fighterFlightData,fighterEWModifiers} from './centauri-combat-data.mjs';
import {stealthDefenceModifier} from './stealth-coating.mjs';
import {hullProfile} from './vorchar.mjs';
import {SHUTTLE} from './vorchan-operations.mjs';
// B5W 2E Compendium, Weapons Fire: direction, arcs, LOS, EW and range.
// Pure preview only. Missing SCS arc/LOS facts fail closed, never silently approve fire.
import {hexDistance} from './phases.mjs';
import {ewAttackModifier} from './ew-combat.mjs';
import {VORCHAN_LIBRARY_RECORD as VORCHAN} from './vorchan-trial-library.mjs';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const int=n=>Number.isInteger(n);
const RAD=Math.PI/180;
const xy=p=>({x:Math.sqrt(3)*(p.q+p.r/2),y:1.5*p.r});
const directionAngle=(a,b)=>{const p=xy(a),t=xy(b);return Math.atan2(t.y-p.y,t.x-p.x)*180/Math.PI};
const norm=a=>((a%360)+360)%360;
const delta=(a,b)=>((a-b+540)%360)-180;
// Facing follows movement-rules.mjs: 0 NE (+q,-r), 1 E (+q),
// 2 SE (+r), 3 SW (-q,+r), 4 W (-q), 5 NW (-r).
export function bearingDegrees(shooter,target,{sameHexPrevious=null}={}){
 if(![shooter?.q,shooter?.r,target?.q,target?.r].every(int))throw new RangeError('Invalid hex coordinates');
 if(shooter.q===target.q&&shooter.r===target.r){
  sameHexPrevious=sameHexPrevious||shooter.sameHexPrevious?.[target.id];
  if(!sameHexPrevious||![sameHexPrevious.shooter?.q,sameHexPrevious.shooter?.r,sameHexPrevious.target?.q,sameHexPrevious.target?.r].every(int))return {requiresChoice:true,reason:'Same-hex fire needs the positions immediately before the last entry'};
  return bearingDegrees(sameHexPrevious.shooter,sameHexPrevious.target);
 }
 return {angle:norm(directionAngle(shooter,target)),requiresChoice:false};
}
export function facingDirections(shooter,target,options={}){
 if(!int(target?.facing)||target.facing<0||target.facing>5)throw new RangeError('Invalid target facing');
 const prev=options.sameHexPrevious||shooter.sameHexPrevious?.[target.id];
 const bearing=bearingDegrees(target,shooter,prev?{sameHexPrevious:{shooter:prev.target,target:prev.shooter}}:{});
 if(bearing.requiresChoice)return bearing;
 const raw=norm(bearing.angle-(-60+target.facing*60));
 const relative=target.private_state?.trial?.movement?.state?.rolled||target.public_state?.rolled?norm(-raw):raw;
 // Forward 60°, port/starboard 120° each, aft 60°.
 const sector=relative<30||relative>330?'forward':relative<150?'starboard':relative<210?'aft':'port';
 const boundary=[30,150,210,330].find(n=>Math.abs(relative-n)<1e-8);
 const choices=boundary===30?['forward','starboard']:boundary===150?['starboard','aft']:boundary===210?['aft','port']:boundary===330?['port','forward']:null;
 if(choices)return {requiresChoice:true,choices,reason:'Defender chooses a boundary direction for all shots from this shooter in this turn',relative};
 return {requiresChoice:false,direction:sector,relative};
}
export function physicalMountArc({shooter,target,arc,sameHexPrevious=null}){
 if(!int(shooter?.facing)||shooter.facing<0||shooter.facing>5)throw new RangeError('Invalid shooter facing');
 // A retrofit can obstruct a reviewed part of an existing physical arc.
 // Apply the exclusion before resolving composite sectors or ordinary lanes.
 if(arc&&Object.hasOwn(arc,'excludedSector')){
  const {excludedSector,...original}=arc;
  if(!excludedSector||excludedSector.verified!==true||excludedSector.start!==300||excludedSector.end!==60||excludedSector.coverageDegrees!==120||Object.hasOwn(excludedSector,'additionalSectors')||Object.hasOwn(excludedSector,'excludedSector'))return {allowed:false,verified:false,reason:'Invalid Mass Driver obstruction sector'};
  const p=physicalMountArc({shooter,target,arc:original,sameHexPrevious});if(!p.allowed)return p;
  const blocked=physicalMountArc({shooter,target,arc:excludedSector,sameHexPrevious});
  return blocked.allowed||blocked.requiresChoice?{...p,allowed:false,reason:'Forward 120 degrees obstructed by Mass Driver module'}:p;
 }
 if(arc&&Object.hasOwn(arc,'additionalSectors')){
  if(!validCompositeArc(arc))return {allowed:false,verified:false,reason:'Invalid composite weapon arc'};
  const {additionalSectors,...primary}=arc;
  const results=[primary,...additionalSectors].map(sector=>physicalMountArc({shooter,target,arc:sector,sameHexPrevious}));
  return results.find(r=>r.allowed)??results[0];
 }
 if(arc?.verified&&arc.coverageDegrees===360)return {allowed:true,verified:true,relative:0,reason:null};
 if(!arc||arc.verified!==true||!finite(arc.start)||!finite(arc.end))return {allowed:false,verified:false,reason:'Original SCS mount firing arc has not been verified'};
 const bearing=bearingDegrees(shooter,target,{sameHexPrevious});
 if(bearing.requiresChoice)return {allowed:false,verified:true,...bearing};
 const raw=norm(bearing.angle-(-60+shooter.facing*60)),relative=shooter.private_state?.trial?.movement?.state?.rolled||shooter.public_state?.rolled?norm(-raw):raw;
 const start=norm(arc.start),end=norm(arc.end);
 const previous=shooter.q===target.q&&shooter.r===target.r?(sameHexPrevious||shooter.sameHexPrevious?.[target.id]):null;
 const a=previous?.shooter??shooter,b=previous?.target??target;
 const rolled=!!(shooter.private_state?.trial?.movement?.state?.rolled||shooter.public_state?.rolled);
 const lanes=canonicalHexLaneArc({q:b.q-a.q,r:b.r-a.r,facing:shooter.facing,rolled,arc});
 const allowed=lanes??(start<=end?relative>=start-1e-8&&relative<=end+1e-8:relative>=start-1e-8||relative<=end+1e-8);
 return {allowed,verified:true,relative,reason:allowed?null:'Target outside physical weapon arc'};
}
export function checkMountArc(args){const p=physicalMountArc(args);if(!p.allowed)return p;const {shooter,target,sameHexPrevious}=args;const blocked=podFireBlock(shooter,target,{collateralSupported:args.collateralSupported===true||!!hullProfile(shooter.libraryId??shooter.public_state?.libraryId??shooter.private_state?.trial?.libraryId)&&!['shuttle','fighter-flight','combat-flyer'].includes(shooter.kind)});if(blocked)return {...p,allowed:false,reason:blocked};if(!shooter?.public_state?.grappling&&!shooter?.grappling)return p;let angle;const b=bearingDegrees(shooter,target,{sameHexPrevious});if(!b.requiresChoice){const raw=norm(b.angle-(-60+shooter.facing*60));angle=shooter.private_state?.trial?.movement?.state?.rolled||shooter.public_state?.rolled?norm(-raw):raw;}const reason=grappleFireRestriction(shooter,target,angle);return reason?{...p,allowed:false,reason}:p;}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const intersects=(a,b,c,d)=>{const e=1e-9;const ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);return ((ab1>=-e&&ab2<=e||ab1<=e&&ab2>=-e)&&(cd1>=-e&&cd2<=e||cd1<=e&&cd2>=-e));};
// Compendium PDF p115: enormous units (not fixed jump gates) block LOS.
// Only surviving intervening units count; endpoint hexes are handled by
// same-hex aspect rules rather than masking a legal target.
export function enormousUnit(u){
 const h=hullProfile(u?.libraryId??u?.public_state?.libraryId??u?.private_state?.trial?.libraryId);
 return h?.class==='enormous'&&h.specialRules?.blocksLineOfSight!==false;
}
export function enormousBlockingHexes(units=[]){
 return units.filter(u=>enormousUnit(u)&&!u.withdrawn&&!u.destroyed&&!u.public_state?.condition?.shipDestroyed&&!u.private_state?.trial?.condition?.damage?.shipDestroyed).map(u=>({q:u.q,r:u.r,unitId:u.id}));
}
export function lineOfSight({shooter,target,blockingHexes=[],units=[]}){
 if(!Array.isArray(blockingHexes))throw new RangeError('Invalid terrain');
 const a=xy(shooter),b=xy(target);
 for(const h of [...blockingHexes,...enormousBlockingHexes(units)].sort((x,y)=>hexDistance(shooter,x)-hexDistance(shooter,y))){
  if(!int(h.q)||!int(h.r))throw new RangeError('Invalid terrain hex');
  if(h.q===shooter.q&&h.r===shooter.r||h.q===target.q&&h.r===target.r)continue;
  const p=xy(h),vertices=Array.from({length:6},(_,i)=>({x:p.x+Math.cos((60*i+90)*RAD),y:p.y+Math.sin((60*i+90)*RAD)}));
  if(vertices.some((v,i)=>intersects(a,b,v,vertices[(i+1)%6])))return {clear:false,blockedBy:{q:h.q,r:h.r,...(h.unitId?{unitId:h.unitId}:{})},...(h.unitId?{reason:'Line of sight blocked by enormous unit'}:{})};
 }
 return {clear:true};
}
export function weaponRangePenalty({range,penaltyPerStep,hexesPerStep=1}){
 if(!int(range)||range<0||!int(penaltyPerStep)||penaltyPerStep>0||!int(hexesPerStep)||hexesPerStep<1)throw new RangeError('Invalid range penalty');
 return Math.ceil(range/hexesPerStep)*penaltyPerStep || 0;
}
export function targetFireControlIndex(hullClass){
 if(['capital','heavy_combat','base','enormous'].includes(hullClass))return 0;
 if(['medium','osat','orbital_satellite'].includes(hullClass)||isLightCombatVessel({class:hullClass}))return 1;
 if(['fighter','shuttle'].includes(hullClass))return 2;
 throw new RangeError('Unverified target hull class');
}
// Compendium Called Shots (printed p47) and Bases (PDF p116).
// Direct standard-damage and individual pulse volleys; no ballistic or area fire.
export function baseCalledShotOptions({shooter,target,weapon,mode,sameHexPrevious=null,turn=shooter?.private_state?.trial?.campaignReadiness?.checkedTurn??1}){
 const surprise=surpriseAdvantage(shooter,target,turn);
 const h=hullProfile(target?.libraryId??target?.public_state?.libraryId??target?.private_state?.trial?.libraryId);
 if(!h||primaryOnlyShadow(h)||hasShadowLayout(h)||hasIntegratedPilot(h)||!['Standard','Pulse'].includes(mode)||weapon?.class==='Ballistic'||weapon?.weaponMovement||['shock-cannon','plasma-stream','mass-driver'].includes(weapon?.id)||!weapon?.firingOptions?.some(o=>mode==='Pulse'?o.pulse:(o.damageDice||Number.isFinite(o.fixedDamage)))||weapon?.modes?.includes('Special')||weapon?.modes?.includes('Linked'))return [];
 const bearing=facingDirections(shooter,target,{sameHexPrevious});
 if(!Number.isFinite(bearing.relative))return [];
 const damage=target.private_state?.trial?.condition?.damage??target.public_state?.damage;
 const alive=s=>(damage?.tracks?.[s.id]?.marked??0)<systemDamageCapacity(h,s);
 if(!isStarbase(h)){
  // Compendium PDF p48, p112: -8 to hit an exposed system, including
  // primary weapons whose own physical arc bears on the firing unit.
  // Aegis retains its separately reviewed +2 exception.
  const facing=bearing.requiresChoice?bearing.choices:[bearing.direction];
  const previous=sameHexPrevious??shooter.sameHexPrevious?.[target.id];
  const reversePrevious=previous?{shooter:previous.target,target:previous.shooter}:null;
  const exposed=s=>{
   if(!alive(s)||!ordinaryCalledSystemEligible(h,s))return false;
   const lightning=lightningCalledAspects(h,s);
   if(lightning)return lightning.some(sec=>facing.includes(sec));
   if(s.kind==='aegis-sensor-pod')return facing.includes(s.section);
   if(s.kind==='weapon'&&(s.section==='primary'||isLightCombatVessel(h))){
    const mount=h.weaponMounts?.find(m=>m.id===s.id||(s.mountNumber!=null&&m.mountNumber===s.mountNumber));
    return !!mount&&physicalMountArc({shooter:target,target:shooter,arc:mount.arc,sameHexPrevious:reversePrevious}).allowed;
   }
   if(s.section==='primary')return s.kind==='thruster'&&facing.includes(ordinaryCalledSideThruster(s));
   return facing.includes(s.section);
  };
  return (h.scs?.systems??[]).filter(s=>exposed(s)||surprise&&s.kind==='structure'&&alive(s)&&facing.includes(s.section)).map(s=>({section:s.section,systemId:s.id,hitModifier:s.kind==='structure'?-8:surprise?Math.ceil((-8+aegisCalledShotBonus(s))/2):-8+aegisCalledShotBonus(s)}));
 }
 const facing=baseBearingSections(h,bearing.relative),options=facing.flatMap(section=>[
  {section,systemId:null,hitModifier:-8},
  ...h.scs.systems.filter(s=>baseSystemInSection(h,s,section)&&s.kind!=='structure'&&(section!=='primary'||basePrimaryWeaponInArc(h,bearing.relative,s.id))&&alive(s)).map(s=>({section,systemId:s.id,hitModifier:-16}))
 ]);
 if(!facing.includes('primary'))options.push(...h.scs.systems.filter(s=>alive(s)&&basePrimaryWeaponInArc(h,bearing.relative,s.id)).map(s=>({section:'primary',systemId:s.id,hitModifier:-16})));
 return options;
}
export function verifyBaseCalledShot({shooter,target,weapon,mode,calledShot,sameHexPrevious=null,allowDestroyed=false,turn=shooter?.private_state?.trial?.campaignReadiness?.checkedTurn??1}){
 if(!calledShot||typeof calledShot!=='object'||Array.isArray(calledShot)||Object.keys(calledShot).some(k=>!['section','systemId'].includes(k))||typeof calledShot.section!=='string'||!(calledShot.systemId==null||typeof calledShot.systemId==='string'))throw new RangeError('Invalid base called shot');
 const h=hullProfile(target?.libraryId??target?.public_state?.libraryId??target?.private_state?.trial?.libraryId);
 // Remove only damage when replaying a committed shot; retain private rolled
 // geometry, library identity and movement state for the same aspect test.
 const trial=target.private_state?.trial;
 const candidate=allowDestroyed?{...target,public_state:{...target.public_state,damage:undefined},...(trial?{private_state:{...target.private_state,trial:{...trial,condition:{...trial.condition,damage:undefined}}}}:{})}:target;
 const options=baseCalledShotOptions({shooter,target:candidate,weapon,mode,sameHexPrevious,turn});
 const result=options.find(o=>o.section===calledShot.section&&o.systemId===(calledShot.systemId??null));
 if(!result)throw new RangeError('Called shot requires a facing reviewed section, eligible system and standard damage weapon');
 if(!isStarbase(h))return result;
 return baseCalledShot(h,facingDirections(shooter,target,{sameHexPrevious}).relative,result.section,result.systemId);
}
export function vorchanTargetingPreview({shooter,target,mountId,arc,blockingHexes=[],units=[],sameHexPrevious=null,defenderDirection=null,attackerOffensiveEW=0,targetDefensiveEW=0,firstOneRules={},otherModifiers=[],verifiedTerrain=true,terrain='clear-space',terrainHazards=[],rangePenaltyAdjustment=0,elintOffensive=0,elintDefensive=0,disruptedEW=0,mode=null,calledShot=null,selectedShieldId=null,committedShot=null,turn=shooter?.private_state?.trial?.ewAllocation?.turn??target?.private_state?.trial?.powerAllocation?.turn??1}){
 if(!shooter||!target||shooter.id===target.id)throw new RangeError('Distinct ships required');
 const shooterHull=hullProfile(shooter.libraryId),targetHull=hullProfile(target.libraryId),fighter=target.kind==='fighter-flight'?fighterOperationalStats(target):null;
 if(!shooterHull||shooter.hullClass!==shooterHull.class)throw new RangeError('Shooter SCS weapon profile is not verified');
 const mount=shooterHull.weaponMounts.find(m=>m.id===mountId);
 if(!mount)throw new RangeError('Unknown Vorchan mount');
 const weapon=committedShot?.vorlon?modernShotCard(committedShot,null):weaponForMode(shooterHull.weapons.find(w=>w.id===mount.weaponId),mode);
 if(defensiveOnly(weapon))throw new RangeError('Defensive-only weapon has no offensive targeting profile');
 const distance=hexDistance(shooter,target);
 const attackArc=checkMountArc({shooter,target,arc:arc??mount.arc,sameHexPrevious});
 if(committedShot?.vorlon&&committedShot.vorlon.mountIds.some(id=>!checkMountArc({shooter,target,arc:shooterHull.weaponMounts.find(m=>m.id===id)?.arc,sameHexPrevious}).allowed)){attackArc.allowed=false;attackArc.reason='All combined prongs must bear on the target';}
 const incoming=facingDirections(shooter,target,{sameHexPrevious});
 const direction=incoming.requiresChoice?(incoming.choices?.includes(defenderDirection)?defenderDirection:null):incoming.direction;
 const los=verifiedTerrain?lineOfSight({shooter,target,blockingHexes:weapon.id==='mass-driver'?[...blockingHexes,...massDriverDarkMatterHexes(terrainHazards)]:blockingHexes,units}):{clear:false,reason:'Terrain and LOS not verified'};
 if(!fighter&&!((target.libraryId===SHUTTLE.id||(isCombatFlyer(target)||isLifeboat(target)||isBreachingPod(target)||isCargoFlyer(target)||isMinesweepingShuttle(target))&&target.libraryId===target.stats?.id)&&target.hullClass==='shuttle')&&(!targetHull||target.hullClass!==targetHull.class))throw new RangeError('Target SCS defence and hull class are not verified');
 const rawDefence=direction?(fighter?fighter.defence:target.hullClass==='shuttle'?(shuttleDefence(target)??SHUTTLE.defence):crewDefence(targetHull,target))[direction]:null;
 const defence=rawDefence===null?null:rawDefence+phaseDefenceModifier(target,turn,weapon.class==='Ballistic');
 const heavyStandard=isHeavyStandardPiercing(weapon,mode,committedShot?.rateOfFireTurns??committedShot?.chargeTurns);
 const printedFireControl=(heavyStandard?[4,2,0]:weapon.fireControl)[targetFireControlIndex(target.hullClass)],fireControl=terrain==='nebula'&&printedFireControl!==null?(printedFireControl>=0?Math.trunc(printedFireControl/2):printedFireControl*2):printedFireControl;
 const antimatterRangeExtra=weapon.class==='Antimatter'&&shooter.private_state?.trial?.condition?.effects?.weapons?.[mountId]?.antimatterRangeReduced?3:0;
 const rangePenalty=weaponRangePenalty({range:distance+antimatterRangeExtra,penaltyPerStep:weapon.rangePenaltyPerHex-rangePenaltyAdjustment,hexesPerStep:weapon.rangeHexesPerStep||1});
 const massDriverNebula=weapon.id==='mass-driver'&&terrain==='nebula';
 if(massDriverNebula){attackerOffensiveEW=0;targetDefensiveEW=0;elintOffensive=0;elintDefensive=0;disruptedEW=0;}
 const effectiveDEW=enhancedSensorDefensiveEW({attackerProfile:shooterHull,targetProfile:targetHull,defensiveEW:targetDefensiveEW,enhancedShipDefence:firstOneRules.enhancedShipDefence===true});
 const ordinary=ewAttackModifier({attackerOffensive:attackerOffensiveEW,targetDefensive:effectiveDEW,rangePenalty});
 const jam=massDriverNebula?{rangePenalty:ordinary.adjustedRangePenalty,lockOn:false,multiplier:2,state:'none'}:defenceRange({attacker:shooter,target,turn,baseRangePenalty:rangePenalty,offensiveEW:attackerOffensiveEW,ordinaryLockOn:ordinary.lockedOn});
 const rawJinking=fighter?fighterEWModifiers({attacker:shooter,target,range:distance}).targetJinking:0;
 const jammerExtra=jam.rangePenalty-ordinary.adjustedRangePenalty;
 // 4.13.7: the jammer-induced extra range penalty and jinking never stack.
 const useJammer=!fighter||jammerExtra<rawJinking;
 const appliedRange=useJammer?jam.rangePenalty:ordinary.adjustedRangePenalty;
 const ew={...ordinary,...(massDriverNebula?{defensivePenalty:0}:{}),lockedOn:jam.lockOn,adjustedRangePenalty:appliedRange,total:ordinary.offensiveBonus+ordinary.defensivePenalty+appliedRange};
 const shield=shieldForAttack({attacker:shooter,target:massDriverNebula?{...target,shieldTerrain:'nebula'}:target,turn,range:distance,selectedId:selectedShieldId,weapon});
 const shieldModifier=sensorBypasses(shooter,target)?0:-(shield?.strength??0),interceptorWeb=interceptorWebForAttack({attacker:shooter,target,turn,sameHexPrevious,weapon});
 if(!Array.isArray(otherModifiers)||otherModifiers.some(x=>!x||!int(x.value)||x.verified!==true||typeof x.reason!=='string'))throw new RangeError('Unverified additional modifier');
 const firingMode=mode||weapon.modes[0],modeRule=shipModeOrNull(firingMode==='Sustained'&&weapon.sustainedPiercing===true?'Piercing':firingMode)??advancedModeForCard(weapon,firingMode),modeModifier=heavyStandard?0:modeRule?.hitModifier??0;
 const called=calledShot==null?null:verifyBaseCalledShot({shooter,target,weapon,mode:firingMode,calledShot,sameHexPrevious,allowDestroyed:true,turn});
 const extra=otherModifiers.reduce((n,m)=>n+m.value,0)+(called?.hitModifier??0);
 const fighterJinking=fighter&&useJammer?0:rawJinking;
 const stealthModifier=sensorBypasses(shooter,target)?0:stealthDefenceModifier({stealth:(fighter||targetHull)?.specialRules?.stealth===true,lockedOn:ew.lockedOn||elintOffensive>0});
 const havocBonus=havocLockOn(target,turn,ew.lockedOn||elintOffensive>0);
 const fighterHitBonus=fighter?(weapon.fighterHitBonus??0):0;
 const total=defence===null?null:defence+fighterHitBonus+havocBonus+stealthModifier+fighterJinking+fireControl+ew.total+extra+elintOffensive-elintDefensive+modeModifier+shieldModifier+interceptorWeb;
 const blockers=[];
 if(weapon.id==='mass-driver'){
  const eligibility=massDriverResearchTarget(shooter,target,targetHull,isStarbase(targetHull));
  if(!massDriverResearchMount(shooterHull,mount))blockers.push('Mass Driver mount remains research-only or has an unverified arc');
  if(!eligibility.allowed)blockers.push(eligibility.reason);
  if(calledShot!=null)blockers.push('Mass Driver cannot make called shots');
  if(!massDriverResearchTerrain(terrain,terrainHazards,shooter,target))blockers.push('Mass Driver requires a reviewed single-map environment without dark matter at either endpoint');
 }
 if(phaseRestrictions(shooter.private_state?.trial?.condition?.damage??shooter.public_state?.damage,turn,weapon.id).fireBlocked)blockers.push('Shadow phasing or rescue docking prevents this shot');
 if(warpFiringBlocked(shooter.private_state?.trial?.condition?.damage??shooter.public_state?.damage,turn))blockers.push('Warp departure prevents firing');
 if(firingMode==='Flash'&&target.podAttachment&&shooter.owner_id===target.podAttachment.targetOwnerId)blockers.push('Flash fire on attached hostile pods requires combined collateral review');
 if(!modeRule||!weapon.modes.includes(firingMode))blockers.push('Unsupported firing mode');
 if(modeRule?.excludedTargets?.includes(target.hullClass))blockers.push('Piercing cannot target fighters or shuttles');
 if(!heavyStandard&&modeRule?.minimumOEW&&attackerOffensiveEW+elintOffensive<modeRule.minimumOEW)blockers.push('Piercing requires at least 4 effective offensive EW on this target');
 if(fireControl===null)blockers.push(weapon.id==='mag-gun'?'Mag Gun cannot directly target fighters or shuttles':'This weapon can only attack fighters or shuttles');
 if(isBurstBeam(weapon)&&!burstTargetEligible(target))blockers.push('Burst Beam requires an eligible ship or fighter');
 if(isElectroPulse(weapon)&&!electroPulseUnitEligible(target))blockers.push('EP gun requires an eligible fighter or shuttle');
 if(!attackArc.allowed)blockers.push(attackArc.reason||'Arc decision pending');
 if(!los.clear)blockers.push(los.reason||'Line of sight blocked');
 if(!direction)blockers.push('Defender must choose incoming boundary direction');
 return {readyForHitRoll:blockers.length===0,blockers,mountId,weaponId:weapon.id,distance,attackArc,incoming,chosenDirection:direction,los,breakdown:{baseDefence:defence,...(fighterHitBonus?{fighterHitBonus}:{}),...(interceptorWeb?{interceptorWeb}:{}),...(called?{calledShot:called.hitModifier,calledSection:called.section,calledSystem:called.systemId}:{}),...(shield?{shield,shieldModifier}:{}),...(jam.state!=='none'?{jammer:jam.state}:{}),stealthModifier,...(havocBonus?{havocBonus}:{}),fighterJinking,...(antimatterRangeExtra?{antimatterRangeExtra}:{}),rangeStepHexes:weapon.rangeHexesPerStep||1,rangeStepPenalty:(weapon.rangePenaltyPerHex-rangePenaltyAdjustment)*(useJammer?jam.multiplier:ordinary.lockedOn?1:2),elintOffensive,elintDefensive,disruptedEW,distance,rangePerHex:distance?ew.adjustedRangePenalty/distance:weapon.rangePenaltyPerHex-rangePenaltyAdjustment,lockedOn:ew.lockedOn,offensiveEW:ew.offensiveBonus,defensiveEW:ew.defensivePenalty,fireControl,rangePenalty:ew.adjustedRangePenalty,extra,modeModifier,total},hitOnD20AtOrBelow:total};
}
export function resolveToHit(preview,roll){if(!preview?.readyForHitRoll)throw new RangeError('Targeting preview not validated');if(!int(roll)||roll<1||roll>20)throw new RangeError('d20 must be 1–20');return {roll,hit:roll<=preview.hitOnD20AtOrBelow,targetNumber:preview.hitOnD20AtOrBelow,breakdown:preview.breakdown};}
