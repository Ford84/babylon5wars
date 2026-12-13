// Wars of the Ancients printed p58 (PDF p59), Autonomous Shadow Fighters.
// Explicit scenario-only exception to carrier-only fighter purchases.
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {isShadowFighter} from './shadow-fighter-bombs.mjs';
import {autonomousFlightPlan} from './shadow-special-scenarios.mjs';
export const autonomousContext=({operations=true,privateFleets=false,environment='normal-space',terrainType='clear-space',hazards=[],deploymentMode='free',planetCracker=false,dimensional=false}={})=>operations===true&&!privateFleets&&environment==='normal-space'&&terrainType==='clear-space'&&Array.isArray(hazards)&&!hazards.length&&deploymentMode==='free'&&!planetCracker&&!dimensional;
export function validateAutonomousScenario(config,members,mapPreset){
 if(config===undefined)return [];
 const map=MAP_PRESETS[mapPreset],owners=new Set(members.map(m=>m.user_id));
 if(!map||owners.size!==2||!config||config.agreed!==true||Object.keys(config).some(k=>!['agreed','flights'].includes(k))||!Array.isArray(config.flights)||!config.flights.length||config.flights.length>34)throw new RangeError('Explicit agreed autonomous fighter scenario required (1–34 flights)');
 const counts=new Map();
 return config.flights.map((f,i)=>{
  if(!f||Object.keys(f).some(k=>!['ownerId','count','q','r','facing','speed'].includes(k))||!owners.has(f.ownerId)||!Number.isInteger(f.speed)||Math.abs(f.speed)>10||!boardContains(map,f))throw new RangeError('Choose a valid autonomous flight owner, starting hex, facing and speed');
  const n=(counts.get(f.ownerId)??0)+1;counts.set(f.ownerId,n);if(n>17)throw new RangeError('Maximum 17 independent flights per player');
  const entry={...f,flightId:'shadow-autonomous:'+String(i+1)};
  autonomousFlightPlan({...entry,scenarioAuthorised:true});return entry;
 });
}
export function autonomousScenarioOwners(entries){return [...new Set(entries.map(e=>e.ownerId))];}
// All surviving deployed Shadow fighters may continue without the spawning
// ship in an explicitly agreed autonomous scenario. Freshly spawned fighters
// still count for victory, but are not eligible to act until next turn.
export function survivingScenarioShadowFlights(s){
 if(!s.shadowAutonomousDeployment)return [];
 return (s.fighterFlights??[]).filter(f=>isShadowFighter(f)&&f.status==='deployed'&&fighterFlightStatus(f).activeCount>0);
}
export function scenarioAutonomousOwners(s){return [...new Set(survivingScenarioShadowFlights(s).map(f=>f.owner_id))];}
