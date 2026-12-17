// Per-transition environmental work stack. The authoritative command runner
// replays an interrupted command from its saved checkpoint with recorded dice;
// never store callbacks or a partly-applied stack in a battle snapshot.
import {advanceHex} from './movement-rules.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {eligibleFighterSlots} from './centauri-combat-data.mjs';
import {scopedDice} from './dice.mjs';
import {waveformFields,resolveWaveformContact} from './battle-hyperspace-waveforms.mjs';
import {resolveWhirlpoolMovement} from './battle-hyperspace-whirlpool.mjs';
const pos=u=>({q:u.q,r:u.r});
const same=(a,b)=>a.q===b.q&&a.r===b.r;
const trial=u=>u.private_state?.trial;
const active=(s,u)=>!u.podAttachment&&!u.withdrawn&&!u.escaped&&(trial(u)?!effectiveCondition(trial(u),s.turn).shipDestroyed:u.status==='deployed'&&(u.kind!=='fighter-flight'||eligibleFighterSlots(u).length>0));
const direction=(a,b)=>Array.from({length:6},(_,d)=>d).find(d=>same(advanceHex(a,d),b));
function place(u,p){
 Object.assign(u,p);
 if(trial(u)?.movement?.state)Object.assign(trial(u).movement.state,p);
}
function leave(u){if(trial(u))u.withdrawn=true;else u.status='escaped';}
function applyWaveform(s,u,field,heading,die){
 if(!active(s,u))return;
 resolveWaveformContact(s,u,field,heading,scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Hyperspace Waveform'}));
 if(!active(s,u)){
  const m=trial(u)?.movement?.state??u.movement;if(m)m.remaining=0;
  if(s.operations){s.unitLocks??={};s.unitLocks[u.id]=true;}
 }
}
// Moving waveforms contact stationary units rather than creating unit
// movement. Use the same damage work item and survival gate, without
// incorrectly re-triggering a singularity merely because a wave moved.
export function resolveMovingWaveformContacts(s,units,field,heading,die){
 drainEnvironmentalEffects(units.map(unit=>({unit,field,heading})),effect=>{
  applyWaveform(s,effect.unit,effect.field,effect.heading,die);
 });
}
export function drainEnvironmentalEffects(initial,resolve,{limit=100000}={}){
 const stack=[...initial].reverse();let count=0;
 while(stack.length){
  if(++count>limit)throw new RangeError('Environmental effect stack exceeded its safety limit');
  const next=resolve(stack.pop())??[];
  // Newly generated effects resolve before the suspended continuation.
  for(let i=next.length-1;i>=0;i--)stack.push(next[i]);
 }
 return count;
}
function throwPath(centre,dest){
 if(same(centre,dest))return [];
 for(let d=0;d<6;d++){let p=centre;const path=[];for(let i=0;i<7;i++){
  p=advanceHex(p,d);path.push(p);if(same(p,dest))return path;
 }}
 throw new RangeError('Invalid singularity displacement path');
}
// Called after an actual adjacent entry, voluntary or involuntary. Waveforms
// resolve in scenario order, then the singularity if the unit still survives.
// A ride-edge return or throw generates a new path before the caller resumes.
// Rapids act at end of turn, not on contact; their drift invokes this same stack.
export function resolveHyperspaceEntry(s,unit,from,die){
 if(same(unit,from)||(!s.hyperspaceWaveformState&&!s.hyperspaceWhirlpoolState))return;
 const bounds=MAP_PRESETS[s.mapPreset],w=s.scenario?.hyperspaceWhirlpool;
 const entered=pos(unit);
 const fields=waveformFields(s);
 drainEnvironmentalEffects([{kind:'contact',unit,from,to:entered}],effect=>{
  const u=effect.unit;
  if(!active(s,u))return;
  if(effect.kind==='travel'){
   if(!boardContains(bounds,effect.to)){place(u,effect.to);leave(u);return;}
   const previous=pos(u);place(u,effect.to);
   return [{kind:'contact',unit:u,from:previous,to:effect.to,returning:true}];
  }
  if(!same(u,effect.to))return;
  if(effect.kind==='contact'){
   if(!boardContains(bounds,effect.to)){leave(u);return;}
   const heading=direction(effect.from,effect.to);
   if(heading===undefined)throw new RangeError('Environmental entry must be one adjacent hex');
   const hits=fields.filter(f=>f.hexes.some(p=>same(p,effect.to))).map(field=>({kind:'waveform',unit:u,to:effect.to,heading,field}));
   if(!effect.returning&&s.hyperspaceWhirlpoolState&&w&&same(effect.to,w.centre))hits.push({kind:'singularity',unit:u,to:effect.to,from:effect.from});
   return hits;
  }
  if(effect.kind==='waveform'){
   applyWaveform(s,u,effect.field,effect.heading,die);
   return;
  }
  if(effect.kind==='singularity'){
   const priorIds=new Set((s.fighterFlights??[]).map(f=>f.id));
   const result=resolveWhirlpoolMovement(s,u,effect.from,die);
   if(!result||!fields.length)return;
   const parts=[u,...(s.fighterFlights??[]).filter(f=>!priorIds.has(f.id))],work=[];
   for(const part of parts){
    const dest=pos(part);if(same(dest,w.centre)||part.whirlpoolExpelled)continue;
    // The original reducer sets the final position, facing, pivot and
    // movement ledger. Replay only the displacement's geometric path so
    // each waveform is resolved in order before the next hex is entered.
    const outcome=Array.isArray(result)?result.find(e=>same(e.to,dest)&&(part.kind!=='fighter-flight'||part.fighters.some(f=>f.slot===e.slot)))?.outcome:result.outcome;
    if(!['flung','ride-edge'].includes(outcome))continue;
    if(outcome==='flung'&&!boardContains(bounds,dest)){if(trial(part))part.withdrawn=false;else if(part.status==='escaped')part.status='deployed';}
    if(!active(s,part))continue;
    const path=outcome==='ride-edge'?[dest]:throwPath(w.centre,dest);
    place(part,w.centre);
    for(const to of path)work.push({kind:'travel',unit:part,to});
   }
   return work;
  }
  throw new RangeError('Unknown environmental effect');
 });
}
