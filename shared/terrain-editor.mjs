import {isGlobalBlackHole,isGeneratedBlackHoleId,makeBlackHoleField,validateBlackHoleField,BLACK_HOLE_MAP} from './black-hole-battlefield.mjs';
import {MAP_PRESETS,boardHexes,boardContains,boardHexAt} from './battle-setup.mjs';
import {validateTerrainHazards} from './terrain-hazards.mjs';
import {canonicalPlanetFootprint,isBlackHole,BLACK_HOLE_MODEL,sameFootprint,DEFAULT_PLANET_MODEL,planetaryEdgeHexes,TERRAIN_DISPLAY_COLOURS} from './terrain-models.mjs';
export {planetaryEdgeHexes};
export const BATTLEFIELD_TYPES=Object.freeze({'normal-space':'Normal Space',hyperspace:'Hyperspace',nebula:'Nebula','electromagnetic-storm':'Electromagnetic Storm','black-hole':'Black Hole'});
export const TERRAIN_LABELS=Object.freeze({debris:'Debris Field',planet:'Planet',moon:'Moon / Planetoid',atmosphere:'Atmosphere',gravity:'Gravity Well',asteroid:'Asteroid Field',dust:'Dust Cloud',nebula:'Nebula (Local Visual Zone)','meteor-swarm':'Meteor Swarm','electromagnetic-storm':'Electromagnetic Storm (Local Zone)','dark-matter-cloud':'Dark Matter Cloud'});
export const TERRAIN_COLOURS=TERRAIN_DISPLAY_COLOURS;
const prefix='battlefield-storm:';
export const isGlobalStorm=h=>h?.type==='electromagnetic-storm'&&typeof h.id==='string'&&h.id.startsWith(prefix);
export const isGeneratedTerrain=h=>typeof h?.id==='string'&&(h.id.startsWith(prefix)||isGeneratedBlackHoleId(h));
export function battlefieldType(game){
 if(game?.map_environment==='hyperspace')return 'hyperspace';
 if(game?.terrain_hazards?.some(isGlobalBlackHole))return BLACK_HOLE_MAP;
 if(game?.terrain_type==='nebula')return 'nebula';
 if(game?.terrain_hazards?.some(isGlobalStorm))return 'electromagnetic-storm';
 return 'normal-space';
}
export function battlefieldSettings(type,mapPreset,localHazards=[],{blackHoleStrength=1}={}){
 if(!Object.hasOwn(BATTLEFIELD_TYPES,type)||!Object.hasOwn(MAP_PRESETS,mapPreset))throw RangeError('Invalid battlefield type or map');
 if(!Array.isArray(localHazards)||localHazards.some(h=>isGeneratedTerrain(h)))throw RangeError('Board-wide terrain IDs are reserved');
 const map=MAP_PRESETS[mapPreset],hazards=localHazards.map(h=>h?.type==='planet'?{...h,hexes:canonicalPlanetFootprint(map,h)}:h);
 if(type===BLACK_HOLE_MAP)hazards.push(makeBlackHoleField(map,blackHoleStrength));
 if(type==='electromagnetic-storm'){
  if(hazards.some(h=>h.type==='electromagnetic-storm'))throw RangeError('Remove local storm zones before choosing a board-wide electromagnetic storm');
  const cells=[...boardHexes(map)];
  for(let i=0;i<cells.length;i+=10000)hazards.push({id:prefix+(i/10000+1),type:'electromagnetic-storm',hexes:cells.slice(i,i+10000)});
 }
 return {mapEnvironment:type==='hyperspace'?'hyperspace':'normal-space',terrainType:type==='nebula'?'nebula':type==='hyperspace'?'hyperspace':'clear-space',terrainHazards:validateMapHazards(mapPreset,hazards)};
}
export function validateMapHazards(mapPreset,hazards){
 const map=MAP_PRESETS[mapPreset];if(!map)throw RangeError('Invalid terrain map');
 const checked=validateTerrainHazards(hazards),bodies=new Set(checked.filter(h=>['planet','moon'].includes(h.type)).map(h=>h.id));
 for(const h of checked){if(h.type==='atmosphere'&&h.bodyId&&checked.some(b=>b.id===h.bodyId&&isBlackHole(b)))throw RangeError('A black hole has no planetary atmosphere');if(h.bodyId!==undefined&&!bodies.has(h.bodyId))throw RangeError('Linked hazard requires an existing planet or moon');if(h.type==='planet'&&!sameFootprint(h.hexes,canonicalPlanetFootprint(map,h)))throw RangeError('Planet hexes must match its edge footprint');if(h.hexes.some(x=>!boardContains(map,x))||h.type==='gravity'&&h.source&&!boardContains(map,h.source))throw RangeError('Terrain hazards must be inside the selected map');if(new Set(h.hexes.map(hexKey)).size!==h.hexes.length)throw RangeError('Duplicate hexes in terrain zone');}
 validateBlackHoleField(map,checked);
 return checked;
}
export const hexKey=p=>p.q+','+p.r;
export const hexDistance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs((a.q+a.r)-(b.q+b.r)));
export function paintTerrainHexes(map,hexes,centre,radius=0,erase=false){
 if(!boardContains(map,centre)||!Number.isInteger(radius)||radius<0||radius>4)throw RangeError('Invalid terrain brush');
 const cells=new Map(hexes.map(p=>[hexKey(p),p]));
 for(let q=centre.q-radius;q<=centre.q+radius;q++)for(let r=centre.r-radius;r<=centre.r+radius;r++){
  const p={q,r};if(boardContains(map,p)&&hexDistance(p,centre)<=radius){if(erase)cells.delete(hexKey(p));else cells.set(hexKey(p),p);}
 }
 return [...cells.values()];
}
export function newTerrainZone(type,zones,map=MAP_PRESETS.standard){
 if(!['individual-asteroid','black-hole'].includes(type)&&!Object.hasOwn(TERRAIN_LABELS,type))throw RangeError('Invalid terrain zone type');
 let n=1;while(zones.some(h=>h.id==='terrain-'+n))n++;
 if(type==='black-hole')return {id:'terrain-'+n,type:'planet',modelId:BLACK_HOLE_MODEL.id,boardEdge:'bottom',curvature:0,hexes:planetaryEdgeHexes(map,'bottom',0)};
 if(type==='individual-asteroid')return {id:'terrain-'+n,type:'asteroid',modelId:'asteroid-01',asteroidRadius:0,asteroidRotation:0,hexes:[]};
 return {id:'terrain-'+n,type,hexes:[],...(type==='planet'?{modelId:DEFAULT_PLANET_MODEL,boardEdge:'bottom',curvature:0,hexes:planetaryEdgeHexes(map,'bottom',0)}:type==='moon'?{modelId:'planet-barren'}:type==='debris'?{strength:1}:type==='atmosphere'?{thickness:1}:type==='gravity'?{strength:1,edge:0}:type==='meteor-swarm'?{classModifier:0}:{})};
}
