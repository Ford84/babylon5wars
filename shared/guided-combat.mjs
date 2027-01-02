import {hasConfederationRules,isFighterAttack} from './confederation-rules.mjs';
import {rollDice,rollDie} from './dice.mjs';
import {drawFirePlayerOrder,fireSequenceComparator} from './fire-player-order.mjs';
import {resolveMassDriverHit} from './mass-driver-combat.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {fighterTendrilChoice} from './shadow-fighter-bombs.mjs';
import {primaryOnlyShadow} from './specialist-combat-state.mjs';
import {individualFighterEW} from './elint.mjs';
import {modernShotCard,modernShotModifiers} from './vorlon-modern-weapons.mjs';
import {isStarbase,chooseBaseSection,basePiercingSections,systemDamageCapacity,baseCalledSystemLocation,baseCalledSection} from './starbase-rules.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {lcvFacingHitCandidates} from './lcv-hit-geometry.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
import {isBurstBeam,replayBurstBeamHit} from './burst-beam-resolution.mjs';
import {flashDamage,replayFlashAttack} from './flash-damage.mjs';
import {electroPulseCandidates,electroPulseCriticalCount,replayElectroPulseHit,electroPulseWeaponOrigin} from './electro-pulse-resolution.mjs';
import {shipFireQueue} from './pod-collateral.mjs';
import {replayPulseAllocation} from './pulse-allocation.mjs';
import {isPulseCraft} from './small-craft-pulse.mjs';
import {shipDamageDice} from './ship-damage-dice.mjs';
import {shuttleDamageState,applyShuttleVolleys} from './flyer-shuttle.mjs';
import {buildPulseDamage,sustainedDamage,advancedFireReadiness,verifiedSustainedConditions} from './advanced-fire-resolution.mjs';
import {defensiveDamage} from './advanced-defences.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {shipModeOrNull} from './weapon-modes.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {darkMatterPublicAttack} from './dark-matter-battle.mjs';
import {weaponRecord} from './weapon-catalog.mjs';
import {beamPlan,piercingSections,applyBeamPart} from './beam-damage.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {resolveVorchanShipFire,attackId} from './weapon-resolution.mjs';
import {offensiveMisfire} from './unreliable-systems.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {shieldPulseRemainders,applyRegenerativeAttack,regenerativeFacingChoices} from './regenerative-combat.mjs';
import {hexDistance} from './phases.mjs';
import {CENTAURI_HIT_CHARTS,hitLocation,fighterFlightStatus,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {damageSystemCandidates,vorchanDamageProfile,rollVorchanDamage,applyVorchanStandardVolley} from './vorchan-damage.mjs';
import {hullProfile,hullSystems,hullWeapon} from './vorchar.mjs';
const fail=m=>{throw new RangeError(m);};
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const owner=(s,id)=>s.fireSnapshot.find(x=>x.id===id).owner_id;
const diceFor=s=>s.dice.find(d=>d.attackId===s.resolution.attack.id);
const emit=(s)=>{const r=s.resolution,a=r.attack,d=diceFor(s),source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId);record(s,'weapons_fired',{attacks:[{...darkMatterPublicAttack(a),from:{q:source.q,r:source.r},to:a.darkMatterBlind?{...a.aimHex}:{q:target.q,r:target.r},effect:['Raking','Piercing','Sustained'].includes(a.mode)?'beam':hullWeapon(source.public_state.libraryId,a.mountId)?.class==='Plasma'?'plasma':'pulse',damageDice:d.damageDice,damageResult:r.damage,damage:r.damage?.damage??null,damageDiscarded:!!r.skipDamage}]});};
function nextAttack(s){
 const r=s.resolution;r.index++;
 if(r.index>=r.queue.length){record(s,'combat_dice',{rolls:s.dice});s.resolution=null;s.damageRolled=true;return true;}
 const shot=r.queue[r.index];
 Object.assign(r,{stage:'attack_roll',actorId:owner(s,shot.shipId),attack:{...shot,id:attackId(shot)},incoming:null,sideChoice:null,chart:null,token:null,candidates:[],selected:null,damage:null,trace:[],locationResults:[],raking:false,rakeIndex:0,rakeTrace:[],subVolleys:[],beamPlan:null,armourPaid:[],piercingExtras:[],awaitingPlan:false,awaitingBaseOpposite:false,baseOpposite:undefined,pulseBase:null,pulseChoices:[],pulsePending:null,burstPending:null,burstEffect:null,flashPending:null,flashBase:null,flashLastRoll:null,diffuserPending:null,skipDamage:shot.mode!=='Flash'&&!(shot.mode==='Pulse'&&isPulseCraft(s.fireSnapshot.find(x=>x.id===shot.targetId)))&&(!!r.states[shot.targetId].shipDestroyed||(r.states[shot.targetId].fighters&&(!fighterFlightStatus(r.states[shot.targetId]).activeCount||(shot.slicerFighterSlot!==undefined&&!fighterFlightStatus(r.states[shot.targetId]).activeSlots.includes(shot.slicerFighterSlot)))))});
 const d={attackId:r.attack.id,playerId:r.actorId,damageDice:[]};s.dice.push(d);
 if(!r.skipDamage&&shot.mode==='Special'&&!isBurstBeam(hullWeapon(s.fireSnapshot.find(x=>x.id===shot.shipId).public_state?.libraryId,shot.mountId))){
  const target=s.fireSnapshot.find(x=>x.id===shot.targetId),slots=electroPulseCandidates(target,r.states[target.id],r.epEffects??[],electroPulseWeaponOrigin(s.fireSnapshot.find(x=>x.id===shot.shipId),shot));
  if(!slots.length){d.epSkipped=true;r.skipDamage=true;}else if(target.kind==='fighter-flight'){r.stage='ep_choice';r.candidates=slots;}
  r.epEffect=null;
 }
 return false;
}
export function beginGuidedCombat(s,ships,die=rollDie){
 const shots=shipFireQueue(s.declarations,ships);
 const queue=shots.map(x=>({...x,id:attackId(x)}));
 if(!queue.length)return false;
 s.autoDestroyedAttacks=[];s.firePlayerOrder=drawFirePlayerOrder(queue,ships,die);queue.sort(fireSequenceComparator(s.firePlayerOrder,ships));
 record(s,'fire_player_order',{playerIds:s.firePlayerOrder});
 s.baseSectionInitial=structuredClone(s.baseSectionChoices??{});s.combatStarted=true;s.fireSnapshot=structuredClone(ships);s.dice=[];s.choices={};s.pending=[];s.attacks=[];
 s.resolution={queue,index:-1,epEffects:[],states:Object.fromEntries(ships.map(x=>[x.id,structuredClone(x.kind==='fighter-flight'?x:x.kind==='shuttle'?shuttleDamageState(x):x.private_state.trial.condition.damage)]))};nextAttack(s);return true;
}
// Use the same defender-selected facing section across every ordinary attack
// and volley by one attacking unit this turn, including a subsequent tier.
function prepareBaseSection(s,source,target,direction,selection=undefined){
 const r=s.resolution,h=hullProfile(target.public_state.libraryId);
 const called=baseCalledSection(h,r.states[target.id],r.attack.calledShot);
 if(called){r.sideChoice=called;return true;}
 const c=chooseBaseSection({hull:h,bearing:direction.relative,attackerId:source.id,targetId:target.id,turn:s.turn,ledger:s.baseSectionChoices??{},selection,allowDifferentBearing:true});
 if(c.requiresChoice){r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=c.choices;return false;}
 s.baseSectionChoices=c.ledger;r.sideChoice=c.section;return true;
}
function prepareLocation(s){
 const r=s.resolution,source=s.fireSnapshot.find(x=>x.id===r.attack.shipId),target=s.fireSnapshot.find(x=>x.id===r.attack.targetId),direction=r.attack.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
 const directions=Object.assign({},...s.defences.map(d=>d.directions||{}));r.incoming=direction.requiresChoice?directions[source.id+':'+target.id]:direction.direction;
 s.choices[r.attack.id]={incoming:r.incoming};
 if(hullWeapon(source.public_state.libraryId,r.attack.mountId)?.id==='mass-driver'){r.stage='damage_roll';r.actorId=source.owner_id;return;}
 if(r.attack.pulseStack){r.stage='damage_roll';r.actorId=source.owner_id;return;}
 if(target.kind==='fighter-flight'){r.candidates=fighterFlightStatus(r.states[target.id]).activeSlots;if(r.attack.slicerFighterSlot!==undefined||(individualFighterEW(target)&&r.candidates.length===1)){r.selected=r.attack.slicerFighterSlot??r.candidates[0];s.choices[r.attack.id].fighterSlot=r.selected;r.stage='damage_roll';r.actorId=source.owner_id;}else{r.stage='fighter_slot_choice';r.actorId=target.owner_id;}return;}
 if(target.kind!=='shuttle'&&(['Pulse','Sustained'].includes(r.attack.mode)||['raking','piercing'].includes(shipModeOrNull(r.attack.mode)?.resolution))){r.raking=true;r.stage='damage_roll';r.actorId=source.owner_id;return;}
 if(target.kind==='shuttle'){r.chart=null;r.stage='damage_roll';r.actorId=source.owner_id;return;}
 if(isStarbase(hullProfile(target.public_state.libraryId))){if(prepareBaseSection(s,source,target,direction)){
  const loc=baseCalledSystemLocation(hullProfile(target.public_state.libraryId),r.states[target.id],r.attack.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===r.attack.shipId),target,s.turn));
  if(loc){r.chart=loc.section;r.token=loc.token;r.selected=loc.systemId;s.choices[r.attack.id].sideChoice=r.sideChoice;s.choices[r.attack.id].systemChoice=loc.systemId;r.stage='damage_roll';r.actorId=source.owner_id;}
  else prepareChart(s);
 }return;}
 const podLocation=baseCalledSystemLocation(hullProfile(target.public_state.libraryId),r.states[target.id],r.attack.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===r.attack.shipId),target,s.turn));
 if(podLocation){r.chart=podLocation.section;r.token=podLocation.token;r.selected=podLocation.systemId;s.choices[r.attack.id].systemChoice=podLocation.systemId;r.stage='damage_roll';r.actorId=source.owner_id;return;}
 const side=!primaryOnlyShadow(hullProfile(target.public_state.libraryId))&&['port','starboard'].includes(r.incoming)&&!hullProfile(target.public_state.libraryId)?.hitCharts?.[r.incoming]&&!hullProfile(target.public_state.libraryId)?.hitCharts?.side&&!isLightCombatVessel(hullProfile(target.public_state.libraryId)),beam=Math.abs(direction.relative-90)<1e-8||Math.abs(direction.relative-270)<1e-8;
 if(side&&beam){r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=['forward','aft'];return;}
 r.sideChoice=side?(direction.relative<90||direction.relative>270?'forward':'aft'):null;prepareChart(s);
}
function prepareRakeLocation(s){
 const r=s.resolution,source=s.fireSnapshot.find(x=>x.id===r.attack.shipId),target=s.fireSnapshot.find(x=>x.id===r.attack.targetId),direction=r.attack.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});r.trace=[];r.selected=null;
 const part=r.beamPlan[r.rakeIndex];
 if(r.damage.piercing&&(!part.damage||r.states[target.id].sectionsLost?.includes(part.chart))){r.subVolleys[r.rakeIndex]={};applyRake(s);return;}
 if(part.chart){r.chart=part.chart;r.stage='location_roll';r.actorId=source.owner_id;return;}
 if(isStarbase(hullProfile(target.public_state.libraryId))){if(prepareBaseSection(s,source,target,direction)){
  const loc=r.damage.pulse?baseCalledSystemLocation(hullProfile(target.public_state.libraryId),r.states[target.id],r.attack.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===r.attack.shipId),target,s.turn)):null;
  if(loc){r.chart=loc.section;r.token=loc.token;r.selected=loc.systemId;r.subVolleys[r.rakeIndex]={};applyRake(s);}
  else prepareChart(s);
 }return;}
 const podLocation=r.damage.pulse?baseCalledSystemLocation(hullProfile(target.public_state.libraryId),r.states[target.id],r.attack.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===r.attack.shipId),target,s.turn)):null;
 if(podLocation){r.chart=podLocation.section;r.token=podLocation.token;r.selected=podLocation.systemId;r.subVolleys[r.rakeIndex]={};applyRake(s);return;}
 const side=!primaryOnlyShadow(hullProfile(target.public_state.libraryId))&&['port','starboard'].includes(r.incoming)&&!hullProfile(target.public_state.libraryId)?.hitCharts?.[r.incoming]&&!hullProfile(target.public_state.libraryId)?.hitCharts?.side&&!isLightCombatVessel(hullProfile(target.public_state.libraryId)),beam=Math.abs(direction.relative-90)<1e-8||Math.abs(direction.relative-270)<1e-8;
 if(side&&beam){r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=['forward','aft'];return;}
 r.sideChoice=side?(direction.relative<90||direction.relative>270?'forward':'aft'):null;prepareChart(s);
}
function prepareBeamPlan(s){
 const r=s.resolution,target=s.fireSnapshot.find(x=>x.id===r.attack.targetId),source=s.fireSnapshot.find(x=>x.id===r.attack.shipId),id=target.public_state.libraryId;
 if(r.damage.piercing){
  const direction=r.attack.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
  if(isStarbase(hullProfile(id))){
   if(!prepareBaseSection(s,source,target,direction)){r.awaitingPlan=true;return;}
   const opposite=basePiercingSections(hullProfile(id),r.sideChoice,r.baseOpposite);
   if(opposite.requiresChoice){r.awaitingBaseOpposite=true;r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=opposite.choices;return;}
  }
  if(hullProfile(id).class==='heavy_combat'&&['port','starboard'].includes(r.incoming)&&!r.sideChoice){
   const beam=Math.abs(direction.relative-90)<1e-8||Math.abs(direction.relative-270)<1e-8;
   if(beam){r.awaitingPlan=true;r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=['forward','aft'];return;}
   r.sideChoice=direction.relative<90||direction.relative>270?'forward':'aft';
  }
  const sections=piercingSections(id,r.incoming,r.sideChoice,r.baseOpposite),remainder=r.damage.damage%sections.length;
  if(r.piercingExtras.length<remainder){r.stage='piercing_choice';r.actorId=target.owner_id;r.candidates=sections.filter(x=>!r.piercingExtras.includes(x));return;}
 }
 r.beamPlan=beamPlan(r.damage,id,r.incoming,r.sideChoice,r.piercingExtras,r.baseOpposite);r.armourPaid=[...(r.damage.previousArmourPaid??[])];const d=diceFor(s);d.piercingExtras=[...r.piercingExtras];d.piercingSide=r.sideChoice;if(r.baseOpposite!==undefined)d.baseOpposite=r.baseOpposite;prepareRakeLocation(s);
}
function applyRake(s){
 const r=s.resolution,a=r.attack,d=diceFor(s),location=r.subVolleys[r.rakeIndex];
 const part=r.beamPlan[r.rakeIndex],chunk=part.damage;
 const result=applyBeamPart({attacker:s.fireSnapshot.find(x=>x.id===a.shipId),target:s.fireSnapshot.find(x=>x.id===a.targetId),state:r.states[a.targetId],damage:r.damage,part,turn:s.turn,location:{...location,sideChoice:r.sideChoice,systemChoice:r.selected},incoming:r.incoming,armourPaid:r.armourPaid,linkedLocation:r.damage.pulse?baseCalledSystemLocation(hullProfile(r.states[a.targetId].libraryId),r.states[a.targetId],a.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===a.shipId),s.fireSnapshot.find(x=>x.id===a.targetId),s.turn)):null});
 if(result.requiresChoice&&result.choiceType==='diffuser'){r.diffuserPending=result;r.stage='diffuser_choice';r.actorId=owner(s,a.targetId);r.candidates=result.choices;return;}
 if(result.requiresChoice)fail('Raking location is incomplete');r.diffuserPending=null;
 Object.assign(location,{incoming:r.incoming,sideChoice:r.sideChoice,systemChoice:r.selected,damage:chunk});d.subVolleys=structuredClone(r.subVolleys);
 r.armourPaid.push(...result.trace.map(t=>t.systemId));r.states[a.targetId]=result.state;r.trace=result.trace;r.rakeTrace.push(...result.trace);r.stage='rake_result';r.actorId=owner(s,a.shipId);
 record(s,'raking_damage_assigned',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,index:r.rakeIndex+1,total:r.beamPlan.length,damage:chunk,trace:r.trace});
}
function prepareChart(s){
 const r=s.resolution;r.chart=(isLightCombatVessel(hullProfile(r.states[r.attack.targetId].libraryId))||primaryOnlyShadow(hullProfile(r.states[r.attack.targetId].libraryId)))?'primary':r.sideChoice||r.incoming;
 if(!r.damage?.piercing&&r.states[r.attack.targetId].sectionsLost?.includes(r.chart))r.chart='primary';
 s.choices[r.attack.id].sideChoice=r.sideChoice;r.stage='location_roll';r.actorId=owner(s,r.attack.shipId);
}
function prepareSystem(s){
 const r=s.resolution,section=r.chart;
 const systems=new Map(hullSystems(r.states[r.attack.targetId].libraryId).map(system=>[system.id,system]));
 let candidates=damageSystemCandidates(r.token,section,r.states[r.attack.targetId].libraryId).filter(id=>r.states[r.attack.targetId].tracks[id]?.marked<systemDamageCapacity(hullProfile(r.states[r.attack.targetId].libraryId),systems.get(id)));
 if(section==='primary'&&r.token==='side_thrust'&&['port','starboard'].includes(r.incoming))candidates=candidates.filter(id=>id===(r.incoming==='port'?'port_thrust':'starboard_thrust'));
 candidates=lcvFacingHitCandidates({hull:hullProfile(r.states[r.attack.targetId].libraryId),candidates,attacker:s.fireSnapshot.find(x=>x.id===r.attack.shipId),target:s.fireSnapshot.find(x=>x.id===r.attack.targetId)});
 r.candidates=candidates;r.selected=candidates[0]||null;
 if(candidates.length>1){r.stage='system_choice';r.actorId=owner(s,r.attack.targetId);}else if(r.raking)applyRake(s);else{r.stage='damage_roll';r.actorId=owner(s,r.attack.shipId);}
}
function advanceGuidedCombatStep(s,playerId,command,die){
 const r=s.resolution;
 if(!r||r.actorId!==playerId||command.attackId!==r.attack.id||command.stage!==r.stage)fail('This combat prompt has changed');
 r.armourPaid??=[];r.piercingExtras??=[];if(r.raking&&r.damage?.plasmaStream&&!r.beamPlan)r.beamPlan=beamPlan(r.damage,r.states[r.attack.targetId].libraryId,r.incoming,r.sideChoice,r.piercingExtras);
 const d=diceFor(s),a=r.attack;
 if(r.stage==='burst_roll'||r.stage==='burst_choice'){
  const p=r.burstPending,roll=r.stage==='burst_roll';
  if(command.type!==(roll?'combat-roll':'combat-choice')||!roll&&!p.choices.includes(command.value))fail('Invalid Burst Beam decision');
  d.burstJournal.push({kind:p.kind,value:roll?die(20):command.value});
  record(s,'burst_beam_decision',{attackId:a.id,...d.burstJournal.at(-1)});return advanceBurstPrompt(s);
 }
 if(command.type==='combat-roll'){
  if(r.stage==='flash_roll'){
   const p=r.flashPending,value=die(20);d.flashJournal.push({type:p.type,targetId:p.targetId,value});r.flashLastRoll=value;r.stage='flash_roll_result';record(s,'flash_location_rolled',{attackId:a.id,targetId:p.targetId,chart:p.chart,roll:value});
  }else if(r.stage==='attack_roll'){
   const shooter=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId),h=hullProfile(shooter.public_state.libraryId),m=h.weaponMounts.find(x=>x.id===a.mountId);
   const weapon=h.weapons.find(w=>w.id===m.weaponId);
   const auto=!!a.collateralFor||a.mode==='Sustained'&&advancedFireReadiness({weapon,trial:shooter.private_state.trial,mountId:m.id,gun:a.gun,turn:s.turn,order:a,conditions:verifiedSustainedConditions({source:shooter,target,mount:m,turn:s.turn})}).automaticHit;
   const misfire=offensiveMisfire(h,a,die,{actorId:shooter.owner_id,unitId:shooter.id,targetId:target.id});
   if(misfire.roll!==null)d.misfireRoll=misfire.roll;
   d.roll=auto||misfire.misfired?null:die(20);const directions=Object.assign({},...s.defences.map(x=>x.directions||{}));
   const fighterModifiers={};for(const entry of s.defences)for(const [id,m] of Object.entries(entry.fighterModifiers||{})){const v=fighterModifiers[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
   const fighterAttacks=[...new Map(s.defences.flatMap(x=>x.fighterAttacks||[]).map(a=>[a.id,a])).values()].map(a=>({...a,direction:directions[a.source.id+':'+a.target.id]??a.direction}));
   const fire=resolveVorchanShipFire({fighterModifiers,fighterAttacks,turn:s.turn,ships:s.fireSnapshot,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,declarations:s.declarations,defences:s.defences,rolls:s.dice,terrainVerified:true,blockingHexes:[],defenderChoices:directions,scenario:s.scenario});
   const attack=fire.results.find(x=>x.id===a.id);if(attack.blockers.length)fail(attack.blockers.join('; '));
   r.attack={...attack};d.hit=attack.hit;s.attacks.push(attack);r.stage='attack_result';record(s,'attack_rolled',{attack:darkMatterPublicAttack(attack)});
   if(!attack.hit||r.skipDamage)emit(s);
  }else if(r.stage==='ep_effect_roll'){
   d.epCriticalRoll=die(6);finishEpHit(s);
  }else if(r.stage==='location_roll'||r.stage==='primary_roll'){
   const primary=r.stage==='primary_roll'||r.chart==='primary',roll=die(20),shadowRepeat=primaryOnlyShadow(hullProfile(r.states[a.targetId].libraryId))&&r.stage==='primary_roll'&&r.token==='shadow_reroll';
   if(shadowRepeat)d.shadowReroll=roll;else if(primary){d.primaryRoll=roll;if(d.locationRoll===undefined)d.locationRoll=roll;r.chart='primary';}else d.locationRoll=roll;
   if(r.raking){r.subVolleys[r.rakeIndex]??={};r.subVolleys[r.rakeIndex][shadowRepeat?'shadowReroll':primary?'primaryRoll':'locationRoll']=roll;if(primary&&r.subVolleys[r.rakeIndex].locationRoll===undefined)r.subVolleys[r.rakeIndex].locationRoll=roll;}
   r.token=hitLocation((hullProfile(r.states[r.attack.targetId].libraryId)?.hitCharts??CENTAURI_HIT_CHARTS[LIB.id])[r.chart]??(['port','starboard'].includes(r.chart)?hullProfile(r.states[r.attack.targetId].libraryId)?.hitCharts?.side:null),roll);if(shadowRepeat&&r.token==='shadow_reroll')r.token='pilot';r.locationResults.push({chart:r.chart,roll,token:r.token});r.stage=primary?'primary_result':'location_result';
   record(s,'location_rolled',{attackId:a.id,chart:r.chart,roll,token:r.token});
  }else if(r.stage==='damage_roll'){
   const hull=hullProfile(s.fireSnapshot.find(x=>x.id===a.shipId).public_state.libraryId),mount=hull.weaponMounts.find(m=>m.id===a.mountId),weapon=modernShotCard(a,hull.weapons.find(w=>w.id===mount.weaponId));
   Object.assign(d,shipDamageDice(weapon,a,die,{surprise:surpriseAdvantage(s.fireSnapshot.find(x=>x.id===a.shipId),s.fireSnapshot.find(x=>x.id===a.targetId),s.turn)}));
   const source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId),range=Math.max(Math.abs(source.q-target.q),Math.abs(source.r-target.r),Math.abs(source.q+source.r-target.q-target.r));
   const targetAdaptive=target.private_state?.trial?.advancedSystems?.adaptiveArmour;
   if(a.mode==='Flash'){
    r.damage=flashDamage(weapon,a,source.private_state.trial.condition.effects.weapons[a.mountId]??{},d.damageDice,hull,range);
    r.stage='damage_result';record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage});return false;
   }
   const targetHull=hullProfile(target.public_state?.libraryId??target.private_state?.trial?.libraryId);
   r.damage=a.mode==='Pulse'?buildPulseDamage({weapon,ammoType:a.ammoType??'basic',sourceProfile:hull,rateOfFireTurns:a.rateOfFireTurns,targetNumber:a.targetNumber,attackRoll:a.roll,automaticHit:!!a.collateralFor,volleyRoll:d.volleyRoll,pulseDamageDice:d.pulseDamageDice??null,shield:a.pulseStack||targetHull?.regenerativeShields?null:a.breakdown?.shield,adaptiveArmour:targetAdaptive,damageLoss:(source.private_state.trial.condition.effects.weapons[a.mountId]?.damageLoss||0)+(s.scenario?.terrainType==='nebula'?1:0)}):rollVorchanDamage({committedShot:a,libraryId:source.private_state.trial.libraryId,mountId:a.mountId,chargeTurns:a.chargeTurns||1,dice:d.damageDice,range,mode:a.mode,terrain:s.scenario?.terrainType??'clear-space',targetClass:target.kind==='fighter-flight'?'fighter':target.kind==='shuttle'?'shuttle':primaryOnlyShadow(hullProfile(target.public_state.libraryId))?'medium':hullProfile(target.public_state.libraryId).class,damageLoss:(modernShotModifiers(a,source.private_state.trial)?.damageLoss??(source.private_state.trial.condition.effects.weapons[a.mountId]?.damageLoss||0))+(s.scenario?.terrainType==='nebula'&&weapon.id!=='mass-driver'?d.damageDice.length:0)});
   return finishGuidedDamage(s,weapon,source,target,targetHull);
  }else fail('No dice are due at this step');
 }else if(command.type==='combat-ok'){
  record(s,'combat_result_acknowledged',{attackId:a.id,stage:r.stage});
  if(r.stage==='attack_result'){if(!a.hit||r.skipDamage)return nextAttack(s);if(a.mode==='Flash'){r.flashBase=structuredClone(r.states);r.flashBaseLedger=structuredClone(s.baseSectionChoices??{});d.flashJournal=[];const source=s.fireSnapshot.find(x=>x.id===a.shipId),weapon=hullWeapon(source.public_state.libraryId,a.mountId);if(weapon.firingOptions.some(o=>o.accuracyDamage))return advanceFlashPrompt(s);r.stage='damage_roll';r.actorId=source.owner_id;return false;}if(a.mode==='Special'){const source=s.fireSnapshot.find(x=>x.id===a.shipId);if(isBurstBeam(hullWeapon(source.public_state.libraryId,a.mountId))){d.burstJournal=[];return advanceBurstPrompt(s);}if(electroPulseCriticalCount(source,a.mountId))r.stage='ep_effect_roll';else finishEpHit(s);}else prepareLocation(s);}
  else if(r.stage==='flash_roll_result')return advanceFlashPrompt(s);
  else if(r.stage==='flash_result')return nextAttack(s);
  else if(r.stage==='ep_result'||r.stage==='burst_result')return nextAttack(s);
  else if(r.stage==='location_result'){if(r.damage?.piercing&&r.beamPlan?.[r.rakeIndex]?.chart&&r.token==='primary'){r.stage='location_roll';r.actorId=owner(s,a.shipId);}else if(r.token==='primary'){r.stage='primary_roll';r.actorId=owner(s,a.shipId);}else prepareSystem(s);}
  else if(r.stage==='primary_result'){if(r.token==='shadow_reroll'){r.stage='primary_roll';r.actorId=owner(s,a.shipId);}else prepareSystem(s);}
  else if(r.stage==='damage_result'){if(a.mode==='Flash')return advanceFlashPrompt(s);if(a.pulseStack)return advancePulsePrompt(s);if(r.raking&&r.damage.damage>0)prepareBeamPlan(s);else{if(r.raking)emit(s);return nextAttack(s);}}
  else if(r.stage==='rake_result'){
   r.rakeIndex++;if(r.rakeIndex>=r.beamPlan.length||r.states[a.targetId].shipDestroyed){r.trace=r.rakeTrace;emit(s);return nextAttack(s);}prepareRakeLocation(s);
  }
  else fail('No result is waiting for acknowledgement');
 }else if(command.type==='combat-choice'){
  if(r.stage==='regenerative_choice'){
   if(!r.candidates.includes(command.value))fail('Choose an eligible regenerative shield facing');
   s.choices[a.id].regenerativeFacing=command.value;
   record(s,'defender_choice',{attackId:a.id,choice:'regenerativeFacing',value:command.value});
   const source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId);
   const weapon=hullWeapon(source.public_state.libraryId,a.mountId),targetHull=hullProfile(target.public_state?.libraryId??target.private_state?.trial?.libraryId);
   return finishGuidedDamage(s,weapon,source,target,targetHull);
  }
  if(r.stage==='fighter_tendril_choice'){
   if(!r.candidates.includes(command.value))fail('Choose a legal fighter tendril or accept damage');
   d.shadowFighterTendril=command.value;record(s,'fighter_tendril_chosen',{attackId:a.id,targetId:a.targetId,slot:r.selected,value:command.value});return applyGuidedFighterDamage(s);
  }
  if(r.stage==='pulse_tendril_choice'){
   if(!r.candidates.includes(command.value))fail('Choose a legal pulse tendril or accept damage');
   (d.pulseTendrils??={})[r.pulsePending.index-1]=command.value;return advancePulsePrompt(s);
  }
  if(r.stage==='diffuser_choice'){
   if(!r.candidates.includes(command.value))fail('Choose a legal diffuser or physical damage');
   const journal=r.raking?(r.subVolleys[r.rakeIndex].diffuserJournal??=[]):(d.diffuserJournal??=[]);journal.push(command.value);
   if(r.raking){applyRake(s);return false;}
    if(hullWeapon(s.fireSnapshot.find(x=>x.id===a.shipId).public_state.libraryId,a.mountId)?.id==='mass-driver')return applyGuidedMassDriver(s);
    return applyStandardDamage(s);
  }
  if(r.stage==='flash_choice'){
   const p=r.flashPending;if(!p.choices.includes(command.value))fail('Invalid Flash choice');d.flashJournal.push({type:p.type,targetId:p.targetId,value:command.value});record(s,'flash_defender_choice',{attackId:a.id,targetId:p.targetId,kind:p.type,value:command.value});return advanceFlashPrompt(s);
  }
  if(r.stage==='ep_choice'){
   if(!r.candidates.includes(command.value))fail('Choose an eligible individual fighter');d.epSlot=command.value;r.selected=command.value;r.stage='attack_roll';record(s,'electro_pulse_target_chosen',{attackId:a.id,slot:command.value});return false;
  }
  if(r.stage==='pulse_choice'){
   if(!r.candidates.includes(command.value))fail('Choose a surviving selected pulse target');
   d.pulseAssignments.push(command.value);record(s,'pulse_assigned',{attackId:a.id,pulse:d.pulseAssignments.length,target:command.value});return advancePulsePrompt(s);
  }
  if(r.stage==='fighter_slot_choice'){if(!r.candidates.includes(command.value))fail('Choose an eligible fighter');r.selected=command.value;s.choices[a.id].fighterSlot=command.value;r.stage='damage_roll';r.actorId=owner(s,a.shipId);record(s,'defender_choice',{attackId:a.id,value:command.value});return false;}
  if(!['hull_choice','system_choice','piercing_choice'].includes(r.stage)||!r.candidates.includes(command.value))fail('Choose an eligible hit location');
  if(r.stage==='hull_choice'&&hullWeapon(s.fireSnapshot.find(x=>x.id===a.shipId).public_state.libraryId,a.mountId)?.id==='mass-driver'){
   r.sideChoice=command.value;s.choices[a.id].sideChoice=command.value;record(s,'defender_choice',{attackId:a.id,value:command.value});return applyGuidedMassDriver(s);
  }
  if(r.stage==='piercing_choice'){r.piercingExtras.push(command.value);prepareBeamPlan(s);}else if(r.stage==='hull_choice'){
   const target=s.fireSnapshot.find(x=>x.id===a.targetId),source=s.fireSnapshot.find(x=>x.id===a.shipId);
   if(isStarbase(hullProfile(target.public_state?.libraryId))){
    if(r.awaitingBaseOpposite){r.awaitingBaseOpposite=false;r.baseOpposite=command.value;prepareBeamPlan(s);}
    else{const direction=a.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});if(!prepareBaseSection(s,source,target,direction,command.value))fail('Missing base section selection');if(r.awaitingPlan){r.awaitingPlan=false;prepareBeamPlan(s);}else prepareChart(s);}
   }else{r.sideChoice=command.value;if(r.awaitingPlan){r.awaitingPlan=false;prepareBeamPlan(s);}else prepareChart(s);}
  }else{r.selected=command.value;s.choices[a.id].systemChoice=command.value;if(r.raking)applyRake(s);else{r.stage='damage_roll';r.actorId=owner(s,a.shipId);}}
  record(s,'defender_choice',{attackId:a.id,value:command.value});
 }else fail('Invalid combat action');
 return false;
}
function advanceFlashPrompt(s){
 const r=s.resolution,a=r.attack,d=diceFor(s),source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId),weapon=hullWeapon(source.public_state.libraryId,a.mountId),directions=Object.assign({},...s.defences.map(x=>x.directions||{}));
 const incoming=directions[source.id+':'+target.id];s.choices[a.id]={incoming};
 const result=replayFlashAttack({units:s.fireSnapshot,states:r.flashBase,attack:a,weapon,turn:s.turn,journal:d.flashJournal,incoming,damageDice:d.damageDice,baseSectionLedger:r.flashBaseLedger??{}});
 r.states=result.states;r.trace=result.trace;r.damage=result.damage;r.flashPending=result.pending;r.candidates=result.pending?.choices??[];
 if(result.complete){s.baseSectionChoices=result.baseSectionLedger;r.stage='flash_result';r.actorId=source.owner_id;record(s,'flash_damage_resolved',{attackId:a.id,damage:r.damage,trace:r.trace});emit(s);return false;}
 r.actorId=result.pending.actorId;r.stage=result.pending.type==='location'?'flash_roll':'flash_choice';return false;
}
function advanceBurstPrompt(s){
 const r=s.resolution,a=r.attack,d=diceFor(s),source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId);
 const directions=Object.assign({},...s.defences.map(x=>x.directions||{})),incoming=directions[source.id+':'+target.id];s.choices[a.id]={incoming};
 const result=replayBurstBeamHit({source,target,state:r.states[target.id],attack:a,turn:s.turn,journal:d.burstJournal,effects:r.epEffects??[],incoming});
 r.burstPending=result.pending;r.candidates=result.pending?.choices??[];
 if(!result.complete){r.stage=['location','primary'].includes(result.pending.kind)?'burst_roll':'burst_choice';r.actorId=result.pending.actorId;return false;}
 r.states[target.id]=result.state;r.burstEffect=result.result;r.damage={damage:0};r.epEffects??=[];if(result.dropout)r.epEffects.push(result.dropout);
 r.stage='burst_result';r.actorId=source.owner_id;record(s,'burst_beam_resolved',result.result);emit(s);return false;
}
function finishEpHit(s){
 const r=s.resolution,a=r.attack,d=diceFor(s),source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId);
 r.epEffects??=[];r.epEffect=replayElectroPulseHit({source,target,state:r.states[target.id],attack:a,journal:d,effects:r.epEffects});if(r.epEffect.effect)r.epEffects.push(r.epEffect);
 r.stage='ep_result';record(s,'electro_pulse_resolved',r.epEffect);emit(s);
}
function advancePulsePrompt(s){
 const r=s.resolution,d=diceFor(s),a=r.attack;
 const result=replayPulseAllocation({stack:a.pulseStack,units:s.fireSnapshot,states:r.pulseBase,damage:r.damage,assignments:d.pulseAssignments,shadowTendrils:d.pulseTendrils??{},playerId:a.pulseStack.defenderId,turn:s.turn,attackId:a.id,weaponOrigin:weaponTechnologyOrigin(hullProfile(s.fireSnapshot.find(x=>x.id===a.shipId)?.public_state?.libraryId)?.weapons.find(w=>w.id===r.damage.weaponId)??weaponRecord(r.damage.weaponId),hullProfile(s.fireSnapshot.find(x=>x.id===a.shipId)?.public_state?.libraryId))});
 r.states=result.states;r.trace=result.trace;r.pulsePending=result.pending;
 if(result.complete){record(s,'pulse_damage_resolved',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,assignments:[...d.pulseAssignments],trace:r.trace});emit(s);return nextAttack(s);}
 r.stage=result.pending.kind==='fighterTendril'?'pulse_tendril_choice':'pulse_choice';r.actorId=result.pending.actorId;r.candidates=result.pending.choices.map(x=>x.key);return false;
}
// Only show the damage profile of the current revealed attack, not future orders.
function guidedDamagePreview(s,r){
 if(r.stage!=='damage_roll')return null;
 const a=r.attack,source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId),hull=hullProfile(source.public_state.libraryId),mount=hull.weaponMounts.find(m=>m.id===a.mountId),weapon=hull.weapons.find(w=>w.id===mount.weaponId);
 const range=Math.max(Math.abs(source.q-target.q),Math.abs(source.r-target.r),Math.abs(source.q+source.r-target.q-target.r)),damageLoss=modernShotModifiers(a,source.private_state.trial)?.damageLoss??(source.private_state.trial.condition.effects.weapons[a.mountId]?.damageLoss||0);
 if(a.mode==='Pulse'){
  const pulseCard=weaponForMode(weapon,'Pulse');const pulse=pulseCard.firingOptions.find(o=>o.turns===(a.rateOfFireTurns??pulseCard.armingTurns))?.pulse;
  return pulse?{pulse:true,dieSides:pulse.baseDice.sides,damageLoss}:null;
 }
 return vorchanDamageProfile({committedShot:a,libraryId:source.private_state.trial.libraryId,mountId:a.mountId,chargeTurns:a.chargeTurns||1,range,mode:a.mode,targetClass:target.kind==='fighter-flight'?'fighter':target.kind==='shuttle'?'shuttle':primaryOnlyShadow(hullProfile(target.public_state.libraryId))?'medium':hullProfile(target.public_state.libraryId).class,damageLoss,...(weapon.id==='mass-driver'?{terrain:s.scenario?.terrainType??'clear-space'}:{})});
}
export function guidedCombatView(s){
 const r=s.resolution;if(!r)return null;
 return {stage:r.stage,actorId:r.actorId,...(r.stage.startsWith('burst_')?{burstPending:r.burstPending??null,burstEffect:r.burstEffect??null}:{}),attack:darkMatterPublicAttack(r.attack),dice:diceFor(s),...(r.attack.mode==='Special'?{epEffect:r.epEffect??null}:{}),chart:r.chart,token:r.token,candidates:r.candidates,selected:r.selected,damage:r.damage,damagePreview:guidedDamagePreview(s,r),trace:r.trace,locationResults:r.locationResults,skipDamage:r.skipDamage,raking:r.raking,rakeIndex:r.rakeIndex+1,rakeCount:r.beamPlan?.length||0,piercing:!!r.damage?.piercing,...(r.damage?.pulse?{pulse:true,pulseCount:r.damage.pulseCount}:{}),...(r.pulsePending?{pulsePending:r.pulsePending}:{}),...(r.diffuserPending?{diffuserPending:r.diffuserPending}:{}),...(r.attack.mode==='Flash'?{flashPending:r.flashPending,flashLastRoll:r.flashLastRoll}:{}),part:r.beamPlan?.[r.rakeIndex],index:r.index+1,total:r.queue.length};
}

