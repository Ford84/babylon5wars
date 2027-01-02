import {compulsoryEWForHull,validateCompulsoryDefensiveEW} from './compulsory-defensive-ew.mjs';
import {validateElintSensorSpend} from './confederation-sensors.mjs';
import {validateBattleMineEW,commitBattleMineEW} from './battle-minefield.mjs';
import {assertNpcHostileTargets,npcAttackAllowed} from './battle-ai-scenario.mjs';
import {individualFighterEW} from './elint.mjs';
import {commitFighterAdaptiveEW} from './fighter-advanced-defences.mjs';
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
import {reserveMeteorDefence} from './terrain-meteor-defence.mjs';
import {inDarkMatter,darkMatterLockMultiplier,darkMatterOffensiveCost} from './dark-matter-battle.mjs';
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
  const defensive=command.defensive??0,offensive=command.offensive??{},pingEW=command.pingEW??0,ordinaryAvailable=e.sensorStrength+purchasedUsableEW(e,t.powerAllocation),available=ordinaryAvailable+(e.elintSensorStrength??0);
  if(!int(pingEW)||pingEW>available||pingEW>0&&!inDarkMatter(s,ship))fail('Invalid dark-matter ping allocation');
  if(s.scenario?.terrainType==='nebula'&&(defensive>0||pingEW>0||Object.values(offensive).some(n=>n>0)||Object.keys(command.elint??{}).length||command.closeCombatReserve>0||Object.keys(command.shieldProjectors??{}).length||Object.keys(command.adaptiveArmour??{}).length||Object.keys(command.apparentAdaptiveArmour??{}).length))fail('Nebula conditions prevent EW allocations');
  const ewTargets=[...s.ships.filter(x=>live(x,s.turn)),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight'})),...activeFighterFlights(s).filter(x=>x.owner_id!==playerId||hullProfile(t.libraryId)?.elint&&individualFighterEW(x))];
  if(!int(defensive)||!offensive||Array.isArray(offensive)||typeof offensive!=='object'||Object.entries(offensive).some(([id,v])=>!int(v)||!ewTargets.some(x=>x.id===id&&x.id!==ship.id&&(x.owner_id!==playerId||hullProfile(t.libraryId).elint))))fail('Invalid EW allocation');
  validateCompulsoryDefensiveEW(defensive,compulsoryEWForHull(hull,preview,{available:ordinaryAvailable,terrainType:s.scenario?.terrainType,ewLock:e.ewLock}));
  if(s.scenario?.npcScenario)assertNpcHostileTargets(s.scenario.npcScenario,playerId,Object.entries(offensive).filter(([id,n])=>n>0&&ewTargets.find(x=>x.id===id)?.owner_id!==playerId).map(([id])=>id),ewTargets);
  const elint=validateElint({ship,units:attackShips(s),offensive,elint:command.elint||{},fixed:!!e.ewLock});
  if(s.scenario?.npcScenario)assertNpcHostileTargets(s.scenario.npcScenario,playerId,Object.keys(elint.disruption??{}),attackShips(s));
  const attack=Object.values(offensive).reduce((a,b)=>a+b,0),attackCost=darkMatterOffensiveCost(s,playerId,offensive,ewTargets,s.turn);if(attackCost===null)fail('Cannot lock onto a unit that has not been detected in dark matter');const reserved=command.closeCombatReserve??0,mineEW=validateBattleMineEW(s,ship,command,available,{ewLocked:!!e.ewLock,offensiveLimit:e.offensiveLimited?Math.floor(available/2):available,offensiveSpent:attackCost}),spent=defensive+attackCost+elintBudget(elint)+reserved+pingEW+mineEW.spent;
  if(!int(reserved)||e.ewLock&&reserved)fail('Invalid CCEW reserve');
  if(hull.confederationSensors?.verified){
   const support=elintBudget(elint)+Object.entries(offensive).filter(([id])=>ewTargets.some(u=>u.id===id&&u.owner_id===playerId)).reduce((n,[,v])=>n+v,0);
   validateElintSensorSpend({ordinary:ordinaryAvailable,pod:e.elintSensorStrength??0,personal:spent-support,support});
  }
  if(spent>available||e.offensiveLimited&&attackCost>Math.floor(available/2))fail('EW exceeds the current sensor or command limit');
  if(isLightCombatVessel(hull)&&!e.ewLock){const weightedOffensive=Object.fromEntries(Object.entries(offensive).map(([id,n])=>[id,n*darkMatterLockMultiplier(s,playerId,ewTargets.find(x=>x.id===id),s.turn)]));for(const [id,n] of Object.entries(mineEW.mineLocks))weightedOffensive['mine:'+id]=n;validateLcvEW({available,offensive:weightedOffensive,defensive,closeCombat:reserved,other:elintBudget(elint)+pingEW+mineEW.mineDetection,offensiveCap:s.scenario?.npcScenario&&!ewTargets.some(x=>x.owner_id!==playerId&&npcAttackAllowed(s,playerId,x.owner_id))?0:e.offensiveLimited?Math.floor(available/2):available});}
  if(e.ewLock){
   const previous=fixedEWForUnits(e.ewLock,attackShips(s)),targets=new Set(ewTargets.map(x=>x.id));
   const lost=Object.entries(previous.offensive).filter(([id])=>!targets.has(id)).reduce((n,[id,v])=>n+v*darkMatterLockMultiplier(s,playerId,ewTargets.find(x=>x.id===id),s.turn),0);
   const priorOffensive=darkMatterOffensiveCost(s,playerId,previous.offensive,ewTargets,s.turn)??0,maximumOffensive=e.offensiveLimited?Math.min(priorOffensive,Math.floor(available/2)):priorOffensive;
   const previousPing=t.ewAllocation?.pingEW??0,original=previous.defensive+maximumOffensive+elintBudget(previous.elint)+previousPing;
   if(pingEW>previousPing)fail('Command damage fixes the previous sensor-ping allocation');
   const pe=previous.elint||{};if(elint.blanket>(pe.blanket||0)||['defensive','disruption'].some(k=>Object.entries(elint[k]).some(([id,n])=>n>(pe[k]?.[id]||0))))fail('Command damage fixes ELINT allocations too');
   if(defensive>previous.defensive+lost||Object.entries(offensive).some(([id,v])=>v>(previous.offensive[id]||0))||spent!==Math.min(available,original))fail('Command damage fixes last turn’s EW; reduce allocations only if current output requires it');
  }
  if(chameleonDisguised(t.chameleon)&&apparentAdaptiveArmour(t.chameleon))t.chameleon=commitCSSAdaptiveEW(t.chameleon,hullProfile(t.chameleon.disguiseHullId),s.turn,command.apparentAdaptiveArmour??{});
  else if(Object.hasOwn(command,'apparentAdaptiveArmour'))fail('No active apparent adaptive armour');
  const shieldConfig=graviticShieldConfig(hull);
  if(shieldConfig||Object.hasOwn(command,'shieldProjectors'))t.advancedSystems=commitShieldProjectors(shieldConfig,t.advancedSystems,t.powerAllocation,{turn:s.turn,orders:command.shieldProjectors??{},source:ship,targets:attackShips(s).map(u=>({...u,enormous:hullProfile(u.private_state?.trial?.libraryId)?.class==='enormous'})),dead:e.destroyedSystems});
  commitFighterAdaptiveEW(s,playerId,command.fighterAdaptiveArmour??{});
  commitAdaptiveDecision(t,s.turn,command.adaptiveArmour??{});
  if(Object.hasOwn(command,'meteorDefence')){
   if(!(s.scenario?.terrainHazards??[]).some(h=>h.type==='meteor-swarm'))fail('This scenario has no meteor swarms');
   const reservation=reserveMeteorDefence({ship,hull,trial:t,turn:s.turn,orders:command.meteorDefence});
   record(s,'meteor_defence_reserved',{shipId:ship.id,gunCount:reservation.guns.length});
  }
  if(t.advancedSystems?.adaptiveArmour)record(s,'adaptive_armour_allocated',{shipId:ship.id,allocated:{...t.advancedSystems.adaptiveArmour.allocated}});
  commitBattleMineEW(s,ship,mineEW);
  t.ewAllocation={turn:s.turn,...(s.minefield?{mineDetection:mineEW.mineDetection,mineLockEW:mineEW.lockSpent??0}:{}),...(hasBackupCommand(hull)?{commandSystemId:preview.activeCommandSystemId}:{}),defensive,offensive,elint,available,closeCombatReserve:reserved,pingEW,unallocated:available-spent};record(s,'ew_committed',{shipId:ship.id});lock();
  if(members(s).every(p=>s.locks[p])){finishEW(s,die);}
 }else if(command.type==='elint-disrupt'&&s.phase==='ew_disruption'){
  const pending=s.elintDisruptions.find(x=>x.removed===null);
  if(!pending||pending.actorId!==playerId||pending.scoutId!==command.scoutId||pending.targetId!==command.targetId)fail('This ELINT prompt has changed');
  pending.removed=selectDisruption(pending,command.removed);record(s,'elint_disruption_selected',{...pending});
  if(s.elintDisruptions.every(x=>x.removed!==null))beginJump(s,die);
 }else return false;
 return true;
}
