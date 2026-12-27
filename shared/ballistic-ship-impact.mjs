import {regenerativeGeometryChoices,regenerativeFacing,regenerativeHexFacings} from './regenerative-combat.mjs';
import {advancedEMImmune} from './advanced-armour.mjs';
import {resolveEmMissileImpact} from './permanent-power-loss.mjs';
import {fixedSystemPower,shockReactorCapacityForHull} from './advanced-ship-state.mjs';
import {VORCHAN_LIBRARY_RECORD} from './vorchan-trial-library.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {enhancedSensorDefensiveEW} from './advanced-sensors.mjs';
import {automaticBallisticCount} from './first-one-supplementary.mjs';
import {phaseDefenceModifier} from './shadow-phasing.mjs';
import {apparentAdaptiveArmour,recordCSSAdaptiveExposures} from './chameleon-defences.mjs';
import {isStarbase,baseBearingSections,chooseBaseSection} from './starbase-rules.mjs';
import {harmAttackModifier,piercingMissileEligibility} from './ship-missile-technology.mjs';
import {cssOf,chameleonCombatTarget} from './chameleon-combat.mjs';
import {chameleonDisguised,commitApparentDamage} from './chameleon-sensors.mjs';
import {lightTorpedoSalvo,lightTorpedoGuidance} from './fighter-ballistic.mjs';
import {havocLockOn} from './marine-mission-effects.mjs';
import {crewDefence} from './crew-rules.mjs';
import {ballisticGuidance} from './ballistic-craft-impact.mjs';
// Impact targeting and standard damage adapter, deliberately independent of the
// ordinary ship-fire engine. All positions, EW and defensive choices are server-owned.
import {BALLISTIC_TORPEDO,ballisticImpact,ballisticInterception,rollBallisticShipSalvo,rollBallisticDamage,saturationHits} from './ballistic-weapons.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,resolveShipCritical} from './ship-condition.mjs';
import {facingDirections,targetFireControlIndex,enormousBlockingHexes} from './weapon-targeting.mjs';
import {elintAttackEffects} from './elint.mjs';
import {shieldSelectionForAttack,defensiveDamage,jammerBlocksLink,interceptorWebForAttack,sensorBypasses,sensorProfile} from './advanced-defences.mjs';
import {stealthDefenceModifier} from './stealth-coating.mjs';
import {applyVorchanStandardVolley,vorchanHitToken} from './vorchan-damage.mjs';
import {rollDice} from './dice.mjs';
import {applyRegenerativeFromGeometry} from './regenerative-combat.mjs';
const fail=m=>{throw new RangeError(m);};
import {ballisticSalvoProfile,ballisticWeaponOrigin,isExplosiveMineSalvo} from './ballistic-profiles.mjs';
const profile=ballisticSalvoProfile;
export function ballisticOriginSource(salvo,source,target,lastHexEntry={}){
 const origin={...source,...salvo.origin,id:JSON.stringify(['ballistic-origin',salvo.sourceId,salvo.mountId]),sameHexPrevious:{}};
 if(target.q===origin.q&&target.r===origin.r){
  const last=lastHexEntry[target.id];
  if(last&&(last.q!==origin.q||last.r!==origin.r))origin.sameHexPrevious[target.id]={shooter:salvo.origin,target:last};
  else if(salvo.targetAtLaunch&&(salvo.targetAtLaunch.q!==origin.q||salvo.targetAtLaunch.r!==origin.r))origin.sameHexPrevious[target.id]={shooter:salvo.origin,target:salvo.targetAtLaunch};
  else if(salvo.launchApproach)origin.sameHexPrevious[target.id]=salvo.launchApproach;
 }
 return origin;
}
export function ballisticShipPreview({salvo,source,target,units,turn,initial=units,disruptions=[],lastHexEntry={},direction,shieldId,intercepts=[],fighterModifier=0,firstOneRules={}}){
 if(!source||source.id!==salvo.sourceId||!target||target.id!==salvo.targetId)fail('Invalid ballistic impact identity');
 if(target.kind==='fighter-flight'||target.kind==='shuttle'||target.kind==='combat-flyer')fail('Small craft require the ballistic flight adapter');
 const th=hullProfile(target.public_state?.libraryId??target.private_state?.trial?.libraryId);
 if(!th)fail('Missing target SCS');
 const impact=ballisticImpact(salvo,{...target,destroyed:effectiveCondition(target.private_state.trial,turn).shipDestroyed},profile(salvo));
 if(!impact.eligible)return {ready:true,automaticMiss:true,impact,salvoId:salvo.id};
 const origin=ballisticOriginSource(salvo,source,target,lastHexEntry);
 const incoming=facingDirections(origin,target,{sameHexPrevious:origin.sameHexPrevious[target.id]});
 const selected=incoming.requiresChoice?(incoming.choices?.includes(direction)?direction:null):incoming.direction;
 if(!selected)return {ready:false,impact,incoming,origin,reason:'Defender must choose a verified incoming direction'};
 if(isExplosiveMineSalvo(salvo)){
  const baseDefence=crewDefence(th,target)[selected]+phaseDefenceModifier(target,turn,true),ew=elintAttackEffects({shooter:source,target,units,initial,disruptions,baseDefence,turn});
  const shield=shieldSelectionForAttack({attacker:origin,target,turn,selectedId:shieldId,range:impact.distance});
  if(shield.requiresChoice)return {ready:false,impact,incoming,origin,direction:selected,shieldChoices:shield.choices,reason:'Defender must choose covering shield'};
  const interception=ballisticInterception(intercepts),breakdown={baseDefence,accuracy:profile(salvo).missileAttackBonus,defensiveEW:-(target.private_state.trial.ewAllocation?.defensive??0),elintDefensive:-ew.defensive,shield:-(shield.shield?.strength??0),interceptorWeb:interceptorWebForAttack({attacker:origin,target,turn})??0,interception:interception.total+fighterModifier};
  return {ready:true,impact,origin,targetGeometry:{id:target.id,q:target.q,r:target.r,facing:target.facing,public_state:{rolled:target.private_state?.trial?.movement?.state?.rolled??target.public_state?.rolled??false}},incoming,direction:selected,shield:shield.shield,targetNumber:Object.values(breakdown).reduce((a,b)=>a+b,0),breakdown,interception,defenderId:target.owner_id};
 }
 const light=lightTorpedoSalvo(salvo),missile=profile(salvo).missileAttackBonus??0,guide=light?lightTorpedoGuidance(source,target,turn,{blockingHexes:enormousBlockingHexes(units)}):0,guidance=light?guide>0:ballisticGuidance(source,target,turn,units),baseDefence=crewDefence(th,target)[selected]+phaseDefenceModifier(target,turn,true),fireControl=!light&&guidance?profile(salvo).fireControl[targetFireControlIndex(th.class)]:0;
 const ew=elintAttackEffects({shooter:source,target,units,initial,disruptions,baseDefence});
 if(!piercingMissileEligibility(salvo,ew.ownOffensive))return {ready:true,automaticMiss:true,impact,salvoId:salvo.id,reason:'Piercing requires 4 offensive EW'};
 const allocatedDEW=target.private_state.trial.ewAllocation?.defensive??0;
 // Fighter-launched ballistics already face ordinary ship DEW; only ships get the optional 50% uplift.
 const defensiveEW=source.kind==='fighter-flight'||source.kind==='combat-flyer'||light?allocatedDEW:enhancedSensorDefensiveEW({attackerProfile:sensorProfile(source),targetProfile:th,defensiveEW:allocatedDEW,enhancedShipDefence:firstOneRules.enhancedShipDefence===true});
 const condition=light?{fireModifier:0}:effectiveCondition(source.private_state.trial,turn);
 const stealth=stealthDefenceModifier({stealth:!sensorBypasses(source,target)&&th.specialRules?.stealth===true,lockedOn:guidance&&(light||ew.ownOffensive>0)&&!jammerBlocksLink(source,target,turn)});
 const shield=shieldSelectionForAttack({attacker:origin,target,turn,selectedId:shieldId,range:impact.distance});
 if(shield.requiresChoice)return {ready:false,impact,incoming,origin,direction:selected,shieldChoices:shield.choices,reason:'Defender must choose covering shield'};
 const interception=ballisticInterception(intercepts);
 const interceptorWeb=interceptorWebForAttack({attacker:origin,target,turn});
 const breakdown={baseDefence,...(salvo.missileType==='P'?{piercing:-4}:{}),...(salvo.missileType==='X'?{harmLock: harmAttackModifier(salvo,target,turn)}:{}),...(interceptorWeb?{interceptorWeb}:{}),...(!missile&&havocLockOn(target,turn,guidance&&ew.ownOffensive>0&&!jammerBlocksLink(source,target,turn))?{havocBonus:havocLockOn(target,turn,true)}:{}),fireControl,...(missile?{missileOffensive:missile}:{}),offensiveEW:light?guide:!missile&&guidance?ew.ownOffensive:0,defensiveEW:-defensiveEW,elintOffensive:!missile&&!light&&guidance?ew.offensive:0,elintDefensive:-ew.defensive,condition:guidance?condition.fireModifier:0,stealth,shield:-(shield.shield?.strength??0),interception:interception.total+fighterModifier};
 const targetNumber=Object.values(breakdown).reduce((a,b)=>a+b,0);
 return {ready:true,impact,origin,targetGeometry:{id:target.id,q:target.q,r:target.r,facing:target.facing,public_state:{rolled:target.private_state?.trial?.movement?.state?.rolled??target.public_state?.rolled??false}},incoming,direction:selected,shield:shield.shield,targetNumber,breakdown,interception,defenderId:target.owner_id};
}
export function prepareBallisticShipAttack(args,die){
 if(chameleonDisguised(cssOf(args.target)))fail('CSS ballistic attack requires private dual-salvo adjudication');
 const preview=ballisticShipPreview(args),salvo=args.salvo;
 if(!preview.ready)fail(preview.reason);
 if(preview.automaticMiss)return {salvo,preview,result:{roll:null,hits:0},volleys:[]};
 const intercepted=automaticBallisticCount(salvo.count,args.intercepts??[]);
 if(intercepted===salvo.count)return {salvo,preview,result:{roll:null,hits:0,automaticallyIntercepted:true,automaticInterceptionCount:intercepted},volleys:[]};
 const result=rollBallisticShipSalvo({salvo:{...salvo,count:salvo.count-intercepted},target:args.target,targetNumber:preview.targetNumber,profile:profile(salvo),die});
 if(intercepted)result.automaticInterceptionCount=intercepted;
 return {salvo,preview,result,volleys:[],...(surpriseAdvantage(args.source,args.target,args.turn)?{campaignSurprise:true}:{})};
}
// Use the same salvo roll and the existing saturation table on each signature.
export function compareBallisticShipCSS(args,roll){
 const {target,salvo}=args;
 if(!chameleonDisguised(cssOf(target))||!Number.isInteger(roll)||roll<1||roll>20)fail('Invalid CSS ballistic comparison');
 const actual=ballisticShipPreview(args);
 const apparentArgs={...args,target:chameleonCombatTarget(target),shieldId:null};
 let apparent=ballisticShipPreview(apparentArgs);
 // Use the existing strongest-covering-shield research policy for a false overlap;
 // never copy the real defender's shield ID into the simulated hull.
 if(!apparent.ready&&apparent.shieldChoices?.length){const best=[...apparent.shieldChoices].sort((a,b)=>b.strength-a.strength||Number(a.absorptionDisabled)-Number(b.absorptionDisabled)||a.id.localeCompare(b.id))[0];apparent=ballisticShipPreview({...apparentArgs,shieldId:best.id});}
 if(!actual.ready||!apparent.ready)fail('Both CSS ballistic previews must be ready');
 const result=p=>({roll:p.automaticMiss?null:roll,hits:p.automaticMiss?0:saturationHits({count:salvo.count,targetNumber:p.targetNumber,roll,step:profile(salvo).saturationStep})});
 return {actual:{salvo,preview:actual,result:result(actual),volleys:[]},apparent:{salvo,preview:apparent,result:result(apparent),volleys:[]}};
}
// Reuse the existing ballistic impact reducer, but require pre-recorded dice
// on both tracks. If the reducer needs more dice it pauses instead of rolling
// publicly; caller must provide a private journal and retry from the snapshot.
export function replayBallisticShipCSS({target,comparison,realDamage,publicVolleys=[],privateVolleys=[],publicChoices={},privateChoices={},turn}){
 const css=cssOf(target);if(!chameleonDisguised(css))fail('No active CSS disguise');
 const replay=(attack,state,volleys,choices,adaptiveArmour)=>{
  if(!state.shipDestroyed&&(volleys.length!==attack.result.hits||volleys.some(v=>!Number.isInteger(v.locationRoll)||v.locationRoll<1||v.locationRoll>20||!Number.isInteger(v.damage)||v.damage<0)))return {complete:false,pending:{type:'volley-dice',required:attack.result.hits,recorded:volleys.length}};
  const missing=()=>{const e=new Error('CSS journal requires additional dice');e.code='CSS_MISSING_DICE';throw e;};
  try{return advanceBallisticShipAttack({...attack,volleys},state,{die:missing,choices,adaptiveArmour,turn});}
  catch(e){if(e.code==='CSS_MISSING_DICE')return {complete:false,pending:{type:'additional-dice'}};throw e;}
 };
 const apparent=replay(comparison.apparent,css.apparentDamage,publicVolleys,publicChoices,apparentAdaptiveArmour(css));
 if(!apparent.complete)return {complete:false,publicPending:apparent.pending};
 const actual=replay(comparison.actual,realDamage,privateVolleys,privateChoices,target.private_state.trial.advancedSystems?.adaptiveArmour??null);
 if(!actual.complete)return {complete:false,privatePending:actual.pending};
 return {complete:true,css:recordCSSAdaptiveExposures(commitApparentDamage(css,apparent.state),apparent.exposures,turn),realDamage:actual.state,publicResult:{hits:comparison.apparent.result.hits,trace:apparent.trace},privateResult:{hits:comparison.actual.result.hits,trace:actual.trace,exposures:actual.exposures}};
}
// Generate only the dice required for each actual hit. As with the shared
// guided damage engine, retain dice if the defender must choose a section or system.
export function advanceBallisticShipAttack(attack,state,{die,choices={},adaptiveArmour=null,baseSection=null,baseSectionLedger={},turn=attack.salvo.turn??1,standardDamageCategory='ballistic',standardDamageOrigin=null,locationLabel='Ballistic',targetTrial=null}={}){
 const a=structuredClone(attack),s=a.salvo,p=a.preview,actorId=s.ownerId;
 // HARM is a non-damaging sensor effect; never roll a hit location.
 if(['X','C'].includes(s.missileType))return {attack:a,state:structuredClone(state),trace:[],exposures:[],complete:true,pending:null};
 let current=structuredClone(state),criticalTrial=targetTrial?structuredClone(targetTrial):null;
 const trace=[],exposures=[];let ledger=structuredClone(baseSectionLedger);
 const context={actorId,unitId:s.sourceId,targetId:s.targetId,attackId:s.id};
 for(let i=0;i<a.result.hits&&!current.shipDestroyed;i++){
  const c=choices[i]??{},isEm=s.weaponId==='confederation-em-missile';
  let emFace=null;
  if(isEm){
   const targetHull=hullProfile(current.libraryId??VORCHAN_LIBRARY_RECORD.id);
   if(advancedEMImmune(targetHull,sensorProfile(p.origin),{technologyOrigin:ballisticWeaponOrigin(s,sensorProfile(p.origin))})){trace.push({hitIndex:i+1,kind:'em-immune'});continue;}
   if(p.shield?.strength>0&&!p.shield.absorptionDisabled){trace.push({hitIndex:i+1,kind:'shielded'});continue;}
   if(current.regenerativeShields){
    const facingChoices=regenerativeGeometryChoices({hull:targetHull,attacker:p.origin,target:p.targetGeometry,attackerKind:'ballistic',choice:c.regenerativeFacing,incoming:p.direction});
    if(facingChoices)return {attack:a,state:current,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:'regenerative',choices:facingChoices},baseSectionLedger:ledger};
    emFace=regenerativeFacing(p.incoming.relative,c.regenerativeFacing,targetHull.id==='federation-constellation-v4-2e-st'||targetHull.id==='custom-test:federation-constellation'?{incoming:p.direction,hexFacings:regenerativeHexFacings(p.origin,p.targetGeometry,p.incoming.relative)}:undefined);
   }
   const protectedHit=resolveEmMissileImpact({condition:{damage:current}},{hull:targetHull,turn,shield:p.shield,regenerativeFacing:emFace,protectionOnly:true});
   if(protectedHit.effect.kind==='shielded'){trace.push({hitIndex:i+1,...protectedHit.effect});continue;}
  }
  let v=a.volleys[i];if(!v){
   const rolled=rollBallisticDamage({salvo:s,hitIndex:i+1,die,damageLoss:s.damageLoss??0,surprise:a.campaignSurprise===true,targetNumber:p.targetNumber,attackRoll:a.result.roll});
   const [locationRoll]=rollDice(die,20,1,{...context,label:locationLabel+' Hit Location',hitIndex:i+1});
   v=a.volleys[i]={...rolled,locationRoll,primaryRoll:null};
  }
  const side=['port','starboard'].includes(p.direction),relative=p.incoming.relative;
  const targetHull=hullProfile(current.libraryId),automaticSide=!isStarbase(targetHull)&&side&&!targetHull?.hitCharts?.[p.direction]&&Number.isFinite(relative)&&Math.abs(relative-90)>1e-8&&Math.abs(relative-270)>1e-8?(relative<90||relative>270?'forward':'aft'):null;
  let sideChoice=automaticSide??c.sideChoice??null;
  if(isStarbase(targetHull)){
   const sections=baseBearingSections(targetHull,relative),saved=a.baseSection??(sections.includes(baseSection)?baseSection:null);
   if(saved&&c.sideChoice&&c.sideChoice!==saved)fail('All hits from the same ballistic attack must use its selected base section');
   const picked=chooseBaseSection({hull:targetHull,bearing:relative,attackerId:s.sourceId,targetId:s.targetId,turn,ledger,selection:saved??c.sideChoice??undefined,allowDifferentBearing:true});
   sideChoice=picked.section??null;
   if(picked.requiresChoice)return {attack:a,state:current,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:'hitChart',choices:picked.choices},baseSectionLedger:ledger};
   if(!sections.includes(sideChoice))fail('Ballistic shot cannot hit a non-facing base section');
   a.baseSection=sideChoice;ledger=picked.ledger;
  }
  const h=vorchanHitToken({incoming:p.direction,locationRoll:v.locationRoll,primaryRoll:v.primaryRoll,sideChoice,libraryId:current.libraryId,baseBearing:relative,shadowReroll:v.shadowReroll??null});
  if(h.choiceType==='shadowReroll'&&v.shadowReroll==null)[v.shadowReroll]=rollDice(die,20,1,{...context,label:locationLabel+' Shadow Pilot Hit Location',hitIndex:i+1});
  if(h.choiceType==='primaryRoll'||!h.requiresChoice&&current.sectionsLost?.includes(h.section)){
   if(v.primaryRoll===null)[v.primaryRoll]=rollDice(die,20,1,{...context,label:locationLabel+' Primary Hit Location',hitIndex:i+1});
  }
  if(isEm){
   const hit=applyVorchanStandardVolley({attacker:p.origin,target:p.targetGeometry,state:current,turn,damage:0,incoming:p.direction,locationRoll:v.locationRoll,primaryRoll:v.primaryRoll,sideChoice,systemChoice:c.systemChoice??null});
   if(hit.requiresChoice)return {attack:a,state:current,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:hit.choiceType,choices:hit.choices},baseSectionLedger:ledger};
   const targetHull=hullProfile(current.libraryId??VORCHAN_LIBRARY_RECORD.id),section=hit.hit.section,id=hit.hit.systemId??targetHull.scs.systems.find(x=>x.kind==='structure'&&x.section===section)?.id??targetHull.scs.systems.find(x=>x.kind==='structure'&&x.section==='primary')?.id,system=targetHull.scs.systems.find(x=>x.id===id);
   if(system?.kind==='structure'&&v.structureRoll==null)[v.structureRoll]=rollDice(die,10,1,{...context,label:'EM Missile Power Loss',hitIndex:i+1});
   const result=resolveEmMissileImpact({condition:{damage:current}},{hull:targetHull,turn,regenerativeFacing:emFace,systemId:id,systemPower:fixedSystemPower(targetHull),structureRoll:v.structureRoll,capacity:system?.kind==='structure'?shockReactorCapacityForHull(targetHull):null});
   current=result.trial.condition.damage;trace.push({hitIndex:i+1,...result.effect});continue;
  }
  const facingChoices=regenerativeGeometryChoices({hull:hullProfile(current.libraryId),attacker:p.origin,target:p.targetGeometry,attackerKind:'ballistic',choice:c.regenerativeFacing,incoming:p.direction});
  if(facingChoices)return {attack:a,state:current,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:'regenerative',choices:facingChoices},baseSectionLedger:ledger};
  const regen=applyRegenerativeFromGeometry({state:current,hull:hullProfile(current.libraryId),damage:{damage:v.damage},attacker:p.origin,target:p.targetGeometry,attackerKind:'ballistic',faceChoice:c.regenerativeFacing,incoming:p.direction});
  current=regen.state;
  const defence=defensiveDamage({damage:regen.damage.damage,shield:p.shield,adaptiveArmour,weaponCategory:standardDamageCategory});
  const r=applyVorchanStandardVolley({attacker:p.origin,target:p.targetGeometry,state:current,turn,attackerId:s.sourceId,shadowReroll:v.shadowReroll??null,diffuserJournal:c.diffuserJournal??[],damage:defence.damage,adaptiveArmour:defence.adaptiveArmour,weaponCategory:standardDamageCategory,weaponOrigin:standardDamageOrigin??ballisticWeaponOrigin(s,sensorProfile(p.origin)),ionicProfile:standardDamageCategory==='ballistic'?profile(s).confederationIonicProfile:undefined,incoming:p.direction,locationRoll:v.locationRoll,primaryRoll:v.primaryRoll,sideChoice,systemChoice:c.systemChoice??null});
  if(r.requiresChoice)return {attack:a,state:current,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:r.choiceType,choices:r.choices,...(r.diffuserPending?{diffuserPending:r.diffuserPending}:{})},baseSectionLedger:ledger};
  current=r.state;trace.push(...r.trace);
  if(s.weaponId==='confederation-ionic-rocket-pod'&&defence.damage>0&&r.hit?.systemId){
   const targetHull=hullProfile(current.libraryId??VORCHAN_LIBRARY_RECORD.id),system=targetHull.scs.systems.find(x=>x.id===r.hit.systemId);
   if(system&&system.kind!=='structure'){
    if(!criticalTrial)fail('Ionic rocket critical requires the target trial');
    criticalTrial.condition.damage=current;
    v.rocketCriticalDice??=rollDice(die,10,2,{...context,label:'Ionic Rocket Critical',hitIndex:i+1});
    const roll=v.rocketCriticalDice[0]+v.rocketCriticalDice[1],check={systemId:system.id,kind:'ionic-rocket'};
    let critical=resolveShipCritical(criticalTrial,turn,check,roll,v.rocketSecondaryRoll??null);
    if(critical.requiresSecondary&&v.rocketSecondaryRoll==null){[v.rocketSecondaryRoll]=rollDice(die,20,1,{...context,label:'Ionic Rocket Secondary Critical',hitIndex:i+1});critical=resolveShipCritical(criticalTrial,turn,check,roll,v.rocketSecondaryRoll);}
    if(critical.diffuserPending){
     const selected=c.rocketDiffusers??[],remaining=critical.diffuserPending.choices.filter(id=>!selected.includes(id));
     if(selected.length<critical.diffuserPending.required)return {attack:a,state:current,targetTrial:criticalTrial,trace,exposures,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:'rocketDiffuser',choices:remaining},baseSectionLedger:ledger};
     critical=resolveShipCritical(criticalTrial,turn,check,roll,v.rocketSecondaryRoll??null,selected);
    }
    criticalTrial=critical.trial;current=criticalTrial.condition.damage;trace.push({...critical.result,kind:'ionic-rocket-critical',dice:v.rocketCriticalDice});
   }
  }
  if(defence.damage>0)exposures.push({attackId:JSON.stringify([s.id,i]),targetId:s.targetId,weaponCategory:standardDamageCategory,damageBeforeArmour:defence.damage});
 }
 return {attack:a,state:current,...(criticalTrial?{targetTrial:criticalTrial}:{}),trace,exposures,complete:true,pending:null,baseSectionLedger:ledger};
}
