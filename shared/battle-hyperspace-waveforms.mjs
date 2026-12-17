import {resolveMovingWaveformContacts} from './hyperspace-effect-stack.mjs';
import {validateHyperspaceCraftTrial} from './hyperspace-craft-admission.mjs';
// Public single-map scenario adapter for reviewed hulls and craft.
// Kitchen Sink §12.5.10/Table 15. Damage uses existing physical armour reducers.
import {waveformClass,waveformDamage,validateHyperspaceWaveforms} from './hyperspace-hazards.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {advanceHex} from './movement-rules.mjs';
import {applyTerrainShipDamage,applyTerrainSmallCraftDamage} from './terrain-hazard-damage.mjs';
import {eligibleFighterSlots,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
const eq=(a,b)=>a.q===b.q&&a.r===b.r;
const intersects=(w,p)=>w.hexes.some(h=>eq(h,p));
const alive=(u,turn)=>!u.withdrawn&&!u.escaped&&(u.private_state?.trial?!effectiveCondition(u.private_state.trial,turn).shipDestroyed:u.status==='deployed');
const incoming=(facing,dir)=>{const r=(dir-facing+6)%6;return r===0?'forward':r===3?'aft':r===1||r===2?'port':'starboard';};
const stepDirection=(a,b)=>Array.from({length:6},(_,d)=>d).find(d=>eq(advanceHex(a,d),b));
export function setupBattleWaveforms(s,input){
 const fields=validateHyperspaceWaveforms(input);
 if(!fields.length)return;
 if(s.mapEnvironment!=='hyperspace'||s.ships.some(u=>u.private_state?.trial?.chameleon))throw new RangeError('Experimental waveforms require a single-map hyperspace ship-only scenario');
 validateHyperspaceCraftTrial(s,{waveforms:true});
 // No public activation of unresolved super-heavy, light-combat, linked-unit
 // or CSS paths. The internal damage adapter also supports reviewed fighters.
 for(const unit of s.ships){
  const h=terrainUnitProfile(unit);if(isLightCombatVessel(h))throw new RangeError('Unreviewed waveform light combat vessel');
  waveformClass(h);
 }
 s.scenario.hyperspaceWaveforms=fields;
 s.hyperspaceWaveformState={fields:structuredClone(fields),lastMovedTurn:0};
}
export function waveformFields(s){return s.hyperspaceWaveformState?.fields??[];}
export function resolveWaveformContact(s,unit,w,dir,die){
 const profile=terrainUnitProfile(unit),size=waveformClass(profile,unit.kind??'ship'),effect=waveformDamage({speed:Math.abs(unit.speed),waveSpeed:w.speed,size,profile}),side=incoming(unit.facing,dir);
 let trace=[];
 if(effect.damage){
  if(unit.private_state?.trial){const r=applyTerrainShipDamage({ship:unit,damage:effect.damage,incoming:side,die});trace=r.trace;}
  else if(unit.kind==='fighter-flight'){
   for(const slot of eligibleFighterSlots(unit)){const r=resolveFighterVolleys(unit,{slot,direction:side,volleys:[effect.damage],turn:s.turn,weaponOrigin:'younger-race'});Object.assign(unit,r.flight);trace.push(...r.results);}
  }else trace=applyTerrainSmallCraftDamage({unit,damage:effect.damage,direction:side,turn:s.turn,die}).trace;
 }
 s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_waveform_hit',shipId:unit.id,hazardId:w.id,direction:side,...effect,trace});
 return effect;
}
export function resolveWaveformPath(s,unit,from,path,die){
 const fields=waveformFields(s);if(!fields.length)return;
 let previous=from;
 for(const hex of path){
  if(eq(previous,hex))continue;
  const direction=stepDirection(previous,hex);
  if(direction===undefined)throw new RangeError('Waveform path requires adjacent hexes');
  for(const w of fields)if(intersects(w,hex)&&alive(unit,s.turn))resolveWaveformContact(s,unit,w,direction,die);
  previous=hex;
 }
}
export function moveBattleWaveforms(s,die){
 const state=s.hyperspaceWaveformState;if(!state||state.lastMovedTurn===s.turn)return;
 const units=[...s.ships,...activeSmallCraft(s)];
 for(const w of state.fields){
  if(!w.speed)continue;
  for(let i=0;i<w.speed;i++){
   w.hexes=w.hexes.map(p=>advanceHex(p,w.direction));
   resolveMovingWaveformContacts(s,units.filter(unit=>alive(unit,s.turn)&&intersects(w,unit)),w,(w.direction+3)%6,die);
  }
  s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_waveform_moved',hazardId:w.id,hexes:structuredClone(w.hexes)});
 }
 state.lastMovedTurn=s.turn;
}