function applyGuidedMassDriver(s){
 const r=s.resolution,a=r.attack,d=diceFor(s),source=s.fireSnapshot.find(x=>x.id===a.shipId),target=s.fireSnapshot.find(x=>x.id===a.targetId);
 const result=resolveMassDriverHit({shooter:source,target,state:r.states[target.id],dice:d.damageDice,resolvedDamage:r.damage.damage,turn:s.turn,ledger:s.baseSectionChoices??{},direction:r.incoming,sectionChoice:r.sideChoice??undefined,diffuserJournal:d.diffuserJournal??[]});
 if(result.requiresChoice&&result.choiceType==='diffuser'){r.diffuserPending=result;r.stage='diffuser_choice';r.actorId=target.owner_id;r.candidates=result.choices;return false;}
 if(result.requiresChoice){if(!['baseSection','hitChart'].includes(result.choiceType))fail('Unresolved Mass Driver bearing or damage choice');r.stage='hull_choice';r.actorId=target.owner_id;r.candidates=result.choices;return false;}
 r.diffuserPending=null;r.states[target.id]=result.state;s.baseSectionChoices=result.ledger;r.chart=result.section;r.token='structure';r.trace=result.trace;r.damage={...r.damage,applied:result.applied,permanentAbsorbed:result.permanentAbsorbed??0,adaptiveAbsorbed:result.adaptiveAbsorbed??0,diffuserAbsorbed:result.diffuserAbsorbed??0,discarded:result.discarded};r.stage='damage_result';r.actorId=source.owner_id;
 record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage,trace:r.trace});emit(s);return false;
}
function applyStandardDamage(s){const r=s.resolution,a=r.attack,d=diceFor(s);
   const result=applyVorchanStandardVolley({attacker:s.fireSnapshot.find(x=>x.id===a.shipId),target:s.fireSnapshot.find(x=>x.id===a.targetId),state:r.states[a.targetId],turn:s.turn,shadowReroll:d.shadowReroll??null,diffuserJournal:d.diffuserJournal??[],damage:r.damage.damage,adaptiveArmour:r.damage.adaptiveArmour??0,plasma:r.damage.plasma,matter:r.damage.matter,plasmaStream:r.damage.plasmaStream,ignorePermanentArmour:r.damage.ignorePermanentArmour===true,weaponCategory:r.damage.weaponCategory,weaponOrigin:r.damage.weaponOrigin,ionicProfile:hullWeapon(s.fireSnapshot.find(x=>x.id===a.shipId).public_state.libraryId,a.mountId)?.confederationIonicProfile,shock:r.damage.shock===true,incoming:r.incoming,locationRoll:d.locationRoll,primaryRoll:d.primaryRoll??null,sideChoice:r.sideChoice,systemChoice:r.selected,linkedLocation:baseCalledSystemLocation(hullProfile(r.states[a.targetId].libraryId),r.states[a.targetId],a.calledShot,surpriseAdvantage(s.fireSnapshot.find(x=>x.id===a.shipId),s.fireSnapshot.find(x=>x.id===a.targetId),s.turn)),eligibleSystemIds:r.chart==='primary'&&r.token==='side_thrust'&&['port','starboard'].includes(r.incoming)?[r.incoming==='port'?'port_thrust':'starboard_thrust']:null});
   if(result.requiresChoice&&result.choiceType==='diffuser'){r.diffuserPending=result;r.stage='diffuser_choice';r.actorId=owner(s,a.targetId);r.candidates=result.choices;return false;}
   if(result.requiresChoice)fail('Location selection is incomplete');r.diffuserPending=null;r.actorId=owner(s,a.shipId);r.armourPaid.push(...result.trace.map(t=>t.systemId));r.states[a.targetId]=result.state;r.trace=result.trace;r.stage='damage_result';
   record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage,trace:r.trace});emit(s);
 return false;
}

