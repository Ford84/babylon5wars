import {psiEffectsAt} from './shadow-special-scenarios.mjs';
import {hasShadowDiffusers,diffuserDischargeOptions,dischargeShadowDiffusers,refreshDiffuserRatings} from './shadow-diffusers.mjs';
import {beginShadowPilotTurn} from './shadow-stage1.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {hasFighterPetals,fighterPetalsOpen,setFighterPetals} from './vorlon-fighter-petals.mjs';
import {hasVorlonShipPetals,petalsOpen,setShipPetals} from './vorlon-ship-petals.mjs';
import {vorlonRepairCondition} from './vorlon-power.mjs';
import {restoreCompletedCriticals} from './critical-repair.mjs';
// Ordinary self-repair in Appendix A's Adjust Ship Systems segment.
// The actual hull and damage state always come from the server.
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from './self-repair.mjs';
const trial=ship=>ship.private_state.trial;
const defaults={profile:hullProfile,live:(ship,turn)=>!ship.withdrawn&&!effectiveCondition(trial(ship),turn).shipDestroyed,project:projectTrial};
// Dependency injection is for focused tests, not accepted from battle commands.
export function snapshotRepairTurn(s,deps=defaults){
 for(const ship of s.ships){
  if(!deps.live(ship,s.turn))continue;
  const t=trial(ship),h=deps.profile(t.libraryId);
  if(h)t.condition=beginSelfRepairTurn(h,beginShadowPilotTurn(h,t.condition,s.turn),s.turn);
 }
}
function eligibleShips(s,deps){
 return s.ships.filter(ship=>deps.live(ship,s.turn)).flatMap(ship=>{
  const t=trial(ship),h=deps.profile(t.libraryId);
  if(!h)return [];
  // A legacy battle without a current snapshot cannot repair this turn.
  const options=selfRepairOptions(h,vorlonRepairCondition(h,t,s.turn),s.turn).filter(o=>o.available>0&&(o.targets.length||o.criticals.length));
  const petals=hasVorlonShipPetals(h)&&t.condition.selfRepair?.turn===s.turn&&!t.condition.selfRepair.committed;
  const diffusers=diffuserDischargeOptions(h,t.condition.damage,s.turn,{telepathLocked:!!psiEffectsAt(t.condition.damage,s.turn)?.diffuserBleedBlocked});
  return options.length||petals||diffusers.length?[{ship,options,...(petals?{petalsOpen:petalsOpen(h,t.condition.damage)}:{}),...(diffusers.length?{diffuserDischarges:diffusers}:{})}]:[];
 });
}
function eligibleFighters(s){
 return (s.fighterFlights??[]).filter(f=>f.status==='deployed'&&f.petalAdjustmentTurn!==s.turn&&['vorlon-heavy-fighter-v2-2e-sf','vorlon-assault-fighter-v2-2e-sf2'].includes(f.flightType)).filter(f=>{
  const d=fighterFlightData(f.flightType);
  return hasFighterPetals(d)&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut&&x.damage<d.structureBoxes);
 });
}
export function repairActors(s,deps=defaults){
 return [...new Set([...eligibleShips(s,deps).map(({ship})=>ship.owner_id),...eligibleFighters(s).map(f=>f.owner_id)])];
}
export function repairOptionsForOwner(s,ownerId,deps=defaults){
 return [...eligibleShips(s,deps).filter(({ship})=>ship.owner_id===ownerId).map(({ship,options,...special})=>({shipId:ship.id,label:ship.label,systems:options,...special})),...eligibleFighters(s).filter(f=>f.owner_id===ownerId).map(f=>({shipId:f.id,label:f.label,systems:[],fighterPetals:true,petalsOpen:fighterPetalsOpen(f,fighterFlightData(f.flightType))}))];
}
export function commitRepairOrders(s,ownerId,command,deps=defaults){
 if(s.phase!=='adjust'||s.status!=='active')throw new RangeError('Self-repair is only available during Adjust Ship Systems');
 const flight=eligibleFighters(s).find(f=>f.id===command.shipId&&f.owner_id===ownerId);
 if(flight){
  if(!Array.isArray(command.allocations)||command.allocations.length||Object.hasOwn(command,'diffuserDischarges')||Object.hasOwn(command,'petalsOpen')&&typeof command.petalsOpen!=='boolean')throw new RangeError('Invalid fighter adjustment');
  const data=fighterFlightData(flight.flightType),open=command.petalsOpen??fighterPetalsOpen(flight,data);
  Object.assign(flight,setFighterPetals(flight,data,open,s.turn));
  s.journal.push({turn:s.turn,phase:s.phase,type:'fighter_petals_adjusted',flightId:flight.id,petalsOpen:open});
  return;
 }
 const entry=eligibleShips(s,deps).find(({ship})=>ship.id===command.shipId&&ship.owner_id===ownerId);
 if(!entry)throw new RangeError('Choose your eligible ship for self-repair');
 const ship=entry.ship,t=trial(ship),h=deps.profile(t.libraryId);
 if(Object.hasOwn(command,'petalsOpen')&&(!Object.hasOwn(entry,'petalsOpen')||typeof command.petalsOpen!=='boolean'))throw new RangeError('Petal adjustment unavailable');
 if(!Array.isArray(command.allocations))throw new RangeError('Invalid repair allocation');
 if(Object.hasOwn(command,'diffuserDischarges')&&!Object.hasOwn(entry,'diffuserDischarges'))throw new RangeError('Diffuser discharge unavailable');
 const repairCondition=vorlonRepairCondition(h,t,s.turn);
 const repairAvailable=repairCondition.selfRepair?.turn===s.turn&&!repairCondition.selfRepair.committed;
 if(!repairAvailable&&command.allocations.length)throw new RangeError('No repair allocation available');
 const condition=repairAvailable?applySelfRepair(h,repairCondition,s.turn,command.allocations):structuredClone(repairCondition);
 // Discharge options were snapshotted before repair; newly restored devices
 // cannot be added to the same command. Preserve original eligibility.
 if(entry.diffuserDischarges){const requested=command.diffuserDischarges??[];condition.damage.shadowDiffusers=dischargeShadowDiffusers(h,t.condition.damage,s.turn,requested,{telepathLocked:!!psiEffectsAt(t.condition.damage,s.turn)?.diffuserBleedBlocked}).shadowDiffusers;}
 if(Object.hasOwn(command,'petalsOpen'))condition.damage=setShipPetals(h,condition.damage,command.petalsOpen);
 // No state or journal mutation until validation and projection succeed.
 const repaired=restoreCompletedCriticals(t,{...structuredClone(t),condition});
 if(hasShadowDiffusers(h))repaired.condition.damage=refreshDiffuserRatings(h,repaired.condition.damage);
 const n=deps.project(repaired,s.turn);
 ship.private_state.trial=n;
 s.journal.push({turn:s.turn,phase:s.phase,type:'self_repair_committed',shipId:ship.id,repairs:command.allocations.map(a=>(a.criticalId!==undefined?{repairSystemId:a.repairSystemId,criticalId:a.criticalId,points:a.points,...(()=>{const h=condition.repairCriticals.find(x=>x.id===a.criticalId);return {systemId:h.systemId,label:h.label,paid:h.paid,cost:h.cost,completed:h.completedTurn===s.turn};})()}:{repairSystemId:a.repairSystemId,systemId:a.systemId,boxes:a.boxes})),declined:command.allocations.length===0,...(entry.diffuserDischarges?{diffuserDischarges:command.diffuserDischarges??[]}:{}),...(Object.hasOwn(command,'petalsOpen')?{petalsOpen:command.petalsOpen}:{})});
}
