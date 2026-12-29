import {isBlastWeapon} from './freedom-refit-weapon-rules.mjs';
import {commitFixedGateDamage,neutralGateChoice} from './fixed-gate-targets.mjs';
import {fireBlast} from './freedom-refit-weapon-rules.mjs';
import {surpriseAdvantage} from './campaign-readiness.mjs';
import {drawFirePlayerOrder} from './fire-player-order.mjs';
import {prepareDewShipTier} from './battle-dew-ship-combat.mjs';
import {resolveStationaryMineFire} from './battle-stationary-mine-fire.mjs';
import {mergeShadowPolarityHistory} from './shadow-fighter-bombs.mjs';
import {settleShadowBombOrders} from './shadow-fighter-bomb-battle.mjs';
import {settleVortexOrders} from './shadow-vortex-battle.mjs';
import {hasShadowDiffusers} from './shadow-diffusers.mjs';
import {hasShadowLayout,shadowPiercingClass} from './shadow-stage1.mjs';
import {preparePlanetCrackerTier} from './planet-cracker-battle.mjs';
import {modernShotModifiers} from './vorlon-modern-weapons.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {hullProfile as baseHullProfile} from './hull-registry.mjs';
import {resolveEnergyMineTier} from './energy-mine-battle.mjs';
import {applyBurstJumpReset} from './burst-beam-resolution.mjs';
import {shipFireQueue} from './pod-collateral.mjs';
import {resolveBallisticShipTier} from './ballistic-ship-tier.mjs';
import {stampFighterDamage} from './fighter-combat.mjs';
import {shipDamageDice,requiresGuidedShipDamage} from './ship-damage-dice.mjs';
import {shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {commitAdvancedFire} from './advanced-fire-resolution.mjs';
import {applyExposure} from './advanced-defences.mjs';
import {beginGuidedCombat} from './guided-combat.mjs';
import {resolveVorchanShipFire,attackId} from './weapon-resolution.mjs';
import {offensiveMisfire} from './unreliable-systems.mjs';
import {hullProfile} from './vorchar.mjs';
import {rollVorchanDamage} from './vorchan-damage.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {adjudicateVorchanShipTier} from './vorchan-tier-adjudicator.mjs';
import {activeFighterFlights,activeShuttles} from './vorchan-operations.mjs';
import {projectTrial} from './ship-condition.mjs';
import {hasBattleChameleon,refreshBattleChameleons,revealForObservedGuns} from './battle-chameleon.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {prepareCSSStandardTier,replayCSSStandardTier} from './chameleon-standard-tier.mjs';
import {cssPublicAttack,cssPublicOutcome} from './chameleon-privacy.mjs';
import {darkMatterPublicAttack} from './dark-matter-battle.mjs';
import {queueCSSPrivateDamage} from './chameleon-private-phase.mjs';
const trial=x=>x.private_state.trial;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
const fail=m=>{throw new RangeError(m)};
// This restricted conventional-fire route is exercised by server-side tests.
// CSS remains barred from public Worker battles until every phase is safe.
function resolveCSSStandardBattleTier(s,die,{attackShips,endTurn}){
 if(!s.cssShipTier){
  s.cssShipTier=prepareCSSStandardTier(s,attackShips(s),die);
  s.combatStarted=true;
  s.fireSnapshot=s.cssShipTier.snapshot;
  // Public-facing summaries use the apparent hit only. The snapshot and dual
  // journals are authoritative private data, never serialized by a view.
  s.dice=s.cssShipTier.publicJournal.map(d=>({attackId:d.attackId,playerId:d.playerId,roll:d.roll,hit:d.hit,damageDice:[...d.damageDice],locationRoll:d.locationRoll,primaryRoll:d.primaryRoll}));
  s.attacks=s.cssShipTier.attacks.map(a=>cssPublicAttack(a,s.cssShipTier.snapshot,hullProfile));
  record(s,'css_public_fire',{attacks:s.attacks});
 }
 const tier=s.cssShipTier,adjudication=replayCSSStandardTier(tier,s.choices??{},die,{interactivePrivate:[1,2].includes(s.cssInteractiveResearch)});
 const aliases=Object.fromEntries(tier.attacks.map(a=>[a.id,a.publicId]));
 tier.privateChoices=adjudication.privateChoices;
 const privatePending=adjudication.pending[0];
 if(privatePending?.privateCSS){s.pending=[];queueCSSPrivateDamage(s,privatePending);return;}
 s.pending=adjudication.pending.map(x=>({...x,targetId:x.targetId??tier.attacks.find(a=>a.id===x.attackId)?.targetId}));
 if(!adjudication.complete)return;
 // Commit only after both damage tracks and every ordinary defender choice
 // are resolved, preserving the simultaneous tier's original firing snapshot.
 // Mirror ordinary ship-tier small-craft damage and interceptor firing history.
 if(s.operations){
  for(const craft of activeShuttles(s)){const d=adjudication.states[craft.id];if(d)applyShuttleDamageState(craft,d,s.turn);}
  for(const flight of s.fighterFlights??[]){
   const d=adjudication.states[flight.id];if(d)Object.assign(flight,stampFighterDamage(flight,d,s.turn));
   for(const update of s.defences.flatMap(x=>x.fighterUpdates??[]).filter(x=>x.id===flight.id)){
    mergeShadowPolarityHistory(flight,update);if(update.lastWeaponTurn!=null)flight.lastWeaponTurn=Math.max(flight.lastWeaponTurn??0,update.lastWeaponTurn);
    for(const [key,value] of Object.entries(update.weaponHistory??{}))(flight.weaponHistory??={})[key]=Math.max(flight.weaponHistory?.[key]??0,value);
   }
  }
 }
 for(const ship of s.ships){
  const t=trial(ship);if(adjudication.states[ship.id])t.condition.damage=adjudication.states[ship.id];
  if(adjudication.cssStates?.[ship.id])t.chameleon=adjudication.cssStates[ship.id];
  for(const exposure of adjudication.exposures??[])if(exposure.targetId===ship.id)applyExposure(t,{...exposure,turn:s.turn});
  const used=[...s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive')),...s.defences.flatMap(d=>d.defence.assignments)];
  for(const a of used.filter(x=>x.shipId===ship.id)){commitBlastRound(t,hullProfile(t.libraryId),a,s.turn);t.weaponReadiness[a.mountId][a.gun].lastFiredTurn=s.turn;}
  for(const a of tier.attacks.filter(x=>x.shipId===ship.id&&!x.collateralFor)){
   const h=hullProfile(t.libraryId),m=h.weaponMounts.find(x=>x.id===a.mountId),weapon=h.weapons.find(w=>w.id===m.weaponId);
   const out=adjudication.outcomes.find(x=>x.attackId===a.id);
   commitAdvancedFire(t,{weapon,mountId:a.mountId,mode:a.mode,targetId:a.targetId,hit:a.hit,misfired:a.misfired===true,damage:out?.advancedDamage,trace:out?.trace});
  }
  if(t.chameleon){
   const privateRows=tier.attacks.filter(a=>a.mode!=='Flash'&&a.targetId===ship.id&&a.cssComparison).map(a=>{
    const actual=a.cssComparison.actual,d=tier.burstJournals?.[a.id]?.privateJournal??tier.beamJournals?.[a.id]?.privateJournal??tier.privateJournal[a.id],out=adjudication.cssPrivateOutcomes?.find(x=>x.attackId===a.id);
    return {turn:s.turn,attack:{...cssPublicAttack(a,tier.snapshot,hullProfile),hit:actual.hit,targetNumber:actual.targetNumber},dice:d?{attackId:a.publicId,locationRoll:d.locationRoll,primaryRoll:d.primaryRoll,damageDice:[...d.damageDice],...(d.subVolleys?{subVolleys:d.subVolleys}:{}),...(d.burstJournal?{burstJournal:d.burstJournal}:{}),...(d.volleyRoll!==undefined?{volleyRoll:d.volleyRoll}:{})}:null,choices:tier.privateChoices[a.id]??null,outcomes:(out?.outcomes??[]).map(o=>cssPublicOutcome(o,aliases))};
   });
   for(const row of (adjudication.cssPrivateOutcomes??[]).filter(o=>o.targetId===ship.id&&tier.attacks.some(a=>a.id===o.attackId&&a.mode==='Flash'))){const a=tier.attacks.find(a=>a.id===row.attackId),j=tier.flashJournals?.[a.id]?.private?.[ship.id]??[];privateRows.push({turn:s.turn,attack:{id:a.publicId,shipId:a.shipId,targetId:ship.id,mode:'Flash',hit:true},dice:{attackId:a.publicId,damageDice:[...(tier.privateJournal[a.id]??tier.publicJournal.find(d=>d.attackId===a.id))?.damageDice??[]],flashJournal:j},outcomes:row.outcomes.map(o=>cssPublicOutcome(o,aliases))});}
   t.chameleon={...t.chameleon,combatJournal:[...(t.chameleon.combatJournal??[]),...privateRows].slice(-200)};
  }
  applyBurstJumpReset(t,s.turn);
  ship.private_state.trial=projectTrial(t,s.turn);
 }
 s.baseSectionChoices=adjudication.baseSectionLedger;
 commitFixedGateDamage(s,adjudication.states);
 const publicOutcomes=[...adjudication.outcomes.filter(o=>!tier.attacks.some(a=>a.id===o.attackId&&(a.cssComparison||a.mode==='Flash'))),...(adjudication.cssPublicOutcomes??[]).flatMap(o=>o.outcomes)].map(o=>cssPublicOutcome(o,aliases));
 record(s,'css_public_damage',{outcomes:publicOutcomes});
 if(adjudication.epEffects?.length)s.electroPulseDropouts={turn:s.turn,shots:[],index:0,effects:adjudication.epEffects,applied:false};
 const burst=tier.attacks.filter(a=>tier.burstJournals?.[a.id]&&a.mode==='Special'&&(a.cssComparison?.apparent??a).hit).map(a=>({attackId:a.publicId,entries:tier.burstJournals?.[a.id]?.publicJournal?.burstJournal??[]}));
 if(burst.length)record(s,'css_public_burst_journal',{attacks:burst});
 delete s.cssShipTier;s.pending=[];s.damageRolled=true;
 refreshBattleChameleons(s,effectiveCondition);endTurn(s,die);
}
export function coordinateCombat(s,die,{attackShips,members,endTurn}){
 if(!members(s).every(p=>s.locks[p]))return;
 if(hasBattleChameleon(s)){
  // Defensive guns are observed only when actually allocated, not reserved.
  for(const u of s.ships)revealForObservedGuns(s,u,[...s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'&&x.shipId===u.id)),...s.defences.flatMap(d=>d.defence.assignments.filter(x=>x.shipId===u.id))],hullProfile);
  if(!resolveBallisticShipTier(s,attackShips(s),die))return;
  if(s.energyMinePending||s.energyMineTier||(s.ballisticSalvos??[]).some(a=>a.proximity&&!a.cancelled&&!a.resolved))fail('CSS area-effect orchestration is not enabled');
  return resolveCSSStandardBattleTier(s,die,{attackShips,endTurn});
 }
 if(!resolveBallisticShipTier(s,attackShips(s),die))return;
 if(!resolveEnergyMineTier(s,attackShips(s)))return;
 prepareDewShipTier(s,attackShips(s),die);
 resolveStationaryMineFire(s,die,attackShips(s));
 settleVortexOrders(s,die);
 // Fighter Bombs are committed ship weapons: settle after ballistic fire,
 // before ordinary simultaneous ship damage, with no launch-turn fighter actions.
 settleShadowBombOrders(s);
 preparePlanetCrackerTier(s);
 resolveShipTier(s,die,{attackShips,members,endTurn});
}
export function resolveShipTier(s,die,{attackShips,members,endTurn}){
 if(!members(s).every(p=>s.locks[p]))return;
 if(hasBattleChameleon(s))return resolveCSSStandardBattleTier(s,die,{attackShips,endTurn});
 const ships=attackShips(s);
 if(!s.combatStarted){
  const shots=shipFireQueue(s.declarations,ships);
  if(s.combatFlow!=='automatic'||ships.some(u=>hasShadowDiffusers(hullProfile(u.public_state?.libraryId)))||shots.some(x=>x.collateralFor||requiresGuidedShipDamage(x)||isStarbase(baseHullProfile(ships.find(u=>u.id===x.targetId)?.public_state?.libraryId)))){
   if(beginGuidedCombat(s,ships,die))return;
  }
  s.firePlayerOrder=drawFirePlayerOrder(shots,ships,die);
  if(s.firePlayerOrder.length)record(s,'fire_player_order',{playerIds:s.firePlayerOrder});
 }
 if(s.resolution)return;
 if(!s.combatStarted){
  s.combatStarted=true;s.fireSnapshot=ships;
  s.dice=s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive').map(shot=>{const source=ships.find(x=>x.id===shot.shipId),m=offensiveMisfire(hullProfile(source.public_state.libraryId),shot,die,{actorId:d.playerId,unitId:source.id,targetId:shot.targetId});return {attackId:attackId(shot),playerId:d.playerId,...(m.roll===null?{}:{misfireRoll:m.roll}),roll:m.misfired?null:die(20),damageDice:[]};}));
 }else if(s.damageRolled===undefined){s.damageRolled=true;} // Preserve dice in older pending battles.
 const directions=Object.assign({},...s.defences.map(d=>d.directions||{}));
 const fighterModifiers={};
 for(const d of s.defences)for(const [id,m] of Object.entries(d.fighterModifiers||{})){const v=fighterModifiers[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
 const fighterAttacks=[...new Map(s.defences.flatMap(d=>d.fighterAttacks||[]).map(a=>[a.id,a])).values()].map(a=>({...a,direction:directions[a.source.id+':'+a.target.id]??a.direction}));
 const fire=resolveVorchanShipFire({fighterAttacks,fighterModifiers,turn:s.turn,ships:s.fireSnapshot,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,declarations:s.declarations,defences:s.defences,rolls:s.dice,blockingHexes:[],terrainVerified:true,defenderChoices:directions,scenario:s.scenario});
 if(!fire.complete)fail('Attack validation failed: '+fire.results.flatMap(x=>x.blockers).join('; '));
 if(!s.damageRolled){
  for(const attack of fire.results){
   const dice=s.dice.find(r=>r.attackId===attack.id);dice.hit=attack.hit;
   if(!attack.hit)continue;
   const hull=hullProfile(ships.find(x=>x.id===attack.shipId).public_state.libraryId),mount=hull.weaponMounts.find(m=>m.id===attack.mountId),weapon=hull.weapons.find(w=>w.id===mount.weaponId);
   if(weapon.id!=='mass-driver'){dice.locationRoll=die(20);dice.primaryRoll=die(20);}
   Object.assign(dice,shipDamageDice(weapon,attack,die,{surprise:surpriseAdvantage(ships.find(x=>x.id===attack.shipId),ships.find(x=>x.id===attack.targetId),s.turn)}));
  }
  s.damageRolled=true;record(s,'combat_dice',{rolls:s.dice});
  record(s,'weapons_fired',{attacks:fire.results.map(attack=>{
   const source=ships.find(x=>x.id===attack.shipId),target=ships.find(x=>x.id===attack.targetId),dice=s.dice.find(r=>r.attackId===attack.id);
   const range=Math.max(Math.abs(source.q-target.q),Math.abs(source.r-target.r),Math.abs(source.q+source.r-target.q-target.r));
   const sourceHull=hullProfile(source.public_state.libraryId),weaponId=sourceHull.weaponMounts.find(m=>m.id===attack.mountId)?.weaponId;
   const damage=attack.hit?rollVorchanDamage({committedShot:attack,libraryId:source.private_state.trial.libraryId,mountId:attack.mountId,chargeTurns:attack.chargeTurns||1,dice:dice.damageDice,range,mode:attack.mode,...(hasShadowLayout(hullProfile(target.public_state?.libraryId))?{targetClass:shadowPiercingClass(hullProfile(target.public_state.libraryId))}:{}),terrain:s.scenario?.terrainType??'clear-space',damageLoss:(modernShotModifiers(attack,trial(source))?.damageLoss??(trial(source).condition.effects.weapons[attack.mountId]?.damageLoss||0))+(s.scenario?.terrainType==='nebula'&&weaponId!=='mass-driver'?dice.damageDice.length:0)}):null;
   return {...darkMatterPublicAttack(attack),from:{q:source.q,r:source.r},to:attack.darkMatterBlind?{...attack.aimHex}:{q:target.q,r:target.r},effect:['Raking','Piercing','Sustained'].includes(attack.mode)?'beam':hullProfile(source.public_state.libraryId).weapons.find(w=>w.id===hullProfile(source.public_state.libraryId).weaponMounts.find(m=>m.id===attack.mountId)?.weaponId)?.class==='Plasma'?'plasma':'pulse',damageDice:dice.damageDice,damageResult:damage,damage:damage?.damage??null};
  })});
 }
 const choices=structuredClone(s.choices);
 for(const attack of fire.results){
  const shooter=ships.find(x=>x.id===attack.shipId),target=ships.find(x=>x.id===attack.targetId);
  const direction=attack.collateralAspect??facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious?.[target.id]});
  choices[attack.id]={...choices[attack.id],incoming:direction.requiresChoice?directions[shooter.id+':'+target.id]:direction.direction};
 }
 const adjudication=adjudicateVorchanShipTier({firePlayerOrder:s.firePlayerOrder,turn:s.turn,ships:s.fireSnapshot,attacks:fire.results,rollJournal:s.dice,defenderChoices:choices,scenario:s.scenario,baseSectionLedger:s.baseSectionInitial??s.baseSectionChoices??{},initialDamage:Object.fromEntries(ships.map(x=>[x.id,x.kind==='fighter-flight'?x:x.kind==='shuttle'?shuttleDamageState(x):trial(x).condition.damage]))});
 if(adjudication.complete&&s.operations)for(const x of activeShuttles(s)){const d=adjudication.states[x.id];if(d){applyShuttleDamageState(x,d,s.turn);}}
 s.attacks=fire.results;s.pending=adjudication.pending.map(x=>({...x,targetId:fire.results.find(a=>a.id===x.attackId).targetId}));
 if(!adjudication.complete){
  const p=s.pending[0],neutral=neutralGateChoice(s,p,die);
  if(neutral){const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming',fighterSlot:'fighterSlot',burstChoice:'burstChoices',epSlot:'epSlot',flashChoice:'flashChoices'}[p.type];if(!key)throw new RangeError('Unsupported neutral conventional damage choice');const old=s.choices[p.attackId]??{};s.choices[p.attackId]={...old,[key]:['burstChoice','flashChoice'].includes(p.type)?{...old[key],[p.index]:neutral.value}:neutral.value};return resolveShipTier(s,die,{attackShips,members,endTurn});}
  return;
 }
 commitFixedGateDamage(s,adjudication.states);
 s.baseSectionChoices=adjudication.baseSectionLedger;
 if(s.operations)for(const f of s.fighterFlights||[]){const d=adjudication.states[f.id];if(d)Object.assign(f,stampFighterDamage(f,d,s.turn));const updates=s.defences.flatMap(x=>x.fighterUpdates||[]).filter(x=>x.id===f.id);for(const update of updates){mergeShadowPolarityHistory(f,update);if(update.lastWeaponTurn!=null)f.lastWeaponTurn=Math.max(f.lastWeaponTurn??0,update.lastWeaponTurn);for(const [key,value] of Object.entries(update.weaponHistory??{})) (f.weaponHistory??={})[key]=Math.max(f.weaponHistory?.[key]??0,value);}}
 for(const ship of s.ships){
  const t=trial(ship);if(adjudication.states[ship.id])t.condition.damage=adjudication.states[ship.id];if(adjudication.cssStates?.[ship.id])t.chameleon=adjudication.cssStates[ship.id];applyBurstJumpReset(t,s.turn);
  for(const exposure of adjudication.exposures??[])if(exposure.targetId===ship.id)applyExposure(t,{...exposure,turn:s.turn});
  const used=[...s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive')),...s.defences.flatMap(d=>d.defence.assignments)];
  for(const a of used.filter(x=>x.shipId===ship.id)){commitBlastRound(t,hullProfile(t.libraryId),a,s.turn);if(!isCapacitorHull(hullProfile(t.libraryId)))t.weaponReadiness[a.mountId][a.gun].lastFiredTurn=s.turn;}
  for(const a of s.defences.flatMap(d=>d.defence.assignments).filter(x=>x.shipId===ship.id)){const h=hullProfile(t.libraryId),m=h.weaponMounts.find(m=>m.id===a.mountId),card=h.weapons.find(w=>w.id===m?.weaponId);if(card?.modeProfiles&&t.advancedSystems?.sustained?.[a.mountId]&&!t.advancedSystems.sustained[a.mountId].completed)commitAdvancedFire(t,{weapon:card,mountId:a.mountId,mode:'Pulse',hit:false});}
  for(const a of fire.results.filter(x=>x.shipId===ship.id&&!x.collateralFor)){
   const h=hullProfile(t.libraryId),m=h.weaponMounts.find(x=>x.id===a.mountId),weapon=h.weapons.find(w=>w.id===m.weaponId),out=adjudication.outcomes.find(x=>x.attackId===a.id);
   commitAdvancedFire(t,{weapon,mountId:a.mountId,mode:a.mode,targetId:a.targetId,conditions:a.sustainedConditions,hit:a.hit,misfired:a.misfired===true,damage:out?.advancedDamage,trace:out?.trace});
  }
  ship.private_state.trial=projectTrial(t,s.turn);
 }
 if(adjudication.epEffects?.length)s.electroPulseDropouts={turn:s.turn,shots:[],index:0,effects:adjudication.epEffects,applied:false};
 record(s,'damage_resolved',{outcomes:adjudication.outcomes,attacks:fire.results.map(darkMatterPublicAttack)});endTurn(s,die);
}

// Spend once at the authoritative completed-fire boundary, including misses.
export function commitBlastRound(t,hull,order,turn){
 if(!isBlastWeapon(hull.weaponMounts.find(m=>m.id===order.mountId)?.weaponId))return;
 const history=t.weaponReadiness[order.mountId][order.gun];
 if(history.lastBlastSpentTurn===turn)return;
 const {state}=fireBlast({ammo:history.ammo},order.ammoType??'basic',hull.weaponMounts.find(m=>m.id===order.mountId).weaponId);
 history.ammo=state.ammo;
 history.lastBlastSpentTurn=turn;
}