function finishGuidedDamage(s,weapon,source,target,targetHull){
 const r=s.resolution,a=r.attack,d=diceFor(s);
   if(targetHull?.regenerativeShields&&weapon.id!=='mass-driver'){
    const direction=a.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
    if(weapon.shieldBypass!=='tri-phasic'&&!(hexDistance(source,target)===0&&(source.kind==='shuttle'||isFighterAttack(source.kind)&&!hasConfederationRules(targetHull)))){
     const choices=regenerativeFacingChoices(direction.relative,{allowUnknown:hasConfederationRules(targetHull)&&hexDistance(source,target)===0&&isFighterAttack(source.kind)});
     if(choices.length>1&&!s.choices[a.id]?.regenerativeFacing){
      r.stage='regenerative_choice';r.actorId=target.owner_id;r.candidates=choices;return false;
     }
    }
    const regen=applyRegenerativeAttack({state:r.states[a.targetId],hull:targetHull,damage:r.damage,relative:direction.relative,attackerKind:source.kind??'ship',range:hexDistance(source,target),weapon,faceChoice:s.choices[a.id]?.regenerativeFacing});
    r.states[a.targetId]=regen.state;r.damage=regen.damage;
    if(a.mode==='Pulse')r.damage=shieldPulseRemainders(r.damage,a.breakdown?.shield,weapon);
   }
   if(a.mode==='Sustained')r.damage=sustainedDamage({weapon,trial:source.private_state.trial,mountId:a.mountId,targetId:target.id,damage:r.damage,shield:a.breakdown?.shield,adaptiveArmour:target.private_state?.trial?.advancedSystems?.adaptiveArmour});
   else if(a.mode!=='Pulse'&&target.private_state?.trial?.advancedSystems){
    const defence=defensiveDamage({damage:r.damage.damage,shield:a.breakdown?.shield,adaptiveArmour:target.private_state.trial.advancedSystems.adaptiveArmour,weaponCategory:weaponTypeForRecord(weapon,a.mode).classes??weaponTypeForRecord(weapon,a.mode).id,triPhasic:weapon.shieldBypass==='tri-phasic'});
    r.damage={...r.damage,...defence};
   }
   if(weapon.id==='mass-driver')return applyGuidedMassDriver(s);
   if(a.pulseStack){r.pulseBase=structuredClone(r.states);d.pulseAssignments=[];r.stage='damage_result';record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage});return false;}
   if(target.kind==='fighter-flight')return applyGuidedFighterDamage(s);
   if(r.raking){d.subVolleys=[];r.stage='damage_result';r.actorId=source.owner_id;record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage});return false;}
   if(target.kind==='shuttle'){const result=applyShuttleVolleys(target,r.states[a.targetId],r.damage);r.states[a.targetId]=result.state;r.trace=result.trace;r.stage='damage_result';record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage,trace:r.trace});emit(s);return false;}
   return applyStandardDamage(s);
 }
