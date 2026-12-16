import {forcedUnit,forcedUnitAvailable,forcedStep,clearForcedApproach,offerForcedJump} from './forced-jump-entry.mjs';
import {validateHyperspaceCraftTrial} from './hyperspace-craft-admission.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {advanceHex} from './movement-rules.mjs';
import {resolveHyperspaceEntry} from './hyperspace-effect-stack.mjs';
import {rollDie} from './dice.mjs';
// Single-map hyperspace scenario adapter, including reviewed operations craft.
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
 // Public scenario admission still excludes unsupported linked craft and modes.
 if(s.mapEnvironment!=='hyperspace'||s.passivePlayerId||s.scenario.terrainHazards?.length||s.ships.some(u=>trial(u).chameleon))fail('Rapids require a human-controlled hyperspace scenario without normal-space hazards');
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
export function resolveRapidsAtTurnEnd(s,continuation='post-turn',die=rollDie){
 if(typeof continuation==='function'){die=continuation;continuation='post-turn';}
 if(s.forcedJumpPending)return false;
 if(!s.scenario?.hyperspaceRapids?.length||s.hyperspaceRapidsDriftTurn===s.turn)return true;
 const cursor=s.rapidsPull?.turn===s.turn?s.rapidsPull:(s.rapidsPull={turn:s.turn,ids:[...s.ships,...activeSmallCraft(s)].map(u=>u.id),index:0,current:null});
 while(cursor.index<cursor.ids.length){
  const u=forcedUnit(s,cursor.ids[cursor.index]),isShip=!!u?.private_state?.trial;
  if(!cursor.current){
   if(!forcedUnitAvailable(s,u)){cursor.index++;continue;}
   const profile=terrainUnitProfile(u),field=activeRapids(isShip?trial(u):u,u,profile);if(!field){cursor.index++;continue;}
   const from={q:u.q,r:u.r},r=rapidsDrift(from,{severity:field.severity,flowDirection:field.flowDirection,profile,resistanceLevels:field.resistanceLevels});
   cursor.current={from,fieldId:field.id,direction:field.flowDirection,strength:r.strength,moved:0};
  }
  const pull=cursor.current;
  while(forcedUnitAvailable(s,u)&&pull.moved<pull.strength){
   const from={q:u.q,r:u.r},to=advanceHex(from,pull.direction);Object.assign(u,to);pull.moved++;forcedStep(s,u,from);
   if(isShip&&trial(u).movement?.state)Object.assign(trial(u).movement.state,to);
   const bounds=MAP_PRESETS[s.mapPreset];if(bounds&&!boardContains(bounds,u)){if(isShip)u.withdrawn=true;else u.status='escaped';break;}
   const flightCount=s.fighterFlights?.length??0;
   resolveHyperspaceEntry(s,u,from,die);
   if(!same(u,to)||(s.fighterFlights?.length??0)!==flightCount){clearForcedApproach(s,u);break;}
   if(offerForcedJump(s,u,from,{source:'rapids',continuation,remaining:pull.strength-pull.moved}))return false;
  }
  if(u)s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_rapids_drift',shipId:u.id,hazardId:pull.fieldId,from:pull.from,to:{q:u.q,r:u.r},strength:pull.strength,moved:pull.moved,withdrawn:isShip?!!u.withdrawn:u.status==='escaped'});
  cursor.current=null;cursor.index++;
 }
 delete s.rapidsPull;s.hyperspaceRapidsDriftTurn=s.turn;return true;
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
