import {fireSequenceComparator} from './fire-player-order.mjs';
import {resolveMassDriverHit} from './mass-driver-combat.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {fighterTendrilChoice} from './shadow-fighter-bombs.mjs';
import {shadowPiercingClass} from './shadow-stage1.mjs';
import {individualFighterEW} from './elint.mjs';
import {modernShotCard,modernShotModifiers} from './vorlon-modern-weapons.mjs';
import {isStarbase,baseCalledSystemLocation,baseCalledSection,chooseBaseSection} from './starbase-rules.mjs';
import {replayCSSShipAttack,cssOf} from './chameleon-combat.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {isBurstBeam,replayBurstBeamHit} from './burst-beam-resolution.mjs';
import {replayFlashAttack} from './flash-damage.mjs';
import {queueStructureArmourLoss} from './deferred-structure-armour.mjs';
import {replayElectroPulseHit} from './electro-pulse-resolution.mjs';
import {replayPulseAllocation} from './pulse-allocation.mjs';
import {shuttleDamageState,applyShuttleVolleys} from './flyer-shuttle.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {buildPulseDamage,sustainedDamage} from './advanced-fire-resolution.mjs';
import {defensiveDamage} from './advanced-defences.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {fighterFlightStatus,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {beamPlan,applyBeamPart} from './beam-damage.mjs';
import {hullProfile} from './vorchar.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
// W8: deterministic same-tier Vorchan damage reducer. This is a pure
// adjudicator: no dice generation, no DB writes, and no invented defender
// choices. The server must persist its input and result atomically.
import {initialVorchanDamage,applyVorchanStandardVolley,rollVorchanDamage} from './vorchan-damage.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {attackId} from './weapon-resolution.mjs';
import {hexDistance} from './phases.mjs';
import {shieldPulseRemainders,applyRegenerativeAttack,regenerativeHexFacings} from './regenerative-combat.mjs';
export function adjudicateVorchanShipTier({firePlayerOrder,ships,attacks,rollJournal,defenderChoices={},initialDamage={},turn=1,baseSectionLedger={},cssDamageJournal={},cssDefenderChoices={},cssTrackReplay=false,cssBeamJournal=null,cssBurstJournal=null,cssEPJournal=null,cssFlashJournal=null,scenario={}}){
 if(!Array.isArray(ships)||!Array.isArray(attacks)||!Array.isArray(rollJournal))throw new RangeError('Tier inputs required');
 const byId=new Map(ships.map(s=>[s.id,s]));
 const dice=new Map(rollJournal.map(r=>[r.attackId,r]));
 const states=Object.fromEntries(ships.map(s=>[s.id,structuredClone(initialDamage[s.id]||(s.kind==='fighter-flight'?s:s.kind==='shuttle'?shuttleDamageState(s):s.private_state?.trial?.condition?.damage??initialVorchanDamage(s.public_state?.libraryId)))]));
 const outcomes=[],pending=[],exposures=[],epEffects=[];let ledger=structuredClone(baseSectionLedger);
 const cssStates={},cssPublicOutcomes=[],cssPrivateOutcomes=[];
 const cssActive=ships.some(u=>chameleonDisguised(cssOf(u)));
 if(cssActive&&!cssTrackReplay&&attacks.some(a=>a.mode==='Flash'&&!cssFlashJournal||a.mode==='Special'&&!isBurstBeam((()=>{const h=hullProfile(byId.get(a.shipId)?.private_state?.trial?.libraryId),m=h?.weaponMounts.find(x=>x.id===a.mountId);return h?.weapons.find(w=>w.id===m?.weaponId);})())&&(()=>{const h=hullProfile(byId.get(a.shipId)?.private_state?.trial?.libraryId),m=h?.weaponMounts.find(x=>x.id===a.mountId);return h?.weapons.find(w=>w.id===m?.weaponId)?.id!=='electro-pulse-gun';})()||a.collateralFor&&(chameleonDisguised(cssOf(byId.get(a.targetId)))||a.cssComparison)))throw new RangeError('CSS area and specialist damage require independent adjudication');
 if(cssActive&&!cssTrackReplay&&attacks.some(a=>chameleonDisguised(cssOf(byId.get(a.targetId)))&&!a.cssComparison))throw new RangeError('Missing dual CSS attack comparison');
 const shots=attacks.filter(a=>a.hit===true||a.cssComparison?.apparentHit===true).sort(fireSequenceComparator(firePlayerOrder,ships));
 for(const shot of shots){
  const shooter=byId.get(shot.shipId),target=byId.get(shot.targetId);let rolled=dice.get(shot.id);
  if(!shooter||!target||!rolled)throw new RangeError('Missing immutable tier snapshot or player dice');
  if(shot.mode==='Flash'&&cssFlashJournal){
   const h=hullProfile(shooter.private_state?.trial?.libraryId),mount=h.weaponMounts.find(m=>m.id===shot.mountId),weapon=h.weapons.find(w=>w.id===mount.weaponId);
   const r=cssFlashJournal({shot,states,cssStates,weapon,journal:rolled,incoming:defenderChoices[shot.id]?.incoming});
   if(r.publicPending){pending.push(r.publicPending);break;}
   Object.assign(states,r.states);Object.assign(cssStates,r.cssStates);exposures.push(...r.exposures);outcomes.push(...r.privateOutcomes);
   cssPublicOutcomes.push({attackId:shot.id,targetId:target.id,hit:shot.cssComparison?.apparentHit??shot.hit,outcomes:r.publicOutcomes});
   for(const o of r.privateOutcomes)cssPrivateOutcomes.push({attackId:shot.id,targetId:o.targetId,hit:true,outcomes:[o]});
   continue;
  }
  if(shot.cssComparison){
   const css=cssStates[target.id]??cssOf(target),unit={...target,private_state:{trial:{...target.private_state.trial,chameleon:css}}};
   let privateJournal=cssDamageJournal[shot.id]??(shot.mode==='Standard'&&shot.cssComparison.apparentHit&&shot.cssComparison.actualHit?rolled:null);
   if(cssBeamJournal&&['Raking','Piercing','Pulse'].includes(shot.mode)){const journals=cssBeamJournal({shot,source:shooter,target:unit,realDamage:states[target.id],publicJournal:rolled,privateJournal,incoming:defenderChoices[shot.id]?.incoming});rolled=journals.publicJournal;privateJournal=journals.privateJournal;}
   if(cssBurstJournal&&shot.mode==='Special'){const journals=cssBurstJournal({shot,source:shooter,target:unit,realDamage:states[target.id],publicJournal:rolled,privateJournal,incoming:defenderChoices[shot.id]?.incoming});if(journals.publicPending){pending.push(journals.publicPending);break;}rolled=journals.publicJournal;privateJournal=journals.privateJournal;}
   const r=replayCSSShipAttack({unit,ships,pair:shot.cssComparison,realDamage:states[target.id],publicJournal:rolled,privateJournal,publicChoices:defenderChoices[shot.id]??{},privateChoices:cssDefenderChoices[shot.id]??{},turn,adjudicate:args=>adjudicateVorchanShipTier({...args,cssTrackReplay:true})});
   if(!r.complete){pending.push(...(r.publicPending??[]),...(r.privatePending??[]).map(x=>({...x,privateCSS:true})));break;}
   states[target.id]=r.realDamage;cssStates[target.id]=r.css;
   cssPublicOutcomes.push({attackId:shot.id,targetId:target.id,...r.publicResult});cssPrivateOutcomes.push({attackId:shot.id,targetId:target.id,...r.privateResult});
   outcomes.push(...r.privateResult.outcomes);exposures.push(...r.privateResult.exposures);continue;
  }
  if(cssBeamJournal&&['Raking','Piercing','Pulse'].includes(shot.mode))rolled=cssBeamJournal({shot,source:shooter,target,realDamage:states[target.id],publicJournal:rolled,privateJournal:null,incoming:defenderChoices[shot.id]?.incoming}).publicJournal;
  if(shot.mode==='Special'){
   const h=hullProfile(shooter.public_state?.libraryId??shooter.private_state?.trial?.libraryId),mount=h?.weaponMounts.find(m=>m.id===shot.mountId),weapon=h?.weapons.find(w=>w.id===mount?.weaponId);
   if(isBurstBeam(weapon)){
    if(cssBurstJournal){const journals=cssBurstJournal({shot,source:shooter,target,realDamage:states[target.id],publicJournal:rolled,privateJournal:null,incoming:defenderChoices[shot.id]?.incoming});if(journals.publicPending){pending.push(journals.publicPending);break;}rolled=journals.publicJournal;}
    const r=replayBurstBeamHit({source:shooter,target,state:states[target.id],attack:shot,turn,journal:rolled.burstJournal??[],effects:epEffects,incoming:defenderChoices[shot.id]?.incoming});
    if(!r.complete){pending.push({attackId:shot.id,type:'burst',...r.pending});break;}
    states[target.id]=r.state;if(r.dropout)epEffects.push(r.dropout);outcomes.push({...r.result,trace:[]});continue;
   }
   if(weapon?.id!=='electro-pulse-gun')throw new RangeError('Unsupported specialist weapon');
   if(cssEPJournal){const j=cssEPJournal({shot,source:shooter,target,state:states[target.id],effects:epEffects,journal:rolled});if(j.publicPending){pending.push(j.publicPending);break;}rolled=j;}
   const result={...replayElectroPulseHit({source:shooter,target,state:states[target.id],attack:shot,journal:rolled,effects:epEffects}),targetId:target.id,weaponId:'electro-pulse-gun',...(rolled.epCriticalRoll!==undefined?{criticalRoll:rolled.epCriticalRoll}:{})};
   if(result.effect)epEffects.push(result);outcomes.push({...result,trace:[]});continue;
  }
  if(shot.mode==='Flash'){
   const h=hullProfile(shooter.public_state?.libraryId||shooter.private_state?.trial?.libraryId),mount=h.weaponMounts.find(m=>m.id===shot.mountId),weapon=h.weapons.find(w=>w.id===mount.weaponId);
   const result=replayFlashAttack({units:ships,states,attack:shot,weapon,turn,journal:rolled.flashJournal??[],incoming:defenderChoices[shot.id]?.incoming,damageDice:rolled.damageDice??[],baseSectionLedger:ledger});
   if(!result.complete){pending.push({attackId:shot.id,...result.pending});break;}
   ledger=result.baseSectionLedger;Object.assign(states,result.states);exposures.push(...result.exposures);outcomes.push({attackId:shot.id,targetId:target.id,damage:result.damage.damage,flash:true,collateral:result.damage.collateral,trace:result.trace});continue;
  }
  // Guided fire still rolls its committed attack after earlier casualties,
  // but does not generate damage dice against an eliminated target. Check
  // both ship and flight exhaustion before reading the damage journal.
  if(!shot.pulseStack&&(states[target.id].shipDestroyed||target.kind==='fighter-flight'&&(!fighterFlightStatus(states[target.id]).activeCount||shot.slicerFighterSlot!==undefined&&!fighterFlightStatus(states[target.id]).activeSlots.includes(shot.slicerFighterSlot)))){outcomes.push({attackId:shot.id,targetId:target.id,alreadyDestroyed:true});continue}
  const direction=shot.collateralAspect??facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious?.[target.id]});
  const choice=defenderChoices[shot.id]||{};
  const incoming=direction.requiresChoice?choice.incoming:direction.direction;
  if(!shot.pulseStack&&(!incoming||direction.requiresChoice&&!direction.choices?.includes(incoming))){
   pending.push({attackId:shot.id,type:'incoming',choices:direction.choices||[]});break;
  }
  const sh=hullProfile(shooter.public_state?.libraryId||shooter.private_state?.trial?.libraryId||LIB.id),mount=sh.weaponMounts.find(m=>m.id===shot.mountId),weapon=modernShotCard(shot,sh.weapons.find(w=>w.id===mount.weaponId));
  const targetAdaptive=target.private_state?.trial?.advancedSystems?.adaptiveArmour;
  const targetHull=!['fighter-flight','shuttle','combat-flyer'].includes(target.kind)?hullProfile(target.public_state?.libraryId||target.private_state?.trial?.libraryId):null;
  let baseSection=null;
  const calledSection=baseCalledSection(targetHull,states[target.id],shot.calledShot);
  if(weapon.id!=='mass-driver'&&isStarbase(targetHull)&&!calledSection){
   const selection=rolled.piercingSide??choice.sideChoice??rolled.subVolleys?.[0]?.sideChoice??undefined;
   const selected=chooseBaseSection({hull:targetHull,bearing:direction.relative,attackerId:shooter.id,targetId:target.id,turn,ledger,selection:selection??undefined,allowDifferentBearing:true});
   if(selected.requiresChoice){pending.push({attackId:shot.id,type:'hitChart',choices:selected.choices});break;}
   ledger=selected.ledger;baseSection=selected.section;
  }
  const deferArmour=state=>queueStructureArmourLoss(state,{weapon,attackId:shot.id,targetHull,sourceHull:sh,incoming,relative:direction.relative,sideChoice:rolled.subVolleys?.[0]?.sideChoice??choice.sideChoice});
  let rolledDamage=shot.mode==='Pulse'?buildPulseDamage({weapon,ammoType:shot.ammoType??'basic',sourceProfile:sh,rateOfFireTurns:shot.rateOfFireTurns,targetNumber:shot.targetNumber,attackRoll:shot.roll,automaticHit:!!shot.collateralFor,volleyRoll:rolled.volleyRoll,pulseDamageDice:rolled.pulseDamageDice??null,shield:shot.pulseStack||targetHull?.regenerativeShields?null:shot.breakdown?.shield,adaptiveArmour:targetAdaptive,damageLoss:(shooter.private_state?.trial?.condition?.effects?.weapons?.[shot.mountId]?.damageLoss||0)+(scenario?.terrainType==='nebula'?1:0)}):rollVorchanDamage({committedShot:shot,libraryId:shooter.private_state?.trial?.libraryId||shooter.public_state?.libraryId,mountId:shot.mountId,chargeTurns:shot.chargeTurns??3,dice:rolled.damageDice,range:hexDistance(shooter,target),mode:shot.mode||'Standard',targetClass:target.kind==='fighter-flight'?'fighter':target.kind==='shuttle'?'shuttle':shadowPiercingClass(hullProfile(target.public_state?.libraryId)||{class:'heavy_combat'}),terrain:scenario?.terrainType??'clear-space',damageLoss:(modernShotModifiers(shot,shooter.private_state?.trial)?.damageLoss??(shooter.private_state?.trial?.condition?.effects?.weapons?.[shot.mountId]?.damageLoss||0))+(scenario?.terrainType==='nebula'&&weapon.id!=='mass-driver'?rolled.damageDice.length:0)});
  if(shot.pulseStack){
   const r=replayPulseAllocation({stack:shot.pulseStack,units:ships,states,damage:rolledDamage,assignments:rolled.pulseAssignments??[],shadowTendrils:rolled.pulseTendrils??{},playerId:shot.pulseStack.defenderId,turn,attackId:shot.id,weaponOrigin:weaponTechnologyOrigin(weapon,sh)});
   if(!r.complete){pending.push({attackId:shot.id,type:'pulse',actorId:r.pending.actorId,choices:r.pending.choices.map(x=>x.key),pulse:r.pending.index});break;}
   Object.assign(states,r.states);outcomes.push({attackId:shot.id,targetId:target.id,targetIds:shot.pulseStack.eligibleIds,damage:rolledDamage.damage,trace:r.trace});continue;
  }
  const a=target.private_state?.trial?.advancedSystems;
  if(targetHull?.regenerativeShields&&weapon.id!=='mass-driver'){
   const regen=applyRegenerativeAttack({state:states[target.id],hull:targetHull,damage:rolledDamage,relative:direction.relative,attackerKind:shooter.kind??'ship',range:hexDistance(shooter,target),weapon,faceChoice:choice.regenerativeFacing,incoming,hexFacings:regenerativeHexFacings(shooter,target,direction.relative)});
   states[target.id]=regen.state;rolledDamage=regen.damage;
    if(shot.mode==='Pulse')rolledDamage=shieldPulseRemainders(rolledDamage,shot.breakdown?.shield,weapon);
  }
  if(shot.mode==='Sustained')rolledDamage=sustainedDamage({weapon,trial:shooter.private_state.trial,mountId:shot.mountId,targetId:target.id,damage:rolledDamage,shield:shot.breakdown?.shield,adaptiveArmour:targetAdaptive});
  if(a&&shot.mode!=='Pulse'&&shot.mode!=='Sustained'){
   const h=hullProfile(shooter.public_state?.libraryId||shooter.private_state?.trial?.libraryId),mount=h.weaponMounts.find(m=>m.id===shot.mountId);
   const type=weaponTypeForRecord(weapon,shot.mode),weaponCategory=type.classes??type.id;
   Object.assign(rolledDamage,defensiveDamage({damage:rolledDamage.damage,shield:shot.breakdown?.shield,adaptiveArmour:a.adaptiveArmour,weaponCategory,triPhasic:weapon.shieldBypass==='tri-phasic'}));
  }
  if(a?.adaptiveArmour&&rolledDamage.damage>0)exposures.push({targetId:target.id,attackId:shot.id,weaponCategory:weaponTypeForRecord(weapon,shot.mode).classes??weaponTypeForRecord(weapon,shot.mode).id,damageBeforeArmour:rolledDamage.damage,...(rolledDamage.exposureTurn?{continuationId:JSON.stringify([shot.id,rolledDamage.exposureTurn])}:{})});
  if(weapon.id==='mass-driver'){
   const result=resolveMassDriverHit({shooter,target,state:states[target.id],dice:rolled.damageDice,resolvedDamage:rolledDamage.damage,turn,ledger,direction:incoming,sectionChoice:choice.sideChoice??undefined,diffuserJournal:rolled.diffuserJournal??[]});
   if(result.requiresChoice){pending.push({attackId:shot.id,type:result.choiceType==='baseSection'?'hitChart':result.choiceType,choices:result.choices??[]});break;}
   states[target.id]=result.state;ledger=result.ledger;outcomes.push({attackId:shot.id,targetId:target.id,damage:result.damage,shieldAbsorbed:rolledDamage.shieldAbsorbed??0,permanentAbsorbed:result.permanentAbsorbed??0,adaptiveAbsorbed:result.adaptiveAbsorbed??0,diffuserAbsorbed:result.diffuserAbsorbed??0,applied:result.applied,discarded:result.discarded,trace:result.trace,shipDestroyed:result.state.shipDestroyed});continue;
  }
  if(target.kind==='fighter-flight'){
   const flight=states[target.id],slots=fighterFlightStatus(flight).activeSlots;
   if(!slots.length){outcomes.push({attackId:shot.id,targetId:target.id,alreadyDestroyed:true});continue;}
   if(shot.slicerFighterSlot!==undefined&&!slots.includes(shot.slicerFighterSlot)){outcomes.push({attackId:shot.id,targetId:target.id,alreadyDestroyed:true});continue;}
   const slot=shot.slicerFighterSlot??(individualFighterEW(target)&&slots.length===1?slots[0]:choice.fighterSlot);
   if(!slots.includes(slot)){pending.push({attackId:shot.id,type:'fighterSlot',choices:slots});break;}
   if(rolledDamage.piercing)throw new RangeError('Piercing mode is not supported against fighters');
   const sourceProfile=shooter.kind==='fighter-flight'?fighterFlightData(shooter.flightType):hullProfile(shooter.public_state?.libraryId??shooter.private_state?.trial?.libraryId);
   const r=resolveFighterVolleys(flight,{slot,direction:incoming,volleys:[rolledDamage.damage],plasma:rolledDamage.plasma,matter:rolledDamage.matter,ignorePermanentArmour:rolledDamage.ignorePermanentArmour===true,armourErosion:rolledDamage.plasmaStream,shock:rolledDamage.shock===true,turn,weaponCategory:rolledDamage.weaponCategory??null,weaponOrigin:weaponTechnologyOrigin(weapon,sourceProfile),attackId:shot.id,shadowTendrilChoices:Object.hasOwn(rolled,'shadowFighterTendril')?[fighterTendrilChoice(rolled.shadowFighterTendril)]:null,shieldStrength:['Pulse','Sustained'].includes(shot.mode)?0:(shot.breakdown?.shield?.absorptionDisabled?0:shot.breakdown?.shield?.strength??0)});
   states[target.id]=r.flight;outcomes.push({attackId:shot.id,targetId:target.id,damage:rolledDamage.damage,trace:r.results,shipDestroyed:r.status.eliminated});continue;
  }
  if(target.kind==='shuttle'){const r=applyShuttleVolleys(target,states[target.id],rolledDamage);states[target.id]=r.state;outcomes.push({attackId:shot.id,targetId:target.id,damage:rolledDamage.damage,trace:r.trace,shipDestroyed:r.state.shipDestroyed});continue;}
  if((rolledDamage.raking||rolledDamage.piercing||rolledDamage.pulse)&&target.kind!=='shuttle'){
   let state=states[target.id];const trace=[];
   if(rolledDamage.damage===0){states[target.id]=deferArmour(state);outcomes.push({attackId:shot.id,targetId:target.id,damage:0,trace,shipDestroyed:false,...(shot.mode==='Sustained'?{advancedDamage:rolledDamage}:{})});continue;}
   const plan=beamPlan(rolledDamage,target.public_state.libraryId,incoming,baseSection??rolled.piercingSide,rolled.piercingExtras||[],rolled.baseOpposite),armourPaid=[...(rolledDamage.previousArmourPaid??[])];
   if(!Array.isArray(rolled.subVolleys)||rolled.subVolleys.length>plan.length)throw new RangeError('Recorded plasma stream sub-volleys required');
   for(let i=0;i<rolled.subVolleys.length&&!state.shipDestroyed;i++){
    const v=rolled.subVolleys[i],linkedLocation=rolledDamage.pulse?baseCalledSystemLocation(targetHull,state,shot.calledShot,surpriseAdvantage(shooter,target,turn)):null;
    let selectedSection=baseCalledSection(targetHull,state,shot.calledShot)??baseSection;
    if(isStarbase(targetHull)&&shot.calledShot?.section==='primary'&&!selectedSection){
     const selected=chooseBaseSection({hull:targetHull,bearing:direction.relative,attackerId:shooter.id,targetId:target.id,turn,ledger,selection:v.sideChoice??undefined,allowDifferentBearing:true});
     if(selected.requiresChoice)throw new RangeError('Missing normal section choice after primary called weapon destroyed');
     selectedSection=selected.section;ledger=selected.ledger;
    }
    if(linkedLocation&&(v.locationRoll!==undefined||v.primaryRoll!==undefined||v.systemChoice!==linkedLocation.systemId))throw new RangeError('Invalid called pulse location journal');
    if(shot.calledShot&&rolledDamage.pulse&&!linkedLocation&&!Number.isInteger(v.locationRoll))throw new RangeError('Missing random location for destroyed called pulse system');
    const result=applyBeamPart({state,attacker:shooter,target,turn,damage:rolledDamage,part:plan[i],location:selectedSection&&!rolledDamage.piercing?{...v,sideChoice:selectedSection}:v,incoming,armourPaid,linkedLocation,turn});
    if(result.requiresChoice)throw new RangeError('Incomplete recorded raking choice');state=result.state;trace.push(...result.trace);armourPaid.push(...result.trace.map(t=>t.systemId));
   }
   if(!state.shipDestroyed&&rolled.subVolleys.length!==plan.length)throw new RangeError('Incomplete plasma stream journal');
   states[target.id]=deferArmour(state);outcomes.push({attackId:shot.id,targetId:target.id,damage:rolledDamage.damage,trace,shipDestroyed:state.shipDestroyed,...(shot.mode==='Sustained'?{advancedDamage:rolledDamage}:{})});continue;
  }
  const side=['port','starboard'].includes(incoming);
  const relative=direction.relative;
  const automaticSide=!isStarbase(targetHull)&&side&&!targetHull?.hitCharts?.[incoming]&&Math.abs(relative-90)>1e-8&&Math.abs(relative-270)>1e-8?(relative<90||relative>270?'forward':'aft'):null;
  const sideChoice=calledSection??baseSection??(automaticSide||choice.sideChoice||null);
  const location=rolled.primaryRoll;
  const eligibleSystemIds=side&&hullProfile(target.public_state?.libraryId||target.private_state?.trial?.libraryId)?.hitCharts.primary.find(([min,max])=>location>=min&&location<=max)?.[2]==='side_thrust'?[incoming==='port'?'port_thrust':'starboard_thrust']:null;
  const result=applyVorchanStandardVolley({attacker:shooter,target,state:states[target.id],turn,shadowReroll:rolled.shadowReroll??null,diffuserJournal:rolled.diffuserJournal??[],damage:rolledDamage.damage,adaptiveArmour:rolledDamage.adaptiveArmour??0,plasma:rolledDamage.plasma,matter:rolledDamage.matter,plasmaStream:rolledDamage.plasmaStream,ignorePermanentArmour:rolledDamage.ignorePermanentArmour===true,weaponCategory:rolledDamage.weaponCategory,weaponOrigin:rolledDamage.weaponOrigin??weaponTechnologyOrigin(weapon,sh),ionicProfile:weapon.confederationIonicProfile,shock:rolledDamage.shock===true,incoming,locationRoll:rolled.locationRoll,primaryRoll:rolled.primaryRoll,sideChoice,systemChoice:choice.systemChoice??null,linkedLocation:baseCalledSystemLocation(targetHull,states[target.id],shot.calledShot,surpriseAdvantage(shooter,target,turn)),eligibleSystemIds});
  if(result.requiresChoice){pending.push({attackId:shot.id,type:result.choiceType,choices:result.choices||[]});break}
  states[target.id]=result.state;
  outcomes.push({attackId:shot.id,targetId:target.id,damage:rolledDamage.damage,hit:result.hit,trace:result.trace,shipDestroyed:result.state.shipDestroyed});
 }
 return {simultaneousTier:'ship',states,outcomes,pending,exposures,...(cssActive&&!cssTrackReplay?{cssStates,cssPublicOutcomes,cssPrivateOutcomes}:{}),baseSectionLedger:ledger,...(epEffects.length?{epEffects}:{}),complete:pending.length===0&&attacks.every(a=>a.blockers?.length===0),criticalChecksDeferred:true};
}
