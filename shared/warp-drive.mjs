// STW Conversion Rules Guide v2.5.2 §2.3–2.3.1; Confederation §3.
// This is a deterministic state machine. The host supplies authoritative
// departure rolls and applies reactor criticals and scenario withdrawal.
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const check=(ok,m)=>{if(!ok)throw new RangeError(m);};
export function initialWarpDrive({delay,engines,readyTurn}){
 check(nat(delay)&&delay>0&&nat(readyTurn)&&readyTurn>0&&Array.isArray(engines)&&engines.length>0,'Verified warp data required');
 const ids=new Set();
 for(const e of engines){
  check(typeof e.id==='string'&&e.id&&!ids.has(e.id)&&nat(e.boxes)&&e.boxes>0,'Invalid warp engine');
  ids.add(e.id);
 }
 return {delay,readyTurn,declaredTurn:null,breached:false,departed:false,
  engines:Object.fromEntries(engines.map(e=>[e.id,{boxes:e.boxes,marked:0,shutdown:false,disabled:false}]))};
}
// Damage is reconciled from the physical system tracks. Destruction on the
// departure turn is retained even if the next delay would otherwise increase.
export function updateWarpEngines(state,{turn,marked}){
 check(state&&nat(turn)&&turn>0&&marked&&typeof marked==='object','Invalid warp damage');
 const next=structuredClone(state);
 for(const [id,n] of Object.entries(marked)){
  const e=next.engines[id];check(e&&nat(n)&&n<=e.boxes,'Invalid warp engine damage');
  if(e.marked<e.boxes&&n===e.boxes){
   if(Object.keys(next.engines).length>2)next.readyTurn=Math.max(next.readyTurn,turn)+2;
   if(next.declaredTurn===turn)next.departureDestruction=true;
  }
  e.marked=n;
 }
 return next;
}
// A disabled nacelle stays offline for the battle. This is distinct from
// voluntary shutdown and physical destruction.
export function disableWarpEngine(state,{id,turn}){
 check(state&&nat(turn)&&turn>0&&!state.departed,'Invalid warp disable');
 const next=structuredClone(state),e=next.engines[id];
 check(e,'Unknown warp engine');
 e.disabled=true;return next;
}
export function shutdownWarpEngine(state,{id,turn}){
 check(state&&nat(turn)&&turn>0&&!state.departed&&state.declaredTurn===null,'Invalid warp shutdown');
 const next=structuredClone(state),e=next.engines[id];
 check(e&&!e.shutdown&&!e.disabled&&Object.values(next.engines).filter(x=>!x.shutdown&&!x.disabled&&x.marked<x.boxes).length>2&&next.shutdownTurn!==turn,'Warp shutdown unavailable');
 e.shutdown=true;next.readyTurn=Math.max(next.readyTurn,turn)+1;next.shutdownTurn=turn;return next;
}
export function declareWarp(state,{turn,phase,authorized,hyperspace=false}){
 check(state&&Object.values(state.engines).some(e=>!e.shutdown&&!e.disabled)&&nat(turn)&&turn>0&&phase==='turn-start'&&authorized===true&&!state.departed&&state.declaredTurn===null&&!state.breached&&turn>=state.readyTurn,'Warp departure unavailable');
 // Confederation explicitly permits departure in hyperspace.
 return {...structuredClone(state),declaredTurn:turn,hyperspace:!!hyperspace};
}
export function resolveWarpDeparture(state,{turn,rolls}){
 check(state&&state.declaredTurn===turn&&!state.departed&&rolls&&typeof rolls==='object','No declared warp departure');
 const next=structuredClone(state),checks=[];
 const engines=Object.entries(next.engines).filter(([,e])=>!e.shutdown&&!e.disabled);
 check(Object.keys(rolls).length===engines.length&&engines.every(([id])=>Number.isSafeInteger(rolls[id])&&rolls[id]>=1&&rolls[id]<=100),'One percentile roll per applicable engine required');
 let failed=engines.length===0,breach=!!next.departureDestruction;
 for(const [id,e] of engines){
  const chance=Math.min(100,e.marked),roll=rolls[id],failure=roll<=chance;
  // A failure within half the failure range causes a breach.
  const severe=failure&&chance-roll<=Math.floor(chance/2);
  checks.push({id,chance,roll,failure,breach:severe});failed||=failure;breach||=severe;
 }
 if(breach){failed=true;next.breached=true;}
 if(failed)next.readyTurn=turn+next.delay;
 else next.departed=true;
 next.declaredTurn=null;delete next.departureDestruction;
 return {state:next,checks,reactorCritical:breach?{powerLoss:10,containment:true}:null,departed:!failed};
}


// Synchronise the checkpoint at each physical damage transition, including
// transitions that may be repaired before the end-of-turn warp segment.
export function reconcileWarpTracks(state,tracks,turn){
 check(state&&tracks&&nat(turn)&&turn>0,'Invalid warp reconciliation');
 const marked=Object.fromEntries(Object.keys(state.engines).map(id=>{
  const track=tracks[id];
  check(track&&nat(track.marked),'Missing warp damage track');
  return [id,track.marked];
 }));
 return updateWarpEngines(state,{turn,marked});
}