function applyGuidedFighterDamage(s){const r=s.resolution,a=r.attack,d=diceFor(s),target=s.fireSnapshot.find(x=>x.id===a.targetId);const source=s.fireSnapshot.find(x=>x.id===a.shipId),sourceHull=hullProfile(source.public_state?.libraryId??source.private_state?.trial?.libraryId),mount=sourceHull?.weaponMounts.find(x=>x.id===a.mountId),weapon=mount?(sourceHull.weapons.find(w=>w.id===mount.weaponId)??weaponRecord(mount.weaponId)):null;const result=resolveFighterVolleys(r.states[target.id],{slot:r.selected,direction:r.incoming,volleys:[r.damage.damage],plasma:r.damage.plasma,matter:r.damage.matter,armourErosion:r.damage.plasmaStream,ignorePermanentArmour:r.damage.ignorePermanentArmour===true,shock:r.damage.shock===true,turn:s.turn,weaponCategory:r.damage.weaponCategory??null,weaponOrigin:weaponTechnologyOrigin(weapon,sourceHull),attackId:a.id,requireShadowTendrilChoice:true,shadowTendrilChoices:Object.hasOwn(d,'shadowFighterTendril')?[fighterTendrilChoice(d.shadowFighterTendril)]:null,shieldStrength:['Pulse','Sustained'].includes(a.mode)?0:(a.breakdown?.shield?.absorptionDisabled?0:a.breakdown?.shield?.strength??0)});if(result.requiresChoice){r.diffuserPending=result;r.stage='fighter_tendril_choice';r.actorId=target.owner_id;r.candidates=result.choices;return false;}r.diffuserPending=null;r.actorId=source.owner_id;r.states[target.id]=result.flight;r.trace=result.results;r.stage='damage_result';record(s,'damage_rolled',{attackId:a.id,shipId:a.shipId,targetId:a.targetId,...r.damage,trace:r.trace});emit(s);return false;}

