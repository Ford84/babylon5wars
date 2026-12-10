import {startPlanetaryDebris} from './terrain-physical.mjs';
// Server-owned Planet-Cracker scenario integration. Published 2E Compendium
// printed p89 / PDF p90. Use the ship-fire tier's original live board,
// then apply all committed beams together after normal ship fire resolves.
import {isPlanetCrackerHull,planetCrackerObjectKind,planetCrackerHexes,planetCrackerReadiness,resolvePlanetCrackerBeam} from './planet-cracker-beam.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {terrainPhysicalObjects} from './terrain-models.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=x=>x.private_state.trial;
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const live=(x,turn)=>!x.withdrawn&&!effectiveCondition(trial(x),turn).shipDestroyed;
const defaultDeps={profile:hullProfile,live,fighterBoxes:f=>fighterFlightData(f.flightType).structureBoxes,shuttleBoxes};
const own=(o,k)=>Object.hasOwn(o,k);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const positive=n=>Number.isSafeInteger(n)&&n>=1;
const hex=x=>object(x)&&Number.isSafeInteger(x.q)&&Number.isSafeInteger(x.r);
const allowed=(o,keys)=>Object.keys(o).every(k=>keys.includes(k));
const publicObject=x=>({id:x.id,kind:x.kind,label:x.label,hexes:x.hexes});
function configured(s){return !!s.scenario?.planetCracker;}
export function validatePlanetCrackerScenario(input,{mapPreset,terrainHazards=[],shipIds=[]}={}){
 if(!object(input)||!allowed(input,['readyTurn','objects'])||!positive(input.readyTurn??1))fail('Invalid Planet-Cracker scenario');
 const board=MAP_PRESETS[mapPreset];if(!board)fail('Invalid Planet-Cracker map');
 const rows=input.objects??[];if(!Array.isArray(rows)||rows.length>128)fail('Invalid scenario objects');
 const ids=new Set(shipIds),hazards=new Set(terrainHazards.map(x=>x.id)),links=new Set();
 const objects=rows.map(x=>{
  if(!object(x)||!allowed(x,['id','kind','label','hexes','hazardIds'])||!validId(x.id)||ids.has(x.id)||!planetCrackerObjectKind(x.kind)||typeof x.label!=='string'||!x.label.trim()||x.label.length>120)fail('Invalid or duplicate scenario object');
  ids.add(x.id);
  if(!Array.isArray(x.hexes)||!x.hexes.length||x.hexes.length>10000||x.hexes.some(p=>!hex(p)||!boardContains(board,p))||new Set(x.hexes.map(p=>p.q+','+p.r)).size!==x.hexes.length)fail('Invalid scenario object hexes');
  const hazardIds=x.hazardIds??[];if(!Array.isArray(hazardIds)||hazardIds.some(h=>!hazards.has(h)||links.has(h)))fail('Invalid or shared object hazard linkage');
  for(const h of hazardIds)links.add(h);
  return {id:x.id,kind:x.kind,label:x.label,hexes:x.hexes.map(p=>({q:p.q,r:p.r})),hazardIds:[...hazardIds]};
 });
 return {readyTurn:input.readyTurn??1,objects};
}
export function initialisePlanetCrackerScenario(s,deps=defaultDeps){
 const killers=s.ships.filter(x=>isPlanetCrackerHull(deps.profile(trial(x).libraryId)));
 if(!configured(s)){if(killers.length)fail('Planet-Killers require an explicit scenario');return;}
 if(!killers.length||!s.operations||s.mapEnvironment!=='normal-space'||s.scenario.terrainType!=='clear-space'||s.scenario.terrainHazards.some(h=>h.type==='dark-matter-cloud')||s.ships.some(x=>trial(x).chameleon))fail('Planet-Cracker scenario requires a reviewed Planet-Killer and ordinary clear normal-space operations');
 const auto=terrainPhysicalObjects(s.scenario.terrainHazards),manual=s.scenario.planetCracker.objects??[],autoIds=new Set(auto.flatMap(x=>x.hazardIds));
 if(manual.some(o=>o.hazardIds?.some(id=>autoIds.has(id))))fail('Planet and moon terrain objects are linked automatically');
 s.scenario.planetCracker=validatePlanetCrackerScenario({...s.scenario.planetCracker,objects:[...manual,...auto]},{mapPreset:s.mapPreset,terrainHazards:s.scenario.terrainHazards,shipIds:[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[]),...(s.recoveryObjects??[])].map(x=>x.id)});
 s.planetCrackerFired={};
}
function readiness(s,ship,deps){
 const h=deps.profile(trial(ship).libraryId);
 if(!configured(s)||!isPlanetCrackerHull(h))return {ready:false,reason:'scenario-unavailable'};
 if(!deps.live(ship,s.turn))return {ready:false,reason:'ship-destroyed'};
 return planetCrackerReadiness({hull:h,damage:trial(ship).condition.damage,turn:s.turn,readyTurn:s.scenario.planetCracker.readyTurn,firedTurn:s.planetCrackerFired?.[ship.id]??null});
}
export function planetCrackerAvailable(s,ship,deps=defaultDeps){return configured(s)&&readiness(s,ship,deps).ready;}
export function planetCrackerOptions(s,playerId,deps=defaultDeps){
 if(!configured(s)||s.phase!=='fire_commit'||s.status!=='active'||s.locks[playerId])return [];
 return s.ships.filter(x=>x.owner_id===playerId&&!s.unitPhaseLocks?.[x.id]&&deps.live(x,s.turn)&&isPlanetCrackerHull(deps.profile(trial(x).libraryId))).map(x=>({shipId:x.id,...readiness(s,x,deps),hexes:planetCrackerHexes(x),readyTurn:s.scenario.planetCracker.readyTurn,firedTurn:s.planetCrackerFired?.[x.id]??null}));
}
export function planetCrackerPublicObjects(s){return s.scenario?.planetCracker?.objects?.map(publicObject)??[];}
// This validates the special order instead of passing it to ordinary weapon
// validators. The reviewed hull carries only the beam. No client target,
// coordinates, power, damage amount, recharge state or owner may be supplied.
export function planetCrackerDeclaration(s,playerId,ship,command,deps=defaultDeps){
 if(s.status!=='active'||s.phase!=='fire_commit'||!ship||ship.owner_id!==playerId||s.locks[playerId]||s.unitPhaseLocks?.[ship.id]||!deps.live(ship,s.turn))fail('Planet-Cracker fire commitment unavailable');
 if(!configured(s)||!isPlanetCrackerHull(deps.profile(trial(ship).libraryId)))fail('Planet-Cracker requires a reviewed scenario hull');
 if(!object(command.fire)||!allowed(command.fire,['shots','planetCracker'])||!Array.isArray(command.fire.shots)||command.fire.shots.length||command.cancelBallistics?.length||own(command.fire,'planetCracker')&&typeof command.fire.planetCracker!=='boolean')fail('Planet-Cracker accepts only a fire or hold order');
 if(!command.fire.planetCracker)return {shots:[]};
 const r=readiness(s,ship,deps);if(!r.ready)fail('Planet-Cracker Beam unavailable: '+r.reason);
 return {shots:[],planetCracker:{shipId:ship.id}};
}
const onMap=x=>!x.withdrawn&&!x.planetCrackerRemoved&&hex(x);
const deployed=x=>onMap(x)&&['deployed','dropped-out'].includes(x.status);
function boardUnits(s,deps){
 return [...s.ships.filter(x=>onMap(x)&&deps.live(x,s.turn)),...(s.fighterFlights??[]).filter(deployed),...(s.shuttles??[]).filter(deployed),...(s.recoveryObjects??[]).filter(x=>onMap(x)&&x.status==='adrift')];
}
// Snapshot after earlier ballistic and mine tiers, before any conventional
// ship damage. Simultaneous shooters cannot cancel one another by resolution
// order. A destroyed C&C/beam in an earlier tier cancels without expenditure.
export function preparePlanetCrackerTier(s,deps=defaultDeps){
 if(!configured(s)||s.planetCrackerTier?.turn===s.turn)return;
 const orders=s.declarations.filter(d=>d.fire?.planetCracker);
 if(!orders.length)return;
 const units=boardUnits(s,deps),objects=s.scenario.planetCracker.objects;
 const events=[],seen=new Set();
 for(const d of orders){
  const ship=s.ships.find(x=>x.id===d.fire.planetCracker.shipId);
  if(!ship||ship.owner_id!==d.playerId||seen.has(ship.id))fail('Invalid committed Planet-Cracker order');seen.add(ship.id);
  const r=readiness(s,ship,deps);
  if(!r.ready){events.push({type:'planet_cracker_cancelled',turn:s.turn,shipId:ship.id,reason:r.reason});continue;}
  const result=resolvePlanetCrackerBeam({hull:deps.profile(trial(ship).libraryId),ship,damage:trial(ship).condition.damage,turn:s.turn,readyTurn:s.scenario.planetCracker.readyTurn,firedTurn:s.planetCrackerFired?.[ship.id]??null,units,objects});
  events.push(result.event);
 }
 s.planetCrackerTier={turn:s.turn,applied:false,events};
}
function markRemoved(x,turn){x.planetCrackerRemoved=true;x.planetCrackerRemovedTurn=turn;}
function loseFlight(f,turn,deps){markRemoved(f,turn);f.status='destroyed';for(const x of f.fighters){x.destroyed=true;x.damage=deps.fighterBoxes(f);x.lastDamagedTurn=turn;}}
function loseShuttle(x,turn,deps){markRemoved(x,turn);x.status='destroyed';x.damage=deps.shuttleBoxes(x);}
export function settlePlanetCrackerTier(s,deps=defaultDeps){
 const tier=s.planetCrackerTier;if(!tier||tier.turn!==s.turn||tier.applied)return;
 const shots=tier.events.filter(e=>e.type==='planet_cracker_fired'),units=new Set(shots.flatMap(e=>e.removedUnits)),objects=new Set(shots.flatMap(e=>e.removedObjects));
 const destroyedShips=new Set();
 for(const ship of s.ships)if(units.has(ship.id)){
  markRemoved(ship,s.turn);trial(ship).condition.damage.shipDestroyed=true;ship.escapeResolved=true;destroyedShips.add(ship.id);
 }
 for(const f of s.fighterFlights??[])if(units.has(f.id)||f.status==='aboard'&&destroyedShips.has(f.carrierId))loseFlight(f,s.turn,deps);
 for(const x of s.shuttles??[])if(units.has(x.id)||x.status==='aboard'&&destroyedShips.has(x.carrierId)||x.status==='captured'&&destroyedShips.has(x.capturedBy))loseShuttle(x,s.turn,deps);
 for(const x of s.recoveryObjects??[])if(units.has(x.id)||x.status==='recovered'&&destroyedShips.has(x.recoveredBy)){markRemoved(x,s.turn);x.status='lost';}
 // A physical object's declared attached terrain effects disappear with it;
 // unlinked environmental zones and stellar bodies remain untouched.
 const originalHazards=s.scenario.terrainHazards.slice();
 const list=s.scenario.planetCracker.objects,links=new Set(list.filter(x=>objects.has(x.id)).flatMap(x=>x.hazardIds)),associated=new Set(list.flatMap(x=>x.hazardIds));
 s.scenario.planetCracker.objects=list.filter(x=>!objects.has(x.id));
 // Existing unlinked asteroid hazards represent physical obstacles at their
 // listed cells. Delete only hit cells, not an entire extended asteroid field.
 // Do not infer the type of an unclassified gravity source or diffuse zone.
 const affected=new Set(shots.flatMap(e=>e.hexes.map(p=>p.q+','+p.r))),removedTerrainHexes=[],removedHazardIds=[];
 s.scenario.terrainHazards=s.scenario.terrainHazards.flatMap(h=>{
  if(links.has(h.id)){removedHazardIds.push(h.id);return [];}
  if(h.type!=='asteroid'||associated.has(h.id)||!shots.length)return [h];
  const hit=h.hexes.filter(p=>affected.has(p.q+','+p.r)),hexes=h.hexes.filter(p=>!affected.has(p.q+','+p.r));
  if(hit.length)removedTerrainHexes.push({hazardId:h.id,hexes:hit});
  if(!hexes.length){removedHazardIds.push(h.id);return [];}
  return [{...h,hexes}];
 });
 for(const object of list.filter(x=>objects.has(x.id)))startPlanetaryDebris(s,object,originalHazards);
 // Fighter collateral queued by ordinary ship fire must not resurrect or
 // re-target units annihilated in this simultaneous ship tier.
 if(s.fighterCollateralAttacks)s.fighterCollateralAttacks=s.fighterCollateralAttacks.filter(a=>!units.has(a.attackerId)&&!units.has(a.targetId));
 s.planetCrackerFired??={};for(const e of shots)s.planetCrackerFired[e.shipId]=s.turn;
 tier.applied=true;
 for(const e of tier.events)s.journal.push({phase:'fire_resolution',...e});
 if(removedTerrainHexes.length||removedHazardIds.length)s.journal.push({type:'planet_cracker_terrain_removed',turn:s.turn,phase:'fire_resolution',removedHazardIds,removedTerrainHexes});
}
