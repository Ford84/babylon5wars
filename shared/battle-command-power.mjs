import {guardianPowerMode} from './guardian-array.mjs';
import {hullProfile} from './vorchar.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {extraEWCost} from './preturn.mjs';
import {effectiveCondition,projectTrial,systemPowerForHull} from './ship-condition.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handlePower(s,playerId,command,die,{ship,t,e,lock},context){
 const {checkVictory,next}=context;
 if(command.type==='power'&&s.phase==='power'){
  const hull=hullProfile(t.libraryId),systemPower=systemPowerForHull(hull.id);
  let {purchasedThrust=0,extraEW=0,deactivated=[],shutdown=false}=command;
  const guardians=hull.weaponMounts.filter(m=>m.weaponId==='guardian-array'&&!e.destroyedSystems.includes(m.id));
  const requestedModes=command.guardianModes??{};
  if(!requestedModes||Array.isArray(requestedModes)||typeof requestedModes!=='object'||Object.keys(requestedModes).some(id=>!guardians.some(m=>m.id===id)))fail('Invalid Guardian Array mounts');
  for(const mount of guardians){
   const mode=guardianPowerMode(t,s.turn,requestedModes[mount.id]??command.guardianMode,mount.id);
   t.guardianModes={...t.guardianModes,[mount.id]:mode};
   if(mount.id==='guardian')t.guardianMode=mode;
   if(mode.mode==='switching')deactivated=[...new Set([...deactivated,mount.id])];
  }
  if(s.operations&&t.jump?.maintaining){deactivated=[...new Set([...deactivated,...hull.weaponMounts.map(x=>x.id).filter(id=>!e.destroyedSystems.includes(id)),...[]])];if(purchasedThrust||extraEW)fail('Maintaining a jump point uses all spare power');}
  if(s.operations&&deactivated.includes('jump_aft_centre')&&t.condition.damage.tracks.jump_aft_centre.marked<=hull.scs.systems.find(system=>system.id==='jump_aft_centre').boxes/2)fail('The jump engine may only be deactivated when more than 50% damaged');
  if(!int(purchasedThrust)||!int(extraEW)||!Array.isArray(deactivated)||new Set(deactivated).size!==deactivated.length||deactivated.some(id=>!Object.hasOwn(systemPower,id)||e.destroyedSystems.includes(id))||typeof shutdown!=='boolean')fail('Invalid power allocation');
  if(purchasedThrust&&(e.commandDisabled||e.engineShort||e.destroyedSystems.includes('engine')))fail('This engine cannot purchase thrust');
  if(extraEW&&(deactivated.includes('sensors')||e.sensorStrength===0))fail('Inactive sensors cannot purchase EW');
  let reactorShutdown=shutdown||hull.extraPower+deactivated.reduce((n,id)=>n+systemPower[id],0)-e.reactorLoss<0;
  const available=reactorShutdown||s.operations&&t.jump?.maintaining?0:hull.extraPower+deactivated.reduce((n,id)=>n+systemPower[id],0)-e.reactorLoss;
  const thrustPower=Math.ceil(purchasedThrust*hull.engineEfficiency.power/hull.engineEfficiency.thrust);
  const spent=thrustPower+extraEWCost(hull.sensorStrength,extraEW);
  if(reactorShutdown&&(purchasedThrust||extraEW)||spent>available)fail('Power purchases exceed available reactor power');
  if(!reactorShutdown&&t.condition.effects.containmentBreach){const roll=die(100),chance=t.condition.damage.tracks.reactor.marked;record(s,'containment_check',{shipId:ship.id,roll,chance});if(roll<=chance){t.condition.damage.tracks.reactor.marked=12;record(s,'reactor_explosion',{shipId:ship.id});}}
  const inactive=reactorShutdown?Object.keys(systemPower).filter(id=>!e.destroyedSystems.includes(id)):deactivated;
  if(s.operations){const powered=!reactorShutdown&&!inactive.includes('jump_aft_centre');if(powered&&t.jump.powered===false)t.jump.readyTurn=s.turn+160;t.jump.powered=powered;if(!powered)t.jump.maintaining=false;}
  const previous=t.powerAllocation?.deactivated||[];
  for(const m of hull.weaponMounts)if(inactive.includes(m.id)||previous.includes(m.id))for(const h of Object.values(t.weaponReadiness[m.id])){h.lastActivatedTurn=s.turn;h.lastFiredTurn=s.turn-1;}
  t.powerAllocation={turn:s.turn,purchasedThrust,extraEW,deactivated:inactive,reactorShutdown,unusedPower:available-spent,availablePower:available,thrustPower,ewPower:extraEWCost(hull.sensorStrength,extraEW)};
  t=projectTrial(t,s.turn);ship.private_state.trial=t;record(s,'power_committed',{shipId:ship.id,allocation:t.powerAllocation});lock();
  if(!checkVictory(s)&&members(s).every(p=>s.locks[p]))next(s,'initiative');
 }else return false;
 return true;
}
