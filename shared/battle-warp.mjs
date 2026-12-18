import {applyReactorCritical} from './reactor-critical-effects.mjs';
import {hullProfile as warpHullFor} from './hull-registry.mjs';
import {initialWarpDrive,updateWarpEngines,shutdownWarpEngine,declareWarp,resolveWarpDeparture,disableWarpEngine,reconcileWarpTracks} from './warp-drive.mjs';
import {scopedDice} from './dice.mjs';
// Only a source-reviewed hull may opt in. Nacelles use canonical damage tracks.
export function warpConfig(hull){
 const c=hull?.warpDrive;if(c===undefined)return null;
 if(c?.verified!==true||!Number.isSafeInteger(c.delay)||c.delay<1||!Array.isArray(c.engineIds)||!c.engineIds.length||new Set(c.engineIds).size!==c.engineIds.length)throw new RangeError('Verified warp configuration required');
 const engines=c.engineIds.map(id=>{
  const s=hull.scs.systems.find(x=>x.id===id);
  if(!s?.verified||s.kind!=='warp-engine'||!Number.isSafeInteger(s.boxes)||s.boxes<1)throw new RangeError('Verified warp nacelle required');
  return {id,boxes:s.boxes};
 });
 return {delay:c.delay,engines};
}
export function initialBattleWarp(hull){
 const c=warpConfig(hull);return c?initialWarpDrive({...c,readyTurn:1}):null;
}
// Called by a source-reviewed system-disable event, not by voluntary power
// deactivation. The checkpoint persists through turn changes and repairs.
export function disableBattleWarpEngine(trial,{id,turn}){
 const next=structuredClone(trial),d=next.condition?.damage;
 if(!d?.warpDrive)throw new RangeError('Missing warp checkpoint');
 d.warpDrive=disableWarpEngine(d.warpDrive,{id,turn});return next;
}
// Reconcile physical damage as soon as a trial is projected. Waiting until
// the end of the turn can lose a destruction event if the track changes
// before the departure checkpoint is processed.
export function reconcileBattleWarpDamage(trial,turn){
 const d=trial.condition?.damage,w=d?.warpDrive;
 if(!w)return trial;
 if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid warp reconciliation turn');
 const next=structuredClone(trial);
 next.condition.damage.warpDrive=reconcileWarpTracks(w,d.tracks,turn);
 return next;
}
export function warpFiringBlocked(damage,turn){return Number.isSafeInteger(turn)&&damage?.warpDrive?.declaredTurn===turn;}
export function commitBattleWarp(hull,trial,turn,{depart=false,shutdownEngine=null}={}){
 const c=warpConfig(hull);
 if(typeof depart!=='boolean'||shutdownEngine!==null&&typeof shutdownEngine!=='string')throw new RangeError('Invalid warp order');
 if(!c){if(depart||shutdownEngine!==null)throw new RangeError('No warp drive installed');return trial;}
 const n=structuredClone(trial),d=n.condition.damage;
 if(!d.warpDrive)throw new RangeError('Missing warp checkpoint');
 if(shutdownEngine!==null){
  const engine=c.engines.find(e=>e.id===shutdownEngine);
  if(!engine||d.tracks[shutdownEngine].marked>=engine.boxes)throw new RangeError('Destroyed or unknown nacelle cannot be shut down');
  d.warpDrive=shutdownWarpEngine(d.warpDrive,{id:shutdownEngine,turn});
 }
 if(depart&&n.condition.effects.containmentBreach)throw new RangeError('A breached reactor cannot warp');
 if(depart)d.warpDrive=declareWarp(d.warpDrive,{turn,phase:'turn-start',authorized:true});
 return n;
}
// Run after criticals and before advancing the turn. Rolls are server-owned.
export function finishBattleWarp(ship,turn,die,record=()=>{}){
 const t=ship.private_state.trial,d=t.condition.damage;if(!d.warpDrive||d.warpDrive.lastResolvedTurn===turn||d.shipDestroyed)return;
 const marked=Object.fromEntries(Object.entries(d.warpDrive.engines).map(([id])=>[id,d.tracks[id].marked]));
 let w=updateWarpEngines(d.warpDrive,{turn,marked});
 if(w.declaredTurn===turn){
  const roll=scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Warp Departure',privateTo:ship.owner_id});
  const rolls=Object.fromEntries(Object.entries(w.engines).filter(([,e])=>!e.shutdown&&!e.disabled).map(([id])=>[id,roll(100)]));
  const result=resolveWarpDeparture(w,{turn,rolls});w=result.state;
  if(result.reactorCritical){
   const hull=warpHullFor(t.libraryId),alreadyBreached=t.condition.effects.containmentBreach;
   const outcome=applyReactorCritical(t.condition,hull,27);
   t.condition.effects=outcome.condition.effects;
   if(outcome.destroyed||alreadyBreached)d.shipDestroyed=true;
   record('warp_containment_breach',{shipId:ship.id});
  }
  if(result.departed){ship.withdrawn=true;ship.escaped=true;record('ship_warp_departed',{shipId:ship.id});}
  else record('warp_attempt_failed',{shipId:ship.id});
 }
 w.lastResolvedTurn=turn;d.warpDrive=w;
}

