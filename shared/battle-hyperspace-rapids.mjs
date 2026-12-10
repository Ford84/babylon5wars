import {validateHyperspaceCraftTrial} from './hyperspace-craft-admission.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
// Gated single-map ship-only scenario adapter. Core rules are pure and can
// later be reused by the reviewed operations/small-craft movement adapters.
import {validateRapidsFields,validateRapidsResistance,rapidsManoeuvreWithFlow,rapidsThrustCost,rapidsDrift} from './hyperspace-hazards.mjs';
import {hyperspaceRapidsSeverity} from './hyperspace-currents.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
const fail=m=>{throw new RangeError(m)};
const trial=u=>u.private_state.trial;
const same=(a,b)=>a.q===b.q&&a.r===b.r;
export function setupBattleRapids(s,input,choices={}){
 const fields=validateRapidsFields(input);
 if(!fields.length)return;
 // The ordinary Worker scenario route does not accept this experimental
 // descriptor. Keep combinations outside this reviewed slice disabled.
 if(s.mapEnvironment!=='hyperspace'||s.passivePlayerId||s.scenario.hyperspaceWaveforms?.length||s.scenario.terrainHazards?.length||s.ships.some(u=>trial(u).chameleon))fail('Experimental rapids require a human-controlled, ship-only hyperspace scenario');
 validateHyperspaceCraftTrial(s);
 const resistance=validateRapidsResistance(choices,[...new Set(s.ships.map(u=>u.owner_id))]);
 s.scenario.hyperspaceRapids=fields;s.scenario.rapidsResistance=resistance;
 for(const ship of s.ships)trial(ship).hyperspaceRapids={fields:structuredClone(fields),resistanceLevels:resistance[ship.owner_id]};
 for(const u of [...(s.shuttles??[]),...(s.fighterFlights??[])])u.hyperspaceRapids={fields:structuredClone(fields),resistanceLevels:resistance[u.owner_id]};
}
export function activeRapids(trial,state,profile){
 const data=trial?.hyperspaceRapids;
 if(!data)return null;
 const field=data.fields.find(f=>f.hexes.some(p=>same(p,state)));
 if(!field)return null;
 const strength=hyperspaceRapidsSeverity(field.severity,profile,{resistanceLevels:data.resistanceLevels});
 return strength?{...field,strength,resistanceLevels:data.resistanceLevels}:null;
}
export function rapidsManoeuvreCost(trial,state,profile,action,base){
 if(!base||action.type==='advance')return base;
 const field=activeRapids(trial,state,profile);if(!field)return base;
 const a=directionalHyperspaceAction(state,action);
 if(!a)return base; // axial roll/jink have no planar heading
 return rapidsThrustCost({base,severity:field.severity,profile,resistanceLevels:field.resistanceLevels,withFlow:rapidsManoeuvreWithFlow(state,a,field.flowDirection)}).cost;
}
export function resolveRapidsAtTurnEnd(s){
 if(!s.scenario?.hyperspaceRapids?.length||s.hyperspaceRapidsDriftTurn===s.turn)return;
 for(const u of s.ships){
  if(u.withdrawn||u.escaped||effectiveCondition(trial(u),s.turn).shipDestroyed)continue;
  const profile=terrainUnitProfile(u),field=activeRapids(trial(u),u,profile);if(!field)continue;
  const from={q:u.q,r:u.r},r=rapidsDrift(from,{severity:field.severity,flowDirection:field.flowDirection,profile,resistanceLevels:field.resistanceLevels});
  Object.assign(u,r.to);
  if(trial(u).movement?.state)Object.assign(trial(u).movement.state,r.to);
  const bounds=MAP_PRESETS[s.mapPreset];
  if(bounds&&!boardContains(bounds,u))u.withdrawn=true;
  s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_rapids_drift',shipId:u.id,hazardId:field.id,from,to:r.to,strength:r.strength,withdrawn:!!u.withdrawn});
 }
 for(const u of activeSmallCraft(s)){
  const profile=terrainUnitProfile(u),field=activeRapids(u,u,profile);if(!field)continue;
  const from={q:u.q,r:u.r},r=rapidsDrift(from,{severity:field.severity,flowDirection:field.flowDirection,profile,resistanceLevels:field.resistanceLevels});Object.assign(u,r.to);
  const bounds=MAP_PRESETS[s.mapPreset];if(bounds&&!boardContains(bounds,u))u.status='escaped';
  s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_rapids_drift',shipId:u.id,hazardId:field.id,from,to:r.to,strength:r.strength,withdrawn:u.status==='escaped'});
 }
 s.hyperspaceRapidsDriftTurn=s.turn;
}

// Directional interpretation for orientation changes and deferred turns.
// Each actual thrust instalment is priced at the current hex, not the
// previous turn's location; stored extended-turn total remains nominal.
export function directionalHyperspaceAction(state,action){
 if(['advance','extended-cancel','roll','roll-start','roll-halt','agile-roll','jink'].includes(action.type))return null;
 if(action.type==='pivot')return {type:'turn',direction:Math.sign(action.steps),steps:Math.abs(action.steps)};
 if(action.type==='turn'&&action.steps!==undefined&&!action.direction)return {...action,direction:Math.sign(action.steps),steps:Math.abs(action.steps)};
 if(action.type==='pivot-halt')return {type:'turn',direction:-state.pivotDirection};
 if(action.type==='pivot-start'||action.type==='agile-pivot')return {type:'turn',direction:action.direction,steps:action.steps??1};
 if(action.type==='extended-start')return {type:'turn',direction:action.direction};
 if(action.type==='extended-complete')return {type:'turn',direction:state.extendedTurn?.direction};
 return action;
}
