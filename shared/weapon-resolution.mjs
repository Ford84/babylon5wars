import {isBlastWeapon,initialBlastAmmo,blastMountCapacity} from './freedom-refit-weapon-rules.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {isSlicer,isFullSlicer,slicerSweepModifier} from './shadow-stage6-weapons.mjs';
import {isLightSlicer,slicerPenalty,segmentedAttackId} from './shadow-slicer.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {warpFiringBlocked} from './battle-warp.mjs';
import {modernShotCard,modernShotModifiers,modernProfiles} from './vorlon-modern-weapons.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {chaffPenalty} from './ship-missile-technology.mjs';
import {collateralKey,collateralShots} from './pod-collateral.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {cssOf,chameleonCombatTarget,compareCSSAttack,cssReplayMode,cssApparentShieldChoice} from './chameleon-combat.mjs';
import {shieldForAttack} from './advanced-defences.mjs';
import {ballisticProfile} from './ballistic-battle.mjs';
import {isPulseCraft,validatePulseTargetSelection,resolveSmallCraftPulseTargeting} from './small-craft-pulse.mjs';
import {advancedFireReadiness,verifiedSustainedConditions} from './advanced-fire-resolution.mjs';
import {rateReadiness} from './weapon-rate-of-fire.mjs';
import {weaponBehaviour,weaponRecord} from './weapon-catalog.mjs';
import {elintAttackEffects} from './elint.mjs';
import {hullProfile} from './vorchar.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {weaponMisfireRequired} from './unreliable-systems.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
// W4: deterministic, replayable Vorchan ship-weapon attack resolution.
// B5W 2E Combat Sequence: ship tier is simultaneous; damage is a separate step.
// This module never changes ship damage or invents defensive interception dice.
import {vorchanTargetingPreview,resolveToHit,enormousBlockingHexes} from './weapon-targeting.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
const mountById=new Map(LIB.weaponMounts.map(x=>[x.id,x]));
export const attackId=s=>s.collateralFor?collateralKey(s):segmentedAttackId(s);
export function initialWeaponHistory(turn=1,libraryId=LIB.id){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid turn');
 return Object.fromEntries(hullProfile(libraryId).weaponMounts.filter(m=>m.weaponId!=="planet-cracker-beam"&&!ballisticProfile(m.weaponId)).map(m=>[m.id,Object.fromEntries(Array.from({length:(modernProfiles(hullProfile(libraryId))&&['lightning-cannon','discharge-gun'].includes(m.weaponId)?(m.weaponId==='discharge-gun'?4:1):Math.max(...(hullProfile(libraryId).weapons.find(w=>w.id===m.weaponId)??weaponRecord(m.weaponId)).firingOptions.map(o=>o.shots)))},(_,i)=>[i+1,{lastFiredTurn:isSlicer(m.weaponId)?turn-3:0,lastActivatedTurn:isSlicer(m.weaponId)?turn-2:turn,...(isBlastWeapon(m.weaponId)?{ammo:initialBlastAmmo(m.weaponId,blastMountCapacity(hullProfile(libraryId),m))}:{})}]))]));
}
export function resolveVorchanShipFire({turn,ships,declarations,defences,rolls,blockingHexes=[],terrainVerified=false,defenderChoices={},ewSnapshot,elintDisruptions=[],fighterAttacks=[],fighterModifiers={},compareChameleon=false,scenario={}}){
 if(!Number.isInteger(turn)||turn<1||!Array.isArray(ships)||!Array.isArray(declarations)||!Array.isArray(defences)||!Array.isArray(rolls))throw new RangeError('Invalid fire resolution');
 blockingHexes=[...blockingHexes,...terrainBlockingHexes(scenario),...enormousBlockingHexes(ships)];
 const byId=new Map(ships.map(s=>[s.id,s]));
 const defenceMap=new Map(defences.flatMap(d=>(d.defence?.assignments||[]).map(a=>[a.attackId,a])));
 const shieldChoices=Object.assign({},...defences.map(d=>d.shieldChoices??{}));
 const rollMap=new Map(rolls.map(r=>[r.attackId,r.roll])),misfireMap=new Map(rolls.map(r=>[r.attackId,r.misfireRoll]));
 const intercepts=interceptModifiers({declarations,defences,ships,fighterAttacks,fighterModifiers,scenario});
 const seen=new Set(),results=[];
 const shots=declarations.flatMap(d=>d.fire.shots.filter(s=>s.role==='offensive').map(s=>({...s,playerId:d.playerId})));
 for(const shot of shots){
  const id=attackId(shot),source=byId.get(shot.shipId),target=byId.get(shot.targetId),mount=hullProfile(source?.public_state?.libraryId)?.weaponMounts.find(m=>m.id===shot.mountId);
  if(seen.has(id)||!mount||!source||!target)throw new RangeError('Duplicate or invalid attack');
  seen.add(id);
  const blockers=[],misfireRoll=misfireMap.get(id),misfireRequired=weaponMisfireRequired(hullProfile(source.public_state.libraryId),shot),misfired=misfireRequired&&misfireRoll===1,misfireFields=misfireRequired&&Number.isInteger(misfireRoll)?{misfireRoll,misfired}:{};
  if(misfireRequired&&(!Number.isInteger(misfireRoll)||misfireRoll<1||misfireRoll>10))blockers.push('Offensive misfire D10 roll missing or invalid');
  const weapon=shot.vorlon?modernShotCard(shot,null):weaponForMode(hullProfile(source.public_state.libraryId).weapons.find(w=>w.id===mount.weaponId),shot.mode);
  if(scenario.terrainType==='nebula'&&weapon?.class==='Electromagnetic'&&!isFirstOneTechnology(hullProfile(source.public_state.libraryId)))blockers.push('Electromagnetic weapons do not function in a nebula');
  if(weapon.weaponMovement)blockers.push('Use the dedicated Weapon-Based Movement phase');
  const trial=source.private_state?.trial;
  if(!shot.vorlon&&trial?.condition?.effects.weapons[shot.mountId]?.destroyedGuns?.includes(shot.gun))blockers.push('Gun destroyed by a critical hit');
  if(!trial||!hullProfile(trial.libraryId)?.weaponMounts.some(m=>m.id===shot.mountId))blockers.push('Missing authoritative Vorchan state');
  if(trial?.destroyedSystems?.includes(shot.mountId))blockers.push('Destroyed weapon');
  if(trial?.powerAllocation?.reactorShutdown)blockers.push('Reactor shut down');
  if(trial?.powerAllocation?.deactivated?.includes(shot.mountId))blockers.push('Weapon deactivated');
  const history=trial?.weaponReadiness?.[shot.mountId]?.[shot.gun];
  if(!shot.vorlon&&(!history||!Number.isInteger(history.lastFiredTurn)||!Number.isInteger(history.lastActivatedTurn)))blockers.push('Missing per-gun arming history');
  let firingRate=null,automaticHit=false,conditions=null;
  if(!shot.vorlon&&history&&trial){try{
   if(shot.mode==='Sustained')conditions=verifiedSustainedConditions({source,target,mount,turn,blockingHexes,terrainVerified});
   const rate=advancedFireReadiness({weapon,trial,mountId:mount.id,gun:shot.gun,turn,order:shot,conditions});
   firingRate=rate.turns??null;automaticHit=rate.automaticHit===true;if(!rate.ready)blockers.push(rate.reason);
  }catch(err){blockers.push(err.message);}}
  const condition=trial?.condition?effectiveCondition(trial,turn):null;
  if(condition?.burstPower?.forced?.includes(shot.mountId))blockers.push('Weapon deactivated');
  if(condition?.shipDestroyed)blockers.push('Ship destroyed');
  if(phaseRestrictions(trial?.condition?.damage,turn,weapon?.id).fireBlocked)blockers.push('Shadow phasing or rescue docking prevents this shot');
  if(warpFiringBlocked(trial?.condition?.damage,turn))blockers.push('Warp departure prevents firing');
  if(condition?.satelliteWeaponsLocked)blockers.push('Satellite towed, stabilising or deactivated');
  if(condition?.commandDisabled)blockers.push('Command systems disabled');
  if(condition?.powerOff)blockers.push('Reactor shut down');
  if(condition?.destroyedSystems?.includes(shot.mountId))blockers.push('Destroyed weapon');
  if(shot.vorlon&&(!modernProfiles(hullProfile(trial?.libraryId))||shot.vorlon.mountIds.some(id=>condition?.destroyedSystems?.includes(id)||trial.powerAllocation?.deactivated?.includes(id))))blockers.push('Combined prong unavailable');
  const effects=modernShotModifiers(shot,trial)??condition?.weapons?.[shot.mountId];
  const otherModifiers=condition?.fireModifier?[{value:condition.fireModifier,verified:true,reason:'Ship condition and manoeuvres'}]:[];
  if(isSlicer(weapon))otherModifiers.push({value:isFullSlicer(weapon)?slicerSweepModifier(shot,defences):slicerPenalty(shot.slicerSegment),verified:true,reason:'Slicer Sweep'});
  const chaff=chaffPenalty(source,turn);if(chaff&&weapon.class!=='Ballistic')otherModifiers.push({value:chaff,verified:true,reason:'Chaff Missile'});
  if(shot.darkMatterBlind&&(target.q!==shot.aimHex.q||target.r!==shot.aimHex.r)){
   const defensive=defenceMap.get(id)??null,intercept=intercepts[id]??{total:0,contributions:[]},roll=rollMap.get(id);
   if(!misfired&&(!Number.isInteger(roll)||roll<1||roll>20))blockers.push('Attacker d20 roll missing');
   const uniqueBlockers=[...new Set(blockers)];
   results.push({id,tier:'ship',shipId:source.id,targetId:target.id,mountId:shot.mountId,gun:shot.gun,mode:shot.mode||'Standard',order:shot.order,defensive,intercept,roll:Number.isInteger(roll)?roll:null,targetNumber:null,hit:uniqueBlockers.length?null:false,...misfireFields,blockers:uniqueBlockers,aimHex:{...shot.aimHex},darkMatterBlind:true,damageApplied:false});
   continue;
  }
  let preview=null,pulseStack=null,apparentPreview=null;
  // Shared calculation for single-target and stack attacks. The EW key and
  // incoming aspect are re-evaluated separately for each candidate.
  const previewTarget=(target,selectedShieldId=shieldChoices[id])=>{
   const attackerEW=trial?.ewAllocation?.turn===turn?trial.ewAllocation.offensive?.[target.kind==='shuttle'?target.carrierId+'-shuttle-flight':target.id]??0:null;
   const defenderEW=['shuttle','fighter-flight','combat-flyer'].includes(target.kind)?0:target.private_state?.trial?.ewAllocation?.turn===turn?target.private_state.trial.ewAllocation.defensive:null;
   const targetLibraryId=target.public_state?.libraryId;
   const targetHullClass=target.kind==='fighter-flight'?'fighter':hullProfile(targetLibraryId)?.class??target.public_state?.hullClass;
   const sourceLibraryId=source.public_state?.libraryId,sourceHullClass=hullProfile(sourceLibraryId)?.class??source.public_state?.hullClass;
   const args={shooter:{...source,libraryId:sourceLibraryId,hullClass:sourceHullClass},target:{...target,libraryId:targetLibraryId,hullClass:targetHullClass},mountId:shot.mountId,mode:shot.mode,committedShot:shot,calledShot:shot.calledShot??null,turn,firstOneRules:scenario?.firstOneRules??{},terrain:scenario?.terrainType??'clear-space',terrainHazards:scenario?.terrainHazards??[],sameHexPrevious:source.sameHexPrevious?.[target.id]??null,selectedShieldId,rangePenaltyAdjustment:effects?.rangeLoss||0,otherModifiers,blockingHexes,verifiedTerrain:terrainVerified,defenderDirection:defenderChoices[source.id+':'+target.id]??null,attackerOffensiveEW:attackerEW??0,targetDefensiveEW:defenderEW??0};
   let p=vorchanTargetingPreview(args);
   // A nebula prohibits all EW, including ELINT. No committed EW is required for this research shot.
   if(weapon.id==='mass-driver'&&scenario.terrainType==='nebula')return p;
   const elint=elintAttackEffects({shooter:source,target,units:ships,initial:ewSnapshot||ships,disruptions:elintDisruptions,baseDefence:p.breakdown.baseDefence??0});
   p=vorchanTargetingPreview({...args,attackerOffensiveEW:elint.ownOffensive,elintOffensive:elint.offensive,elintDefensive:elint.defensive,disruptedEW:elint.disrupted});
   p.breakdown.elintSources=elint;
   if(attackerEW===null||defenderEW===null){p.blockers.push('Missing committed EW');p.readyForHitRoll=false;}
   return p;
  };
  try{
   if(shot.mode==='Pulse'&&(shot.targetIds!==undefined||isPulseCraft(target))){
    const selected=validatePulseTargetSelection({source,shot,weapon,mount,units:ships,turn,blockingHexes});
    const p=resolveSmallCraftPulseTargeting(selected,previewTarget);preview=p.preview;pulseStack=p.stack;blockers.push(...p.blockers);
    // The damage journal consumes the verified stack, not the anchor.
   }else{preview=previewTarget(target);blockers.push(...preview.blockers);}
   if(chameleonDisguised(cssOf(target))){
    if(!compareChameleon||automaticHit||!cssReplayMode({...shot,pulseStack},weapon))throw new RangeError('CSS attack requires dual-record combat resolution');
    const apparentTarget=chameleonCombatTarget(target);apparentPreview=previewTarget(apparentTarget,cssApparentShieldChoice(source,apparentTarget,turn));blockers.push(...apparentPreview.blockers);
   }
  }catch(e){blockers.push('Targeting unavailable: '+e.message)}
  const defensive=defenceMap.get(id)??null;
  const intercept=intercepts[id]??{total:0,contributions:[]};
  const roll=rollMap.get(id);
  if(!misfired&&!automaticHit&&(!Number.isInteger(roll)||roll<1||roll>20))blockers.push('Attacker d20 roll missing');
  const uniqueBlockers=[...new Set(blockers)];
  const effectivePreview=preview?.readyForHitRoll?{...preview,hitOnD20AtOrBelow:preview.hitOnD20AtOrBelow+intercept.total}:preview;
  const result=uniqueBlockers.length?null:misfired?{roll:null,hit:false}:automaticHit?{roll:null,hit:true}:resolveToHit(effectivePreview,roll);
  const resolved={...(isBlastWeapon(weapon.id)?{ammoType:shot.ammoType??'basic'}:{}),id,tier:'ship',shipId:source.id,targetId:target.id,...(pulseStack?{targetIds:[...pulseStack.eligibleIds],pulseStack}:{}),mountId:shot.mountId,gun:shot.gun,mode:shot.mode||'Standard',...(shot.vorlon?{vorlon:shot.vorlon}:{}),...(shot.calledShot?{calledShot:shot.calledShot}:{}),...(isSlicer(weapon)?{slicerDice:shot.slicerDice,slicerSegment:shot.slicerSegment,...(isFullSlicer(weapon)?{slicerConstant:shot.slicerConstant,slicerOffensiveIndex:shot.slicerOffensiveIndex}:{}),...(shot.slicerFighterSlot!==undefined?{slicerFighterSlot:shot.slicerFighterSlot}:{})}:{}),order:shot.order,chargeTurns:shot.chargeTurns??(mount.weaponId==='plasma-accelerator'?firingRate:null),...(weapon.firingOptions.length>1||shot.mode==='Pulse'?{rateOfFireTurns:firingRate}:{}),defensive,intercept,roll:result?.roll??null,targetNumber:effectivePreview?.hitOnD20AtOrBelow??null,hit:result?.hit??null,...misfireFields,blockers:uniqueBlockers,breakdown:preview?.breakdown??null,...(shot.darkMatterBlind?{aimHex:{...shot.aimHex},darkMatterBlind:true}:{}),...(shot.mode==='Sustained'?{automaticHit:automaticHit&&!misfired,sustainedConditions:conditions}:{}),damageApplied:false};
  if(apparentPreview&&!uniqueBlockers.length&&!misfired){
   const p={...apparentPreview,hitOnD20AtOrBelow:apparentPreview.hitOnD20AtOrBelow+intercept.total};
   const a=resolveToHit(p,roll);
   resolved.cssComparison=compareCSSAttack({...resolved},{...resolved,targetNumber:a.targetNumber,hit:a.hit,breakdown:apparentPreview.breakdown});
  }
  results.push(resolved);
 }
 // A collateral attack is a second damage event, never a second shot or weapon expenditure.
 for(const shot of shots)for(const c of collateralShots(shot,ships)){const original=results.find(x=>x.id===attackId(shot)),source=byId.get(c.shipId),host=byId.get(c.targetId),id=attackId(c),shield=shieldForAttack({attacker:source,target:host,turn,selectedId:shieldChoices[id],weapon:(()=>{const h=hullProfile(source.public_state.libraryId);return h.weapons.find(w=>w.id===h.weaponMounts.find(m=>m.id===c.mountId)?.weaponId);})()});const blockers=original.blockers.filter(x=>x!=='Attacker d20 roll missing');if(chameleonDisguised(cssOf(host))||original.cssComparison)blockers.push('CSS collateral requires separate dual-record adjudication');const {pulseStack,targetIds,calledShot,cssComparison,...single}=original;results.push({...single,id,targetId:c.targetId,collateralFor:c.collateralFor,collateralAspect:c.collateralAspect,defensive:null,intercept:{total:0,contributions:[]},automaticHit:true,roll:null,targetNumber:null,hit:blockers.length?null:!original.misfired,blockers,breakdown:shield?{shield}:null});}
 results.sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 return {turn,tier:'ship',simultaneous:true,results,complete:results.every(r=>r.blockers.length===0),damageApplied:false,requiresDamageResolution:true};
}
