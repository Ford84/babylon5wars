// B5W 2E Rules Compendium printed p89 (PDF p90), Planet-Cracker Beam.
// Source: Vorlon Planet-Killer Version 2: 2E/SF, p1.
// Scenario convention: one firing per battle rather than 1,000-turn recharge.
// Pure server-side rule module. No conventional hit, damage, EW, capacitor,
// interception, armour, critical-effect or line-of-sight calculation.
import {advanceHex} from './movement-rules.mjs';
export const PLANET_KILLER_ID='vorlon-planet-killer-v2-2e-sf';
export const PLANET_KILLER_SOURCE='5892dd5df9f4b4b6eb2084d06f03c3dcb2be8538a2a34737d43cbe0a40dc2a41';
export const PLANET_CRACKER_ID='planet-cracker-beam';
export const PLANET_CRACKER_RANGE=4;
const requireRule=(ok,message)=>{if(!ok)throw new RangeError(message);};
const id=x=>typeof x==='string'&&x.length>0;
const positive=x=>Number.isSafeInteger(x)&&x>=1;
const hex=x=>x&&Number.isSafeInteger(x.q)&&Number.isSafeInteger(x.r);
const key=x=>x.q+','+x.r;
const stellarKinds=new Set(['stellar-body','star','brown-dwarf','black-hole','neutron-star','white-dwarf','pulsar']);
const physicalKinds=new Set(['planet','moon','asteroid','comet','debris','object','physical-object',...stellarKinds]);
// Zones are not objects. Unknown classifications fail closed: the scenario
// must identify a physical body rather than infer it from a gravity field.
const zoneKinds=new Set(['zone','atmosphere','gravity','dust','nebula','meteor-swarm','electromagnetic-storm','dark-matter-cloud']);
function mountFor(hull){
 if(hull?.id!==PLANET_KILLER_ID||hull.source?.sha256!==PLANET_KILLER_SOURCE||hull.faction!=='Vorlon Empire'||hull.class!=='enormous')return null;
 const mounts=hull.weaponMounts?.filter(m=>m.weaponId===PLANET_CRACKER_ID)??[];
 if(mounts.length!==1)return null;
 const mount=mounts[0],system=hull.scs?.systems?.find(s=>s.id===mount.id&&s.kind==='weapon'&&s.section==='forward');
 return system&&positive(system.boxes)?system:null;
}
export const isPlanetCrackerHull=hull=>!!mountFor(hull);
export const planetCrackerObjectKind=kind=>physicalKinds.has(kind)||zoneKinds.has(kind);
export const planetCrackerObjectCategory=kind=>stellarKinds.has(kind)?'stellar':physicalKinds.has(kind)?'physical':zoneKinds.has(kind)?'zone':null;
export const planetCrackerSystem=(hull,systemId)=>mountFor(hull)?.id===systemId&&id(systemId);
export function planetCrackerHexes(ship){
 requireRule(hex(ship)&&Number.isInteger(ship.facing)&&ship.facing>=0&&ship.facing<6,'Invalid beam origin or facing');
 const result=[];let position={q:ship.q,r:ship.r};
 for(let i=0;i<PLANET_CRACKER_RANGE;i++){position=advanceHex(position,ship.facing);result.push(position);}
 return result;
}
function damageTrack(damage,system){
 const marked=damage?.tracks?.[system.id]?.marked;
 requireRule(Number.isSafeInteger(marked)&&marked>=0,'Missing or invalid authoritative damage track: '+system.id);
 return marked;
}
export function planetCrackerReadiness({hull,damage,turn,readyTurn=1,firedTurn=null}){
 requireRule(positive(turn)&&positive(readyTurn)&&(firedTurn===null||positive(firedTurn)&&firedTurn<=turn),'Invalid beam firing history or scenario readiness turn');
 const beam=mountFor(hull),command=hull?.scs?.systems?.filter(s=>s.kind==='command')??[];
 if(!beam||command.length!==1||!positive(command[0].boxes))return {ready:false,reason:'unreviewed-planet-killer'};
 if(!damage||typeof damage!=='object')return {ready:false,reason:'missing-damage-state'};
 if(damage.shipDestroyed)return {ready:false,reason:'ship-destroyed'};
 if(firedTurn!==null)return {ready:false,reason:'already-fired'};
 if(turn<readyTurn)return {ready:false,reason:'scenario-recharge'};
 const commandDead=damageTrack(damage,command[0])>=command[0].boxes;
 const beamDead=damageTrack(damage,beam)>=beam.boxes||[...(damage.sectionsLost??[]),...(damage.destroyedSections??[])].includes(beam.section);
 if(commandDead)return {ready:false,reason:'command-destroyed'};
 if(beamDead)return {ready:false,reason:'beam-destroyed'};
 return {ready:true,reason:null};
}
function occupied(entity){
 const cells=entity.hexes??[entity];
 requireRule(Array.isArray(cells)&&cells.length>0&&cells.every(hex),'Invalid occupied hexes: '+entity.id);
 return cells;
}
function validateEntities(entities,label){
 requireRule(Array.isArray(entities),'Invalid '+label+' list');
 const ids=new Set();
 for(const x of entities){
  requireRule(x&&id(x.id)&&!ids.has(x.id),'Missing or duplicate '+label+' ID');ids.add(x.id);occupied(x);
 }
}
// All inputs are authoritative committed board data. Units include only
// on-map combatants, not embarked craft. Objects have explicit physical
// categories; environmental zones are retained, never guessed to be planets.
// A multi-hex physical object is destroyed in its entirety if any occupied
// hex intersects the row (scenario representation convention).
export function resolvePlanetCrackerBeam({hull,ship,damage,turn,readyTurn=1,firedTurn=null,units,objects=[]}){
 requireRule(id(ship?.id),'Missing firing ship ID');
 const readiness=planetCrackerReadiness({hull,damage,turn,readyTurn,firedTurn});
 requireRule(readiness.ready,'Planet-Cracker Beam unavailable: '+readiness.reason);
 const hexes=planetCrackerHexes(ship),affected=new Set(hexes.map(key));
 validateEntities(units,'unit');validateEntities(objects,'object');
 requireRule(units.some(x=>x.id===ship.id&&x.q===ship.q&&x.r===ship.r),'Firing ship missing from authoritative board');
 for(const x of objects)requireRule(physicalKinds.has(x.kind)||zoneKinds.has(x.kind),'Unknown physical object or zone classification: '+x.kind);
 const intersects=x=>occupied(x).some(p=>affected.has(key(p)));
 const removedUnits=units.filter(x=>x.id!==ship.id&&intersects(x)).map(x=>x.id);
 const removedObjects=objects.filter(x=>physicalKinds.has(x.kind)&&!stellarKinds.has(x.kind)&&intersects(x)).map(x=>x.id);
 const unitIds=new Set(removedUnits),objectIds=new Set(removedObjects);
 return {firedTurn:turn,hexes,removedUnits,removedObjects,
  units:units.filter(x=>!unitIds.has(x.id)),objects:objects.filter(x=>!objectIds.has(x.id)),
  event:{type:'planet_cracker_fired',shipId:ship.id,turn,hexes,removedUnits,removedObjects}};
}
