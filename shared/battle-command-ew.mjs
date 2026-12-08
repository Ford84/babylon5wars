import {graviticShieldConfig,commitShieldProjectors} from './gravitic-shields.mjs';
import {apparentAdaptiveArmour,commitCSSAdaptiveEW} from './chameleon-defences.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {purchasedUsableEW} from './sensor-arrays.mjs';
import {isLightCombatVessel,validateLcvEW} from './lcv-rules.mjs';
import {chooseCommandSystem,hasBackupCommand} from './command-systems.mjs';
import {commitAdaptiveDecision} from './advanced-defences.mjs';
import {elintBudget,validateElint,fixedEWForUnits,selectDisruption} from './elint.mjs';
import {hullProfile} from './vorchar.mjs';
import {activeShuttles,activeFighterFlights} from './vorchan-operations.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handleEw(s,playerId,command,die,{ship,t,e,lock},context){
 const {attackShips,finishEW,beginJump}=context;
 if(command.type==='ew'&&s.phase==='ew_commit'){
  const hull=hullProfile(t.libraryId),preview=chooseCommandSystem(hull,t,command.commandSystemId);
  e=effectiveCondition(preview,s.turn);
  const defensive=command.defensive??0,offensive=command.offensive??{},available=e.sensorStrength+purchasedUsableEW(e,t.powerAllocation);
  const ewTargets=[...s.ships.filter(x=>live(x,s.turn)),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight'})),...activeFighterFlights(s).filter(x=>x.owner_id!==playerId)];
  if(!int(defensive)||!offensive||Array.isArray(offensive)||typeof offensive!=='object'||Object.entries(offensive).some(([id,v])=>!int(v)||!ewTargets.some(x=>x.id===id&&x.id!==ship.id&&(x.owner_id!==playerId||hullProfile(t.libraryId).elint))))fail('Invalid EW allocation');
  const elint=validateElint({ship,units:attackShips(s),offensive,elint:command.elint||{},fixed:!!e.ewLock});
  const attack=Object.values(offensive).reduce((a,b)=>a+b,0),reserved=command.closeCombatReserve??0,spent=defensive+attack+elintBudget(elint)+reserved;
  if(!int(reserved)||e.ewLock&&reserved)fail('Invalid CCEW reserve');
  if(spent>available||e.offensiveLimited&&attack>Math.floor(available/2))fail('EW exceeds the current sensor or command limit');
  if(isLightCombatVessel(hull)&&!e.ewLock)validateLcvEW({available,offensive,defensive,closeCombat:reserved,other:elintBudget(elint),offensiveCap:e.offensiveLimited?Math.floor(available/2):available});
  if(e.ewLock){
   const previous=fixedEWForUnits(e.ewLock,attackShips(s)),targets=new Set(ewTargets.map(x=>x.id));
   const lost=Object.entries(previous.offensive).filter(([id])=>!targets.has(id)).reduce((n,[,v])=>n+v,0);
   const priorOffensive=Object.values(previous.offensive).reduce((a,b)=>a+b,0),maximumOffensive=e.offensiveLimited?Math.min(priorOffensive,Math.floor(available/2)):priorOffensive;
   const original=previous.defensive+maximumOffensive+elintBudget(previous.elint);
   const pe=previous.elint||{};if(elint.blanket>(pe.blanket||0)||['defensive','disruption'].some(k=>Object.entries(elint[k]).some(([id,n])=>n>(pe[k]?.[id]||0))))fail('Command damage fixes ELINT allocations too');
   if(defensive>previous.defensive+lost||Object.entries(offensive).some(([id,v])=>v>(previous.offensive[id]||0))||spent!==Math.min(available,original))fail('Command damage fixes last turn’s EW; reduce allocations only if current output requires it');
  }
  if(chameleonDisguised(t.chameleon)&&apparentAdaptiveArmour(t.chameleon))t.chameleon=commitCSSAdaptiveEW(t.chameleon,hullProfile(t.chameleon.disguiseHullId),s.turn,command.apparentAdaptiveArmour??{});
  else if(Object.hasOwn(command,'apparentAdaptiveArmour'))fail('No active apparent adaptive armour');
  const shieldConfig=graviticShieldConfig(hull);
  if(shieldConfig||Object.hasOwn(command,'shieldProjectors'))t.advancedSystems=commitShieldProjectors(shieldConfig,t.advancedSystems,t.powerAllocation,{turn:s.turn,orders:command.shieldProjectors??{},source:ship,targets:attackShips(s).map(u=>({...u,enormous:hullProfile(u.private_state?.trial?.libraryId)?.class==='enormous'})),dead:e.destroyedSystems});
  commitAdaptiveDecision(t,s.turn,command.adaptiveArmour??{});
  if(t.advancedSystems?.adaptiveArmour)record(s,'adaptive_armour_allocated',{shipId:ship.id,allocated:{...t.advancedSystems.adaptiveArmour.allocated}});
  t.ewAllocation={turn:s.turn,...(hasBackupCommand(hull)?{commandSystemId:preview.activeCommandSystemId}:{}),defensive,offensive,elint,available,closeCombatReserve:reserved,unallocated:available-spent};record(s,'ew_committed',{shipId:ship.id});lock();
  if(members(s).every(p=>s.locks[p])){finishEW(s,die);}
 }else if(command.type==='elint-disrupt'&&s.phase==='ew_disruption'){
  const pending=s.elintDisruptions.find(x=>x.removed===null);
  if(!pending||pending.actorId!==playerId||pending.scoutId!==command.scoutId||pending.targetId!==command.targetId)fail('This ELINT prompt has changed');
  pending.removed=selectDisruption(pending,command.removed);record(s,'elint_disruption_selected',{...pending});
  if(s.elintDisruptions.every(x=>x.removed!==null))beginJump(s,die);
 }else return false;
 return true;
}
