import {mineShotOptions} from './battle-stationary-mine-fire.mjs';
import {smallCraftMineOptions} from './battle-small-craft-mine-fire.mjs';
// Private server scenario state, shared EW commitments and detection on movement.
// Experimental admission is kept separate from the ordinary fleet builder.
import {initialiseMinefieldScenario,minesweeperSourceProfile,isMinesweepingShuttle} from './minefield-scenario.mjs';
import {mineDetectionAt,mineDetectionAllocation,mineSpecificLock,mineContactView,mineDistance} from './specialist-warfare.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {armedShuttleProfile} from './combat-flyers.mjs';
const fail=m=>{throw new RangeError(m)};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const trial=u=>u.private_state?.trial;
const live=(u,turn)=>!u.withdrawn&&!u.escaped&&!effectiveCondition(trial(u),turn).shipDestroyed;
const unitProfile=u=>minesweeperSourceProfile(hullProfile(trial(u)?.libraryId));
const craftKind=u=>u.kind==='fighter-flight'?'fighter':isMinesweepingShuttle(u)?'minesweeping-shuttle':'shuttle';
// KS 9.9.5: the default three points are for ordinary shuttles only;
// a printed armed craft offensive rating takes precedence.
const craftAvailable=u=>u.kind==='fighter-flight'?fighterOperationalStats(u).offensiveBonus:craftKind(u)==='minesweeping-shuttle'?4:Math.max(0,(armedShuttleProfile(u)?.offensiveBonus??3)-(u.mineDetectionSpent??0));
const own=(o,k)=>Object.hasOwn(o??{},k);
export function setupBattleMinefield(s,players,config){
 if(config==null)return;
 if(!s.operations||s.mapEnvironment!=='normal-space'||s.scenario?.planetCracker||s.scenario?.terrainType!=='clear-space')fail('Minefield research requires normal-space operations');
 // Preserve server-authored admission and the human clear-space boundary;
 // mixed research enables both independent combat lifecycles, not public play.
 const field=initialiseMinefieldScenario({mapPreset:s.mapPreset,scenario:s.scenario,ships:s.ships,players,config});
 if((field.combatResearch||field.dewActivationResearch)&&(s.passivePlayerId||s.aiPlayers||s.scenario.npcScenario||s.scenario.terrainHazards.length||s.ships.some(u=>trial(u)?.chameleon)))fail('Explosive-mine combat research requires two human-controlled fleets in clear space without CSS or special terrain');
 s.minefield=field;
}
function detector(u,available=0,turn=null){
 const isShip=!!trial(u);return {id:u.id,side:u.owner_id,q:u.q,r:u.r,kind:isShip?'ship':craftKind(u),available:isShip?available:craftAvailable(u),...(isShip?{minesweeperBonus:unitProfile(u)?.bonus??0}:{})};
}
export function validateBattleMineEW(s,ship,command,available,{ewLocked=false,offensiveLimit=available,offensiveSpent=0}={}){
 const field=s.minefield,mineDetection=command.mineDetection??0,mineLocks=command.mineLocks??{},craft=command.mineCraftDetection??{};
 if(!integer(mineDetection)||!mineLocks||typeof mineLocks!=='object'||Array.isArray(mineLocks)||!craft||typeof craft!=='object'||Array.isArray(craft))fail('Invalid mine EW allocation');
 if(!field){if(mineDetection||Object.keys(mineLocks).length||Object.keys(craft).length)fail('This scenario has no minefield');return {mineDetection:0,mineLocks:{},craft:{},spent:0};}
 if(ewLocked&&(mineDetection||Object.values(mineLocks).some(n=>n>0)))fail('Fixed command EW cannot be reallocated to mine detection or lock-ons');
 mineDetectionAllocation(detector(ship,available,s.turn),mineDetection);
 const locks={};for(const [id,n] of Object.entries(mineLocks)){
  if(!integer(n,1)||!own(field.seen[ship.owner_id],id))fail('Specific lock requires a previously detected mine');
  const mine=field.mines.find(m=>m.id===id&&!m.destroyed&&!m.launched&&m.side!==ship.owner_id);if(!mine)fail('Specific lock requires a previously detected mine');
  mineSpecificLock({turn:s.turn,unit:detector(ship,available,s.turn),mine,seen:field.seen,offensiveEW:n});locks[id]=n;
 }
 const lockSpent=Object.values(locks).reduce((a,b)=>a+b,0);if(mineDetection+lockSpent>available||offensiveSpent+lockSpent>offensiveLimit)fail('Mine EW exceeds remaining sensor or command limit');
 const craftUnits=activeSmallCraft(s).filter(u=>u.owner_id===ship.owner_id&&u.carrierId===ship.id&&!u.terrainLanded);
 for(const [id,n] of Object.entries(craft)){
  const unit=craftUnits.find(u=>u.id===id);if(!unit)fail('Invalid mine detection craft');mineDetectionAllocation(detector(unit,0,s.turn),n);
 }
 return {mineDetection,mineLocks:locks,craft:structuredClone(craft),spent:mineDetection+lockSpent,lockSpent};
}
export function commitBattleMineEW(s,ship,allocation){if(!s.minefield)return;const f=s.minefield;f.committed??={};f.committed[ship.id]={turn:s.turn,...allocation};}
function observe(s,u,d,amount){
 const f=s.minefield;if(!f||f.turn!==s.turn)return;
 for(const m of f.mines){if(m.side===u.owner_id||m.destroyed||m.launched)continue;const r=mineDetectionAt(d,m,amount);if(!r.detected)continue;
  const seen=f.seen[u.owner_id]??(f.seen[u.owner_id]={});const current=f.general[u.id]??(f.general[u.id]={});
  // General lock-on uses the greatest detection surplus earned during the
  // current turn; a unit may retain a revealed contact after moving away.
  current[m.id]=Math.max(current[m.id]??0,r.generalLock);
  if(own(seen,m.id))continue;seen[m.id]={firstSeenTurn:s.turn};
  s.journal.push({turn:s.turn,phase:s.phase,type:'mine_detected',mineId:m.id,q:m.q,r:m.r,visibleTo:[u.owner_id,m.side]});
 }
}
export function revealBattleMineEW(s){
 const f=s.minefield;if(!f||f.turn===s.turn)return;
 f.turn=s.turn;f.general={};f.allocations={};f.specificLocks=[];
 for(const u of s.ships.filter(x=>live(x,s.turn))){const a=f.committed?.[u.id];if(a?.turn===s.turn){f.allocations[u.id]=a.mineDetection;Object.assign(f.allocations,a.craft);}
  for(const [id,n] of Object.entries(a?.turn===s.turn?a.mineLocks:{})){const mine=f.mines.find(m=>m.id===id&&!m.destroyed);if(!mine)continue;const lock=mineSpecificLock({turn:s.turn,unit:detector(u,trial(u).ewAllocation.available,s.turn),mine,seen:f.seen,offensiveEW:n});f.specificLocks.push(lock);(f.identified[u.owner_id]??={})[id]=mine.kind;}
 }
 for(const u of s.ships.filter(x=>live(x,s.turn))){const a=f.allocations[u.id]??0;observe(s,u,detector(u,a,s.turn),a);}
 for(const u of activeSmallCraft(s)){const a=f.allocations[u.id]??0;if(a>0){observe(s,u,detector(u,0,s.turn),a);u.mineDetectionSpent=a;}}
}
export function observeBattleMineMovement(s,u,path){
 const f=s.minefield;if(!f||f.turn!==s.turn||!Array.isArray(path)||!path.length||u.withdrawn||u.escaped)return;
 const a=f.allocations[u.id]??0,d=detector(u,a,s.turn);if(!a&&!d.minesweeperBonus)return;
 for(const p of path)observe(s,u,{...d,available:Math.max(d.available,a),q:p.q,r:p.r},a);
}
export function battleMinefieldView(s,viewer){
 const f=s.minefield;if(!f)return undefined;
 const identified=Object.entries(f.identified[viewer]??{}).map(([mineId])=>({side:viewer,mineId}));
 const contacts=mineContactView({side:viewer,mines:f.mines.filter(m=>!m.launched),seen:f.seen,specificLocks:identified}).map(m=>f.mines.some(x=>x.id===m.id&&x.kind==='dew'&&x.active)?{...m,active:true}:m);
 const options=s.phase==='ew_commit'?s.ships.filter(u=>u.owner_id===viewer&&!s.unitPhaseLocks?.[u.id]&&live(u,s.turn)).map(u=>({shipId:u.id,bonus:unitProfile(u)?.bonus??0,knownMines:contacts.filter(m=>m.side!==viewer&&f.seen[viewer]?.[m.id]?.firstSeenTurn<s.turn).map(m=>({id:m.id,q:m.q,r:m.r})),craft:activeSmallCraft(s).filter(c=>c.owner_id===viewer&&c.carrierId===u.id&&!c.terrainLanded).map(c=>({id:c.id,label:c.label,available:craftAvailable(c)}))})):[];
 const fireOptions=s.phase==='fire_commit'?s.ships.filter(u=>u.owner_id===viewer&&live(u,s.turn)).flatMap(u=>mineShotOptions(s,u,[...s.ships,...activeSmallCraft(s)])):[];
 return {research:true,...(f.mixedCombatResearch?{mixedCombatResearch:true}:{}),combatResearch:f.combatResearch===true,dewActivationResearch:f.dewActivationResearch===true,dewShipCombatResearch:f.dewShipCombatResearch===true,contacts,options,fireOptions,smallCraftFireOptions:smallCraftMineOptions(s,viewer),ownCost:f.costByOwner[viewer]??0,generalLocks:Object.fromEntries([...s.ships,...activeSmallCraft(s)].filter(u=>u.owner_id===viewer&&f.turn===s.turn&&f.general[u.id]).map(u=>[u.id,structuredClone(f.general[u.id])]))};
}
export function resetMineDetectionSpend(s){for(const f of [...(s.fighterFlights??[]),...(s.shuttles??[])])delete f.mineDetectionSpent;if(s.minefield)delete s.minefield.committed;}
