import {surpriseRestricted} from './campaign-readiness.mjs';
// Server-owned, separate structure-only substep of Adjust Ship Systems.
// No registered ship receives this capability implicitly.
import {structureRepairSystems,beginStructureRepairTurn,structureRepairBudgets,structureRepairTargets,applyStructureRepair} from './structure-self-repair.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {hexDistance} from './phases.mjs';
const trial=u=>u.private_state.trial;
const fail=msg=>{throw new RangeError(msg);};
const positive=n=>Number.isSafeInteger(n)&&n>0;
const live=(s,u,deps)=>!u.escaped&&!u.withdrawn&&deps.live(u,s.turn);
const inRange=(a,b)=>[a.q,a.r,b.q,b.r].every(Number.isFinite)&&hexDistance(a,b)<=5;
const readyCraft=(s,u)=>u.status==='deployed'&&u.escapedTurn!==s.turn&&!u.withdrawn&&!u.escaped&&!u.capturedBy;
const targetKey=t=>JSON.stringify([t.targetUnitId,t.systemId??null,t.slot??null]);
export function snapshotStructureRepairTurn(s,deps){
 // No extra saved fields for battles without the printed specialist system.
 if(!s.ships.some(u=>live(s,u,deps)&&structureRepairSystems(deps.profile(trial(u).libraryId)).length))return;
 for(const u of s.ships.filter(u=>live(s,u,deps)))trial(u).condition=beginStructureRepairTurn(trial(u).condition,s.turn);
}
export function structureRepairEntries(s,deps){
 // CSS private apparent-state replay has not accepted this specialist system.
 // Source hull activation remains separately gated by importer review.
 if(s.ships.some(u=>trial(u)?.chameleon))return [];
 return s.ships.filter(u=>live(s,u,deps)).flatMap(ship=>{
  if(surpriseRestricted(trial(ship),s.turn))return [];
  const h=deps.profile(trial(ship).libraryId),condition=trial(ship).condition,budgets=structureRepairBudgets(h,condition,s.turn);
  if(!budgets.length)return [];
  const canLoan=h.class==='capital';
  const eligible=u=>u.owner_id===ship.owner_id&&(u.id===ship.id||canLoan&&inRange(ship,u));
  const targets=s.ships.filter(u=>eligible(u)&&live(s,u,deps)).flatMap(u=>structureRepairTargets(deps.profile(trial(u).libraryId),trial(u).condition,s.turn).map(t=>({...t,targetUnitId:u.id,label:u.label+' · '+t.label})));
  if(canLoan){
   for(const f of (s.fighterFlights??[]).filter(u=>eligible(u)&&readyCraft(s,u))){
    const d=(deps.fighterData??fighterFlightData)(f.flightType);
    for(const x of f.fighters)if(!x.destroyed&&!x.droppedOut&&!x.lost&&positive(x.damage)&&x.damage<d.structureBoxes)targets.push({targetUnitId:f.id,slot:x.slot,boxes:x.damage,label:f.label+' · Fighter '+x.slot});
   }
   for(const u of (s.shuttles??[]).filter(u=>eligible(u)&&readyCraft(s,u)&&!u.podAttachment)){
    const cap=(deps.shuttleBoxes??shuttleBoxes)(u);
    if(positive(u.damage)&&u.damage<cap)targets.push({targetUnitId:u.id,boxes:u.damage,label:u.label+' · Structure'});
   }
  }
  if(!targets.length)return [];
  return [{shipId:ship.id,label:ship.label,structureRepair:true,systems:budgets.map(b=>({...b,targets:targets.map(t=>({...t})),criticals:[]}))}];
 });
}
// Validate against current authoritative options, then perform all allocations
// atomically on a copy. No player may supply damage snapshots or budgets.
export function commitStructureRepairOrders(s,ownerId,command,deps){
 if(s.phase!=='adjust'||s.status!=='active'||!Array.isArray(command.allocations)||Object.hasOwn(command,'petalsOpen'))fail('Invalid structure repair command');
 const source=s.ships.find(u=>u.id===command.shipId&&u.owner_id===ownerId);
 const option=source&&structureRepairEntries(s,deps).find(o=>o.shipId===source.id);
 if(!option)fail('Choose your eligible structure repair ship');
 const sourceUsed=new Map(),targetUsed=new Map(),approved=[];
 for(const a of command.allocations){
  if(!a||!positive(a.boxes)||Object.keys(a).some(k=>!['repairSystemId','targetUnitId','systemId','slot','boxes'].includes(k)))fail('Invalid structure repair allocation');
  const sys=option.systems.find(x=>x.systemId===a.repairSystemId);
  const row=sys?.targets.find(t=>targetKey(t)===targetKey(a));
  if(!row)fail('Ineligible structure repair target');
  const k=targetKey(row),su=(sourceUsed.get(sys.systemId)??0)+a.boxes,tu=(targetUsed.get(k)??0)+a.boxes;
  if(su>sys.available||tu>row.boxes)fail('Structure repair budget exceeded');
  sourceUsed.set(sys.systemId,su);targetUsed.set(k,tu);approved.push({...a});
 }
 const n=structuredClone(s),changed=new Set([source.id]);
 for(const a of approved){
  const target=n.ships.find(u=>u.id===a.targetUnitId);
  if(target){
   const t=trial(target);
   t.condition=applyStructureRepair(deps.profile(t.libraryId),t.condition,s.turn,a.systemId,a.boxes);
   changed.add(target.id);
  }else if(a.slot!==undefined){
   const f=n.fighterFlights.find(u=>u.id===a.targetUnitId),x=f.fighters.find(x=>x.slot===a.slot);
   x.damage-=a.boxes; // No change to dropout, criticals, pilots or ammo.
  }else{
   n.shuttles.find(u=>u.id===a.targetUnitId).damage-=a.boxes;
  }
 }
 trial(n.ships.find(u=>u.id===source.id)).condition.structureRepair.committed=true;
 for(const u of n.ships.filter(u=>changed.has(u.id)))u.private_state.trial=deps.project(trial(u),s.turn);
 n.journal.push({turn:s.turn,phase:s.phase,type:'structure_repair_committed',shipId:source.id,repairs:approved,declined:approved.length===0});
 Object.assign(s,n);
}
// Deterministic AI policy uses only server-issued choices.
export function allocateStructureRepair(option){
 const allocations=[],usage=new Map();
 for(const sys of option.systems){
  let left=sys.available;
  for(const t of [...sys.targets].sort((a,b)=>b.boxes-a.boxes||targetKey(a).localeCompare(targetKey(b)))){
   const k=targetKey(t),n=Math.min(left,t.boxes-(usage.get(k)??0));
   if(n<=0)continue;
   allocations.push({repairSystemId:sys.systemId,targetUnitId:t.targetUnitId,...(t.systemId!==undefined?{systemId:t.systemId}:{}),...(t.slot!==undefined?{slot:t.slot}:{}),boxes:n});
   usage.set(k,(usage.get(k)??0)+n);left-=n;
  }
 }
 return allocations;
}
