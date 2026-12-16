import {validateDewDefence} from './battle-dew-ship-combat.mjs';
import {validateMineShots} from './battle-stationary-mine-fire.mjs';
import {assertNpcHostileTargets} from './battle-ai-scenario.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {lineOfSight} from './weapon-targeting.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {validateShadowBombOrder} from './shadow-fighter-bomb-battle.mjs';
import {validateVortexOrders} from './shadow-vortex-battle.mjs';
import {isPlanetCrackerHull} from './planet-cracker-beam.mjs';
import {planetCrackerDeclaration} from './planet-cracker-battle.mjs';
import {individualFighterEW} from './elint.mjs';
import {prepareModernFire,settleModernDefence} from './vorlon-combat-bridge.mjs';
import {modernInterceptable,modernShotCard} from './vorlon-modern-weapons.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
import {shuttleEffectiveThrust,podCannotCombatPivot} from './breaching-pod-catalog.mjs';
import {validateBallisticDefence,chooseBallisticDamage,ballisticFighterAttacks} from './ballistic-ship-tier.mjs';
import {shotTargets} from './pulse-target-interface.mjs';
import {tractorTargetLink} from './battle-tractors.mjs';
import {incomingShipAspects} from './small-craft-pulse.mjs';
import {battleShieldDecisions,validateShieldDecisions} from './shield-decisions.mjs';
import {activeCombatFlyers,isCombatFlyer} from './flyer-shuttle.mjs';
import {combatFlyerInterceptionAttack} from './flyer-fire.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {selectFighterWeapon} from './fighter-weapons.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {resolveFighterDefensiveFire,fighterDefensiveReserve} from './fighter-defensive-fire.mjs';
import {hullProfile} from './vorchar.mjs';
import {activeShuttles,activeFighterFlights,fighterCombatPivot} from './vorchan-operations.mjs';
import {applyDeferredStructureArmourLoss} from './deferred-structure-armour.mjs';
import {advanceCriticals} from './guided-criticals.mjs';
import {advanceGuidedCombat} from './guided-combat.mjs';
import {attackId} from './weapon-resolution.mjs';
import {revealForObservedGuns} from './battle-chameleon.mjs';
import {cssChoiceCommand} from './chameleon-privacy.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from './fire-orders.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {effectiveCondition,projectTrial,finishCriticalUpkeep} from './ship-condition.mjs';
import {darkMatterTargetable,darkMatterContact,inDarkMatter} from './dark-matter-battle.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handleCombat(s,playerId,command,die,{ship,t,e,lock},context){
 const {next,attackShips,combat,postTurn,resolveTier}=context;
 if(command.type==='fighter-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeFighterFlights(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||s.locks[playerId])fail('Fighter combat pivot unavailable');Object.assign(x,fighterCombatPivot(x,command.steps));record(s,'fighter_combat_pivot',{flightId:x.id,facing:x.facing,thrustSpent:x.thrustUsed});
 }else if(command.type==='shuttle-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeShuttles(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||x.terrainLanded||tractorTargetLink(s,x.id)||isCombatFlyer(x)||podCannotCombatPivot(x)||x.podAttachment||![-1,1].includes(command.direction)||x.movement.spent+3>shuttleEffectiveThrust(x))fail('Insufficient Shuttle Thrust For Combat Pivot');x.facing=(x.facing+command.direction+6)%6;x.movement.spent+=3;record(s,'shuttle_combat_pivot',{shipId:x.id,facing:x.facing,thrustSpent:x.movement.spent});
 }else if(command.type==='fire'&&s.phase==='fire_commit'&&isPlanetCrackerHull(hullProfile(t.libraryId))){
  if(command.fire?.mineShots!==undefined)fail('Planet-Cracker Beam cannot target stationary mines');
  const fire=planetCrackerDeclaration(s,playerId,ship,command);
  s.declarations.push({playerId,fire});lock();record(s,'fire_committed',{playerId});
  if(members(s).every(p=>s.locks[p])){for(const u of s.ships)revealForObservedGuns(s,u,s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.shipId===u.id&&x.role==='offensive')),hullProfile);next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});}
 }else if(command.type==='fire'&&s.phase==='fire_commit'){
  if(command.fire?.planetCracker!==undefined)fail('Only a reviewed scenario Planet-Killer can declare the Planet-Cracker Beam');
  const ships=attackShips(s),modern=isCapacitorHull(hullProfile(t.libraryId));
  if(!modern&&command.fire?.vorlonOrders!==undefined)fail('Only a verified Vorlon hull may declare modern shots');
  if(modern&&(!Array.isArray(command.fire?.shots)||command.fire.shots.length))fail('Use modern Vorlon orders, not conventional gun declarations');
  if(modern)for(const order of command.fire?.vorlonOrders??[]){const target=ships.find(x=>x.id===order.targetId);if(target&&target.owner_id!==playerId&&inDarkMatter(s,target)){const contact=darkMatterContact(s,playerId,target.id);if(!contact)fail('Target has not been detected in dark matter');if(!contact.current||contact.lastSeenTurn!==s.turn)fail('Modern Vorlon fire cannot target a stale dark-matter echo');}}
  const prepared=modern?prepareModernFire({ship:ships.find(x=>x.id===ship.id),ships,trial:t,turn:s.turn,orders:command.fire.vorlonOrders??[],ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions}):null;
  const fireInput=modern?command.fire:{...command.fire,shots:(command.fire?.shots??[]).map(shot=>{
   if(shot?.darkMatterBlind!==undefined)fail('Dark-matter blind-fire markers are server generated');
   const target=ships.find(x=>x.id===shot?.targetId);
   // Check authoritative positions before substituting the public contact hex.
   // Otherwise a stale echo could expose hidden speed, eligibility or facing.
   if(hullProfile(t.libraryId)?.weaponMounts.find(m=>m.id===shot?.mountId)?.weaponId==='mass-driver'&&(inDarkMatter(s,ship)||target&&inDarkMatter(s,target)))fail('Mass Driver requires visible endpoints; hidden-contact combat is not supported');
   if(!target||target.owner_id===playerId||!inDarkMatter(s,target)){if(shot?.aimHex!==undefined)fail('An aim hex is only valid for a stale dark-matter contact');return shot;}
   const contact=darkMatterContact(s,playerId,target.id);if(!contact)fail('Target has not been detected in dark matter');
   const stale=contact.current!==true||contact.lastSeenTurn!==s.turn;
   if(!stale){if(shot.aimHex!==undefined)fail('A current dark-matter contact does not need a guessed aim hex');return shot;}
   const aimHex=shot.aimHex??{q:contact.q,r:contact.r},bounds=MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard;
   if(!Number.isInteger(aimHex?.q)||!Number.isInteger(aimHex?.r)||!boardContains(bounds,aimHex))fail('Choose a valid map hex for blind fire');
   return {...shot,aimHex:{q:aimHex.q,r:aimHex.r},darkMatterBlind:true};
  })};
  const validationShips=ships.flatMap(unit=>{if(unit.owner_id===playerId||!inDarkMatter(s,unit))return [unit];const contact=darkMatterContact(s,playerId,unit.id);return contact?[{...unit,q:contact.q,r:contact.r}]:[];});
  const fire=prepared?.fire??validateFireDeclaration({ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,playerId,ships:validationShips,fire:fireInput,turn:s.turn,blockingHexes:terrainBlockingHexes(s.scenario),terrain:s.scenario?.terrainType??'clear-space',terrainHazards:s.scenario?.terrainHazards??[]});
 const mineShots=validateMineShots(s,ship,command.fire?.mineShots??[],fire.shots,ships);
 if(mineShots.length)fire.mineShots=mineShots;
 const vortexOrders=validateVortexOrders(s,ship,command.fire?.vortexOrders??[],[...fire.shots,...mineShots]);if(vortexOrders.length)fire.vortexOrders=vortexOrders;
  const fighterBomb=validateShadowBombOrder(s,ship,command.fire?.fighterBomb);if(fighterBomb)fire.fighterBomb=fighterBomb;
  if(s.scenario?.npcScenario)for(const shot of fire.shots.filter(x=>x.role==='offensive')){
   const targets=shotTargets(shot,ships);
   assertNpcHostileTargets(s.scenario.npcScenario,playerId,[...new Set([shot.targetId,...targets.map(x=>x.id)])].filter(Boolean),ships);
  }
  for(const shot of fire.shots.filter(x=>x.role==='offensive')){const target=ships.find(x=>x.id===shot.targetId);if(target&&!darkMatterTargetable(s,playerId,target,s.turn)&&!shot.darkMatterBlind)fail('Target is hidden in dark matter; obtain a sensor-ping contact first');if(target&&!shot.darkMatterBlind&&!lineOfSight({shooter:ship,target,blockingHexes:terrainBlockingHexes(s.scenario)}).clear)fail('Line of sight blocked by terrain');if(target&&shot.darkMatterBlind&&modern)fail('Modern Vorlon fire cannot target a stale dark-matter echo');}
  const cancel=command.cancelBallistics??[];
  if(!Array.isArray(cancel)||new Set(cancel).size!==cancel.length||cancel.some(id=>!s.ballisticSalvos?.some(a=>a.id===id&&a.sourceId===ship.id&&a.ownerId===playerId&&!a.cancelled&&!a.resolved)))fail('Invalid ballistic self-destruction order');
  for(const a of s.ballisticSalvos??[])if(cancel.includes(a.id)){a.cancelled=true;record(s,'ballistic_self_destruct',{salvoId:a.id,shipId:ship.id});}
  if(fire.shots.some(x=>x.shipId!==ship.id))fail('Commit this ship’s weapons separately');
  for(const shot of fire.shots.filter(x=>!x.vorlon)){const r=weaponReadiness({mountId:shot.mountId,gun:shot.gun,turn:s.turn,trial:projectTrial(t,s.turn),chargeTurns:shot.chargeTurns??null,rateOfFireTurns:shot.rateOfFireTurns??null,mode:shot.mode});if(!r.ready)fail(r.reasons.join('; '));}
  if(prepared)ship.private_state.trial=prepared.trial;
  s.declarations.push({playerId,fire});lock();record(s,'fire_committed',{playerId});
  if(members(s).every(p=>s.locks[p])){for(const u of s.ships)revealForObservedGuns(s,u,s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.shipId===u.id&&x.role==='offensive')),hullProfile);next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});}
 }else if(command.type==='ballistic-choice'&&s.phase==='fire_resolution'&&s.ballisticPending){
  chooseBallisticDamage(s,playerId,command);combat(s,die);
 }else if(command.type==='defence'&&s.phase==='fire_resolution'&&!s.combatStarted){
  if(s.locks[playerId])fail('Defence already committed');
  const ships=attackShips(s),directions=command.directions||{};
  const fighterAttacks=Object.values(s.fighterOrders||{}).flat().flatMap(o=>{
   const source=ships.find(f=>f.kind==='fighter-flight'&&f.id===o.attackerId),target=ships.find(x=>x.id===o.targetId);
   if(!source||!target||o.role==='defensive')return [];
   const options={blockingHexes:terrainBlockingHexes(s.scenario),turn:s.turn,weaponId:o.weaponId??'primary',defenderDirection:directions[source.id+':'+target.id]};
   const p=['fighter-flight','shuttle'].includes(target.kind)?{...fighterTargeting(source,target,options),weapon:selectFighterWeapon(fighterFlightData(source.flightType),source,s.turn,options.weaponId)}:fighterShipPreview(source,target,options);
   if(!p.allowed)return [];
   return [{id:JSON.stringify(['fighter-flight',source.id,s.turn,p.weapon.id]),source,target,direction:p.direction,interceptable:p.weapon.interceptable===true,technologyOrigin:weaponTechnologyOrigin(p.weapon,fighterFlightData(source.flightType)),flightSize:p.weapon.snapFire?1:(p.weapon.readySlots?.length??fighterFlightStatus(source).activeCount),...(p.weapon.snapFire||individualFighterEW(source)?{individual:true}:{})}];
  });
  for(const o of Object.values(s.flyerOrders??{}).flat()){
   const source=activeCombatFlyers(s).find(x=>x.id===o.attackerId),target=ships.find(x=>x.id===o.targetId);
   if(source&&target)fighterAttacks.push(combatFlyerInterceptionAttack(source,target,o,s.turn,directions[source.id+':'+target.id]));
  }
  const defence=validateDefensiveAssignment({playerId,ships,declarations:s.declarations,assignments:command.assignments||[],directions,fighterAttacks});
  const dew=validateDewDefence(s,ships,playerId,command,defence.assignments);
  const ballistic=validateBallisticDefence(s,ships,playerId,{assignments:command.ballisticAssignments??[],directions:command.ballisticDirections??{},shieldChoices:command.ballisticShieldChoices??{},ordinaryAssignments:[...defence.assignments,...dew.assignments]});
  const expected=incomingShipAspects(s.declarations,ships,playerId);
  for(const a of fighterAttacks.filter(a=>a.target.owner_id===playerId)){const f=facingDirections(a.source,a.target);if(f.requiresChoice)expected.set(a.source.id+':'+a.target.id,f.choices);}
  if(Object.keys(directions).some(id=>!expected.has(id))||[...expected].some(([id,choices])=>!choices?.includes(directions[id])))fail('Select each legal incoming boundary aspect before rolling');
  const shieldChoices=validateShieldDecisions(battleShieldDecisions(s,ships,playerId),command.shieldChoices??{});
  const allocations=command.fighterAssignments??[];
  if(!Array.isArray(allocations))fail('Invalid fighter defensive allocations');
  const orders=Object.values(s.fighterOrders||{}).flat();
  const reserves=orders.filter(o=>o.role==='defensive'&&activeFighterFlights(s).some(f=>f.id===o.attackerId&&f.owner_id===playerId));
  const groups=new Map(reserves.flatMap(o=>{const flight=ships.find(f=>f.id===o.attackerId&&f.kind==='fighter-flight');return fighterDefensiveReserve(flight,s.turn,o.weaponId).groups.map(g=>[g.id,flight.id]);}));
  if(new Set(allocations.map(a=>a.groupId)).size!==allocations.length||allocations.some(a=>groups.get(a.groupId)!==a.flightId))fail('Flight weapon group not reserved for defence');
  const attacks=s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive').map(x=>{
   const source=ships.find(y=>y.id===x.shipId),target=ships.find(y=>y.id===x.targetId),hull=hullProfile(source.public_state.libraryId),mount=hull.weaponMounts.find(m=>m.id===x.mountId),weapon=hull.weapons.find(w=>w.id===mount.weaponId);
   return {id:attackId(x),source,target,targets:shotTargets(x,ships),technologyOrigin:weaponTechnologyOrigin(x.vorlon?modernShotCard(x,null):weapon,hull),interceptable:modernInterceptable(x,x.vorlon?false:weaponTypeForRecord(weapon,x.mode).interceptable===true)};
  }));
  const ballisticAttacks=ballisticFighterAttacks(s,ships,playerId),ballisticIds=new Set(ballisticAttacks.map(a=>a.id));
  attacks.push(...fighterAttacks,...ballisticAttacks);
  const fighterModifiers={},ballisticFighterModifiers={},fighterUpdates=[];
  for(const o of reserves){
   const flight=ships.find(f=>f.id===o.attackerId&&f.kind==='fighter-flight');
   const groupIds=new Set(fighterDefensiveReserve(flight,s.turn,o.weaponId).groups.map(g=>g.id));
   const result=resolveFighterDefensiveFire({flight,turn:s.turn,weaponId:o.weaponId,assignments:allocations.filter(a=>a.flightId===flight.id&&groupIds.has(a.groupId)),attacks,firstOneRules:s.scenario?.firstOneRules??{},defensiveInterceptMission:o.defensiveInterceptMission===true,offensiveOrders:orders.filter(x=>x.role!=='defensive')});
   fighterUpdates.push(result.flight);
   for(const [id,m] of Object.entries(result.modifiers)){const bucket=ballisticIds.has(id)?ballisticFighterModifiers:fighterModifiers;const v=bucket[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
  }
  settleModernDefence({state:s,playerId,assignments:defence.assignments,ballisticAssignments:ballistic.assignments});
  s.defences.push({playerId,defence,directions,shieldChoices,...(s.minefield?.dewShipCombatResearch?{dew}:{}),fighterModifiers,fighterUpdates,fighterAttacks,...(s.ballisticSalvos?.length?{ballistic,ballisticFighterModifiers}:{})});s.locks[playerId]=true;record(s,'defence_committed',{playerId});combat(s,die);
 }else if(['critical-roll','critical-ok','critical-choice'].includes(command.type)&&s.phase==='critical_resolution'&&s.criticalResolution){
  if(advanceCriticals(s,playerId,command,die)){for(const x of s.ships){const events=applyDeferredStructureArmourLoss(trial(x).condition.damage).events;x.private_state.trial=finishCriticalUpkeep(trial(x),s.turn);for(const event of events)record(s,'structure_armour_reduced',{shipId:x.id,...event});record(s,'critical_checks',{shipId:x.id,results:(s.criticalResults||[]).filter(r=>r.shipId===x.id)});}s.criticalResults=[];postTurn(s);}
 }else if(['combat-roll','combat-ok','combat-choice'].includes(command.type)&&s.phase==='fire_resolution'&&s.resolution){
  if(advanceGuidedCombat(s,playerId,command,die))resolveTier(s,die);
 }else if(command.type==='damage-choice'&&s.phase==='fire_resolution'&&s.combatStarted){
  if(s.cssShipTier)command=cssChoiceCommand(s,playerId,command);
  const pending=s.pending[0];if(!pending||(pending.actorId??[...s.ships,...(s.fighterFlights||[]),...(s.shuttles||[])].find(x=>x.id===pending.targetId)?.owner_id)!==playerId||command.attackId!==pending.attackId||!pending.choices.includes(command.value))fail('Select a currently eligible defender choice');
  const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming',fighterSlot:'fighterSlot',burstChoice:'burstChoices',epSlot:'epSlot',flashChoice:'flashChoices'}[pending.type];if(!key)fail('Unsupported damage decision');
  const old=s.choices[pending.attackId]??{};
  s.choices[pending.attackId]={...old,[key]:['burstChoice','flashChoice'].includes(pending.type)?{...old[key],[pending.index]:command.value}:command.value};record(s,'defender_choice',{attackId:pending.attackId,choice:key,value:command.value});combat(s,die);
 }else return false;
 return true;
}
