// Rules Compendium PDF pp237–239; Kitchen Sink §§7.4.16, 10.18.8–11.
// Server-owned equipment snapshots. Not a substitute for registered SCS or
// per-volley integration with the existing guided damage engine.
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const pos=n=>Number.isSafeInteger(n)&&n>0;
const id=s=>typeof s==='string'&&s.length>0;
const clone=x=>structuredClone(x);
const directions=['forward','aft','port','starboard'];
function lookup(xs,key,label){const x=xs.find(v=>v.id===key);check(x,'Unknown '+label);return x}
export function createDiffuserState({systems,segments}){
 check(Array.isArray(systems)&&systems.length&&systems.every(s=>id(s.id)&&pos(s.boxes)&&nat(s.dischargeRate)),'Invalid diffuser systems');
 check(new Set(systems.map(s=>s.id)).size===systems.length,'Duplicate diffuser system');
 check(Array.isArray(segments)&&segments.length&&segments.every(t=>id(t.id)&&systems.some(s=>s.id===t.systemId)&&directions.includes(t.side)&&pos(t.capacity)),'Invalid diffuser segments');
 check(new Set(segments.map(t=>t.id)).size===segments.length,'Duplicate segment');
 return {systems:systems.map(s=>({id:s.id,boxes:s.boxes,marked:0,dischargeRate:s.dischargeRate,lastDischargeTurn:0})),segments:segments.map(t=>({id:t.id,systemId:t.systemId,side:t.side,capacity:t.capacity,stored:0,destroyed:false})),indeterminateAspects:{}};
}
export function diffuserOptions(state,{turn,attackerId,side,indeterminate=false}){
 check(pos(turn)&&id(attackerId)&&directions.includes(side),'Invalid incoming aspect');
 const prior=state.indeterminateAspects?.[attackerId];
 if(indeterminate&&prior?.turn===turn)check(prior.side===side,'Use the same indeterminate aspect against this attacker this turn');
 return state.segments.filter(t=>!t.destroyed&&t.side===side&&t.stored<t.capacity&&state.systems.some(s=>s.id===t.systemId&&s.marked<s.boxes&&!s.repairLocked)).map(t=>({id:t.id,available:t.capacity-t.stored}));
}
export function absorbDiffuserVolley(state,{turn,attackerId,side,indeterminate=false,netDamage,segmentId=null,mode='standard'}){
 check(nat(netDamage)&&['standard','raking','flash','overkill'].includes(mode),'Invalid net volley');
 const s=clone(state),options=diffuserOptions(s,{turn,attackerId,side,indeterminate});
 if(indeterminate)s.indeterminateAspects={...s.indeterminateAspects,[attackerId]:{turn,side}};
 let absorbed=0;
 if(segmentId!==null){
  const choice=options.find(x=>x.id===segmentId);check(choice,'Segment unavailable for this volley or aspect');
  absorbed=Math.min(netDamage,choice.available);lookup(s.segments,segmentId,'segment').stored+=absorbed;
 }
 const remainder=netDamage-absorbed;
 return {state:s,absorbed,remainder,criticalEligible:remainder>0&&!(mode==='flash'&&segmentId!==null),remainderMode:!remainder?'none':mode==='flash'&&segmentId!==null?'new-volley':'original-system'};
}
export function damageDiffuserSystem(state,{systemId,marked}){
 const s=clone(state),system=lookup(s.systems,systemId,'diffuser');check(nat(marked)&&marked>=system.marked&&marked<=system.boxes,'Invalid diffuser damage');system.marked=marked;
 // A destroyed diffuser cannot absorb or discharge. Loss of connected
 // segment capacity is not itself a segment-destruction critical.
 return s;
}
export function dischargeDiffuser(state,{turn,systemId,orders}){
 const s=clone(state),system=lookup(s.systems,systemId,'diffuser');
 check(pos(turn)&&system.lastDischargeTurn<turn&&system.marked<system.boxes&&!system.repairLocked,'Diffuser cannot discharge');
 check(Array.isArray(orders)&&orders.every(o=>id(o.segmentId)&&pos(o.amount))&&new Set(orders.map(o=>o.segmentId)).size===orders.length,'Invalid discharge allocation');
 check(orders.reduce((n,o)=>n+o.amount,0)<=system.dischargeRate,'Discharge rating exceeded');
 for(const o of orders){const t=lookup(s.segments,o.segmentId,'segment');check(t.systemId===systemId&&!t.destroyed&&o.amount<=t.stored,'Invalid segment discharge');t.stored-=o.amount;}
 system.lastDischargeTurn=turn;return s;
}
export function diffuserCritical(state,{systemId,roll,destroySegments=[]}){
 check(Number.isSafeInteger(roll)&&roll>=1,'Invalid adjusted critical roll');
 const s=clone(state),system=lookup(s.systems,systemId,'diffuser'),active=s.segments.filter(t=>t.systemId===systemId&&!t.destroyed);
 const required=Math.min(active.length,roll<=10?0:roll>=25?2:1);
 check(Array.isArray(destroySegments)&&destroySegments.length===required&&new Set(destroySegments).size===required&&destroySegments.every(id=>active.some(t=>t.id===id)),'Choose the required attached segments');
 let painDamage=0;
 for(const t of active.filter(t=>destroySegments.includes(t.id))){painDamage+=t.capacity;t.destroyed=true;t.stored=0;}
 const dischargeLoss=roll<=15?0:roll<=19?1:roll<=24?2:3,capacityLoss=roll<=19?0:roll<=24?2:4;
 system.dischargeRate=Math.max(0,system.dischargeRate-dischargeLoss);
 for(const t of active.filter(t=>!t.destroyed)){
  t.capacity=Math.max(0,t.capacity-capacityLoss);
  // The source does not say excess stored energy immediately hits the hull.
  // Do not create new damage or silently discharge it; allow later bleeding.
 }
 return {state:s,painDamage,dischargeLoss,capacityLoss};
}
export function phasingSegmentsIntact(state){return state.segments.every(t=>!t.destroyed)&&state.systems.every(s=>s.marked<s.boxes&&!s.repairLocked);}
export function createIntegratedPilot(boxes){check(pos(boxes),'Invalid pilot boxes');return {boxes,wounds:0,damageByTurn:{},destroyed:false};}
export function recordIntegratedPilotDamage(state,{turn,penetratingDamage=0,destroyedSegmentCapacity=0,wounds=0}){
 check(pos(turn)&&nat(penetratingDamage)&&nat(destroyedSegmentCapacity)&&nat(wounds)&&state.wounds+wounds<=state.boxes,'Invalid integrated pilot damage');
 const s=clone(state);s.damageByTurn[turn]=(s.damageByTurn[turn]??0)+penetratingDamage+destroyedSegmentCapacity;s.wounds+=wounds;s.destroyed=s.wounds===s.boxes;return s;
}
export function integratedPilotCondition(state,turn,{painDivisor=10}={}){
 check(pos(turn)&&[10,20].includes(painDivisor),'Invalid pilot turn or pain threshold');
 const pain=Math.floor((state.damageByTurn[turn-1]??0)/painDivisor),penalty=pain+state.wounds;
 return {pain,wounds:state.wounds,fireModifier:-penalty,initiativeModifier:-penalty,freeThrustLoss:penalty,shipDestroyed:state.destroyed,woundsRepairable:false};
}
export function allocateBioDriveThrust({turn,thrusters,orders,previous=[]}){
 check(pos(turn)&&Array.isArray(thrusters)&&Array.isArray(orders)&&Array.isArray(previous),'Invalid bio-drive allocation');
 check(thrusters.every(t=>id(t.id)&&nat(t.rating)&&typeof t.destroyed==='boolean')&&new Set(thrusters.map(t=>t.id)).size===thrusters.length,'Invalid bio-thruster records');
 const assignments=new Map(previous.filter(o=>o.turn===turn).map(o=>[o.id,{...o}]));
 for(const o of orders){
  const t=lookup(thrusters,o.id,'bio-thruster');check(!t.destroyed&&directions.includes(o.direction)&&pos(o.amount),'Bio-thruster unavailable');
  const old=assignments.get(o.id);check(!old||old.direction===o.direction,'A bio-thruster may apply thrust in only one direction per turn');
  assignments.set(o.id,{id:o.id,turn,direction:o.direction,amount:(old?.amount??0)+o.amount});
 }
 const entries=[...assignments.values()].map(o=>({...o,overthrust:Math.max(0,o.amount-lookup(thrusters,o.id,'bio-thruster').rating)}));
 return {assignments:entries,thrustByDirection:Object.fromEntries(directions.map(d=>[d,entries.filter(o=>o.direction===d).reduce((n,o)=>n+o.amount,0)]))};
}