// Destroyed targets need no further player interaction. Preserve the normal
// server roll and journal format so replay and final adjudication still agree.
export function advanceGuidedCombat(s,playerId,command,die){
 const automaticDie=sides=>rollDice(die,sides,1,{privateTo:'server'})[0];
 automaticDie.roll=(sides,count,context={})=>rollDice(die,sides,count,{...context,privateTo:'server'});
 let completed=advanceGuidedCombatStep(s,playerId,command,die);
 while(!completed&&s.resolution&&(s.resolution.actorId===null&&s.fireSnapshot.some(u=>u.id===s.resolution.attack.targetId&&u.neutralInstallation)||s.resolution.skipDamage&&['attack_roll','attack_result'].includes(s.resolution.stage))){
  const r=s.resolution;
  const automatic=r.stage==='attack_roll';
  const attackId=r.attack.id,targetId=r.attack.targetId;
  const neutral=r.actorId===null;
  const choice=neutral&&r.candidates?.length>0;
  if(neutral&&!choice)throw Error('Unsupported neutral installation combat prompt: '+r.stage);
  completed=advanceGuidedCombatStep(s,r.actorId,{type:choice?'combat-choice':automatic?'combat-roll':'combat-ok',...(choice?{value:r.candidates[automaticDie(r.candidates.length)-1]}:{}),attackId,stage:r.stage},automaticDie);
  if(automatic&&r.states[targetId]?.shipDestroyed)(s.autoDestroyedAttacks??=[]).push({attackId,targetId,hit:s.dice.find(d=>d.attackId===attackId)?.hit??false});
 }
 if(completed&&s.autoDestroyedAttacks?.length){record(s,'destroyed_target_attacks_resolved',{attacks:s.autoDestroyedAttacks});delete s.autoDestroyedAttacks;}
 return completed;
}
