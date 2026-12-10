import {validateFleet,validateFleetPurchaseGroups} from '../shared/fleet-setup.mjs';
import {getBuiltinShip,BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {cssStagedRow,cssProgrammingOptions} from '../shared/chameleon-programming.mjs';
import {hasBattleChameleon} from '../shared/battle-chameleon.mjs';
import {cssResearchInteractive} from '../shared/chameleon-interactive-research.mjs';
import {privateMultiplayerView} from '../shared/private-multiplayer-view.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {SCENARIO_RULES} from '../shared/battle-phase-data.mjs';
import {DEFAULT_MAP_ENVIRONMENT} from '../shared/map-environment.mjs';
import {fleetEntryFromStoredShip} from './battle-persistence.mjs';
const fail=()=>{throw new RangeError('Saved fleets cannot begin this private battle; review supported battle capabilities and deployment');};
const trial=r=>typeof r.private_state_json==='string'?JSON.parse(r.private_state_json).trial:r.private_state?.trial;
export function cssPrivateFleetPresent(rows){return rows.some(r=>cssStagedRow(r,getBuiltinShip));}
// Testable server-only preflight; does not persist, activate or override release.
export function prepareCSSPrivateStart({rows,members,game,body,actorId}){
 try{
  if(game.private_fleets!==1||game.mode!=='multiplayer'||game.status!=='setup'||game.turn!==1||game.host_id!==actorId||members.length!==2||new Set(members.map(m=>m.user_id)).size!==2||members.some(m=>m.role==='passive')||!cssPrivateFleetPresent(rows)||body?.expectedRevision!==game.revision||Object.keys(body).some(k=>!['expectedRevision','fighterCriticals','fighterRepair'].includes(k))||body.fighterCriticals===true||body.fighterRepair===true||(game.map_environment??DEFAULT_MAP_ENVIRONMENT)!=='normal-space'||(game.terrain_type??'clear-space')!=='clear-space'||(game.terrain_hazards??[]).length)fail();
  const fleet=rows.map(fleetEntryFromStoredShip);
  validateFleet(fleet,members,game.map_preset,game.deployment_mode||'free',{allowPrivateCSS:true});
  validateFleetPurchaseGroups(fleet,members);
  for(const row of rows){
   if(!cssStagedRow(row,getBuiltinShip))continue;
   const t=trial(row),h=getBuiltinShip(t.libraryId);
   if(!h?.chameleonSensors||!Object.hasOwn(t,'chameleonDisguiseHullId')||Object.hasOwn(t,'chameleon'))fail();
   if(t.chameleonDisguiseHullId!==null&&!cssProgrammingOptions(h,BUILTIN_SHIP_CATALOG).some(o=>o.id===t.chameleonDisguiseHullId))fail();
   const prefs=t.chameleonDefenderPreferences??[],ids=new Set([...h.scs.systems.filter(s=>s.verified).map(s=>s.id),'forward','aft','port','starboard','primary']);
   if(!Array.isArray(prefs)||new Set(prefs).size!==prefs.length||prefs.some(x=>!ids.has(x)))fail();
  }
  const s=createBattle(rows,members,game.map_preset,{combatFlow:'automatic',operations:true,interactiveDice:false,scenario:{...SCENARIO_RULES,terrainType:'clear-space',terrainHazards:[]},mapEnvironment:'normal-space'});
  s.cssInteractiveResearch=2;
  if(!hasBattleChameleon(s)||!cssResearchInteractive(s))fail();
  // Both player projections must build before any authoritative write.
  for(const m of members)privateMultiplayerView(s,m.user_id);
  return s;
 }catch{fail();}
}
