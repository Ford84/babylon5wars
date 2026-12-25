import {commitFighterShieldOrders} from './fighter-shield-configuration.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {surrenderPrompt} from './ship-surrender.mjs';
import {inactiveCruiseWeapons,surpriseRestricted} from './campaign-readiness.mjs';
import {commitCSSDefencePower} from './chameleon-defences.mjs';
import {setChameleonSignature,chameleonDisguised} from './chameleon-sensors.mjs';
import {closePoint} from './jump-operations.mjs';
import {isCapacitorHull,prepareVorlonAllocation,payVorlonJump,vorlonJumpCost,capacitorCharge} from './vorlon-power.mjs';
import {isStarbase,destroyBaseSection} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {hasMultipleSensors,sensorArrayStates,boostableSensor} from './sensor-arrays.mjs';
import {engineSystem,sensorSystem} from './lcv-rules.mjs';
import {thresholdExplanation} from './roll-presentation.mjs';
import {commitShipMissileTransfers} from './ship-missile-technology.mjs';
import {powerBallisticLaunchers} from './ballistic-battle.mjs';
import {scopedDice} from './dice.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown,jumpMaintenanceDeactivations} from './jump-power.mjs';
import {reactorOverloadAllowed,reactorContainmentChance} from './reactor-survival.mjs';
import {refreshTractorLinks} from './battle-tractors.mjs';
import {prepareShipPower,publicPowerJournal} from './advanced-ship-state.mjs';
import {guardianPowerMode,modeSwitchingMounts} from './guardian-array.mjs';
import {hullProfile} from './vorchar.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {extraEWCost} from './preturn.mjs';
import {effectiveCondition,projectTrial,systemPowerForHull} from './ship-condition.mjs';
import {commitBattleWarp} from './battle-warp.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
// Resolve each live breached reactor independently during power management.
export function resolveBaseContainment(s,ship,t,hull,die,shutdownReactors=[]){
 for(const reactor of hull.scs.systems.filter(x=>x.kind==='reactor')){
  const e=effectiveCondition(t,s.turn);
  if(e.shipDestroyed)break;
  if(shutdownReactors.includes(reactor.id)||!t.condition.effects.baseReactors?.[reactor.id]?.containmentBreach||e.destroyedSystems.includes(reactor.id))continue;
  const marked=t.condition.damage.tracks[reactor.id].marked,chance=reactorContainmentChance(hull,marked);
  const roll=scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Section Reactor Containment · '+reactor.section})(100);
  record(s,'containment_check',{shipId:ship.id,systemId:reactor.id,section:reactor.section,roll,chance});
  if(roll<=chance){t.condition.damage=destroyBaseSection(hull,t.condition.damage,reactor.section);record(s,'reactor_explosion',{shipId:ship.id,systemId:reactor.id,section:reactor.section});}
 }
}
export function handlePower(s,playerId,command,die,{ship,t,e,lock},context){
 const {checkVictory,next}=context;
 if(command.type==='power'&&s.phase==='power'){
  if(Object.hasOwn(command,'fighterShieldOrders'))commitFighterShieldOrders(s.fighterFlights??[],playerId,s.turn,command.fighterShieldOrders,fighterFlightData);
  const hull=hullProfile(t.libraryId),systemPower=systemPowerForHull(hull.id),jumpEngine=hull.scs.systems.find(x=>x.kind==='jump-engine');
  t=commitBattleWarp(hull,t,s.turn,{depart:command.warpDeparture??false,shutdownEngine:command.shutdownWarpEngine??null});
  let {purchasedThrust=0,extraEW=0,deactivated=[],shutdown=false}=command;
  if(!Array.isArray(deactivated)||new Set(deactivated).size!==deactivated.length)fail('Invalid power deactivation');
  const surprised=surpriseRestricted(t,s.turn);
  if(surprised){if(purchasedThrust||extraEW||command.doubleArm?.length||Object.values(command.tractorReserve??{}).some(Boolean)||command.extraJumpRecharge||command.missileTransfers?.length)fail('Surprised ship has no usable reactor power');shutdown=false;deactivated=isCapacitorHull(hull)?[]:Object.keys(systemPower).filter(id=>!e.destroyedSystems.includes(id));}
  else if(t.campaignReadiness&&!isCapacitorHull(hull))deactivated=[...new Set([...deactivated,...inactiveCruiseWeapons(t).filter(id=>!e.destroyedSystems.includes(id)&&Object.hasOwn(systemPower,id))])];
  if(e.shadowCloud?.consecutive>0&&(extraEW||command.extraJumpRecharge))fail('Energy Damping Field prevents extra EW and jump recharge purchases');
  if(isCapacitorHull(hull)){
   if(!Array.isArray(deactivated)||deactivated.length||command.doubleArm?.length||Object.keys(command.tractorReserve??{}).length||Object.keys(command.guardianModes??{}).length||command.missileTransfers?.length)fail('Unsupported capacitor system order');
   const prepared=prepareVorlonAllocation({hull,trial:t,turn:s.turn,condition:e,shutdown,purchasedThrust,extraEW,extraJumpRecharge:command.extraJumpRecharge??0});
   let n={...t,...(prepared.jump?{jump:prepared.jump}:{}),vorlonPower:prepared.state,powerAllocation:prepared.allocation};
   if(t.jump?.maintaining){const p=s.jumpPoints?.find(p=>p.shipId===ship.id&&p.status==='open');if(!p)fail('Missing maintained jump point');
    let paid=false;try{const cost=vorlonJumpCost(hull,n,s.turn);if(!p.forcedClose&&!p.disrupted&&!e.shipDestroyed&&!e.powerOff&&!e.shadowCloud?.drainJumpDrive&&capacitorCharge(n.vorlonPower)>=cost&&n.powerAllocation.unusedPower>=cost){n=payVorlonJump(hull,n,s.turn);n.powerAllocation={...n.powerAllocation,unusedPower:n.powerAllocation.unusedPower-cost};paid=true;}}catch(err){if(!(err instanceof RangeError))throw err;}
    if(!paid){ship.private_state.trial=n;closePoint(s,p,'Insufficient Maintenance Capacitor Power');n=ship.private_state.trial;}
   }
   n=projectTrial(n,s.turn);
   ship.private_state.trial=n;record(s,'power_committed',{shipId:ship.id,allocation:{turn:s.turn,deactivated:prepared.allocation.deactivated,capacitorShutdown:prepared.allocation.capacitorShutdown,...(prepared.allocation.campaignRestricted?{campaignRestricted:true}:{})}});lock();
   if(!checkVictory(s)&&!surrenderPrompt(s)&&members(s).every(p=>s.locks[p]))next(s,'initiative');return true;
  }
  if(command.extraJumpRecharge!==undefined&&command.extraJumpRecharge!==0)fail('Advanced jump recharge requires a reviewed capacitor drive');
  const guardians=modeSwitchingMounts(hull).filter(m=>!e.destroyedSystems.includes(m.id));
  const requestedModes=command.guardianModes??{};
  if(!requestedModes||Array.isArray(requestedModes)||typeof requestedModes!=='object'||Object.keys(requestedModes).some(id=>!guardians.some(m=>m.id===id)))fail('Invalid Guardian Array mounts');
  for(const mount of guardians){
   const mode=guardianPowerMode(t,s.turn,requestedModes[mount.id]??command.guardianMode,mount.id,hull.weapons.find(w=>w.id===mount.weaponId));
   t.guardianModes={...t.guardianModes,[mount.id]:mode};
   if(mount.id==='guardian')t.guardianMode=mode;
   if(mode.mode==='switching')deactivated=[...new Set([...deactivated,mount.id])];
  }
  if(s.operations&&t.jump?.maintaining){const forced=jumpMaintenanceDeactivations(hull,systemPower,e.destroyedSystems);deactivated=[...new Set([...deactivated,...forced])];if(purchasedThrust||extraEW)fail('Maintaining a jump point uses all spare power');}
  if(s.operations&&jumpEngine&&deactivated.includes(jumpEngine.id)&&!(t.campaignReadiness?.mode==='surprised'&&s.turn<=5)&&!jumpDeactivationStatus(hull,t).allowed)fail(jumpDeactivationStatus(hull,t).reason);
  if(!int(purchasedThrust)||!int(extraEW)||!Array.isArray(deactivated)||new Set(deactivated).size!==deactivated.length||deactivated.some(id=>!Object.hasOwn(systemPower,id)||e.destroyedSystems.includes(id))||typeof shutdown!=='boolean')fail('Invalid power allocation');
  if(purchasedThrust&&(isStarbase(hull)||isOrbitalSatellite(hull)||e.commandDisabled||e.engineShort||e.destroyedSystems.includes(engineSystem(hull)?.id??'engine')))fail('This engine cannot purchase thrust');
  if(extraEW&&(hasMultipleSensors(hull)?e.commandDisabled||e.powerOff||!boostableSensor(hull,sensorArrayStates(hull,t,{destroyedSystems:e.destroyedSystems,deactivated})):deactivated.includes(sensorSystem(hull)?.id??'sensors')||e.sensorStrength===0))fail('Inactive sensors cannot purchase EW');
  const prepared=prepareShipPower({hull,trial:t,turn:s.turn,deactivated,destroyedSystems:e.destroyedSystems,reactorLoss:e.reactorLoss,purchasedThrust,extraEW,shutdown,maintainingJump:!!(s.operations&&t.jump?.maintaining),doubleArm:command.doubleArm??[],tractorReserve:command.tractorReserve??{},activeGraviticShields:command.activeGraviticShields,regenerativeOrders:command.regenerativeOrders,shutdownReactors:command.shutdownReactors??[]});
  const reactorShutdown=prepared.allocation.reactorShutdown;
  if(command.warpDeparture&&reactorShutdown)fail('Warp departure requires reactor power');
  if(isStarbase(hull)&&!reactorShutdown){resolveBaseContainment(s,ship,t,hull,die,prepared.allocation.shutdownReactors);e=effectiveCondition(t,s.turn);}
  if(!isStarbase(hull)&&!reactorShutdown&&reactorOverloadAllowed(hull)&&t.condition.effects.containmentBreach){const marked=t.condition.damage.tracks.reactor.marked,chance=reactorContainmentChance(hull,marked),roll=scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Reactor Containment Check',...(chameleonDisguised(t.chameleon)?{privateTo:ship.owner_id}:{}),presentation:thresholdExplanation({title:'Reactor Containment Results',threshold:chance,lines:['Containment Breach; Reactor Remains Powered','Reactor Damage Boxes: '+marked,'Explosion Risk: '+chance+'%'],success:'Reactor Explodes; Ship Destroyed',failure:'Reactor Survives This Check'})})(100);record(s,'containment_check',{shipId:ship.id,roll,chance});if(roll<=chance){t.condition.damage.tracks.reactor.marked=hull.scs.systems.find(x=>x.id==='reactor').boxes;t.condition.damage.shipDestroyed=true;record(s,'reactor_explosion',{shipId:ship.id});}}
  const inactive=prepared.allocation.deactivated;
  if(s.operations&&jumpEngine){const powered=!reactorShutdown&&!inactive.includes(jumpEngine.id)&&!e.destroyedSystems.includes(jumpEngine.id);if(powered&&t.jump.powered===false)t.jump.readyTurn=jumpRechargeAfterShutdown(hull,s.turn);t.jump.powered=powered;if(!powered){const p=s.jumpPoints?.find(x=>x.shipId===ship.id&&x.status!=='closed');if(p)closePoint(s,p,'Jump Engine Unpowered');t.jump.maintaining=false;}}
  const previous=t.powerAllocation?.deactivated||[];
  for(const m of hull.weaponMounts)if(inactive.includes(m.id)||previous.includes(m.id))for(const h of Object.values(t.weaponReadiness[m.id]??{})){h.lastActivatedTurn=s.turn;h.lastFiredTurn=s.turn-1;}
  if(Object.hasOwn(command,'apparentWeaponStatus'))t.chameleon=setChameleonSignature(t.chameleon,hullProfile(t.chameleon?.disguiseHullId),command.apparentWeaponStatus);
  if(Object.hasOwn(command,'apparentDefenceDeactivated')||Object.hasOwn(command,'apparentActiveGraviticShields')||chameleonDisguised(t.chameleon)&&t.chameleon.apparentDefences?.advancedSystems?.graviticGenerators)t.chameleon=commitCSSDefencePower(t.chameleon,hullProfile(t.chameleon?.disguiseHullId),s.turn,command.apparentDefenceDeactivated??t.chameleon?.apparentDefences?.deactivated??[],command.apparentActiveGraviticShields);
  t.powerAllocation=prepared.allocation;
  if(prepared.regenerativeShields)t.condition.damage.regenerativeShields=prepared.regenerativeShields;
  t=commitShipMissileTransfers(hull,t,s.turn,command.missileTransfers??[],e,prepared.allocation);
  t=powerBallisticLaunchers(t,hull,s.turn,t.powerAllocation,e.destroyedSystems);
  if(prepared.advancedSystems)t.advancedSystems=prepared.advancedSystems;
  t=projectTrial(t,s.turn);ship.private_state.trial=t;refreshTractorLinks(s,{checkPower:true,sourceId:ship.id});record(s,'power_committed',{shipId:ship.id,allocation:publicPowerJournal(t.powerAllocation)});lock();
  if(!checkVictory(s)&&!surrenderPrompt(s)&&members(s).every(p=>s.locks[p]))next(s,'initiative');
 }else return false;
 return true;
}
