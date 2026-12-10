import {MAP_PRESETS,boardHexes,boardContains,boardHexAt} from './battle-setup.mjs';
import {validateTerrainHazards} from './terrain-hazards.mjs';
export const BATTLEFIELD_TYPES=Object.freeze({'normal-space':'Normal Space',hyperspace:'Hyperspace',nebula:'Nebula','electromagnetic-storm':'Electromagnetic Storm'});
export const TERRAIN_LABELS=Object.freeze({debris:'Debris Field',atmosphere:'Atmosphere',gravity:'Gravity Well',asteroid:'Asteroid Field',dust:'Dust Cloud',nebula:'Nebula (Legacy Local Zone)','meteor-swarm':'Meteor Swarm','electromagnetic-storm':'Electromagnetic Storm (Local Zone)','dark-matter-cloud':'Dark Matter Cloud'});
export const TERRAIN_COLOURS=Object.freeze({debris:'#b68e80',atmosphere:'#71c6df',gravity:'#ddba68',asteroid:'#b8b9bb',dust:'#b9906a',nebula:'#b599ee','meteor-swarm':'#f59756','electromagnetic-storm':'#79a9ff','dark-matter-cloud':'#766c9d',planet:'#4c9abe'});
const prefix='battlefield-storm:';
export const isGlobalStorm=h=>h?.type==='electromagnetic-storm'&&typeof h.id==='string'&&h.id.startsWith(prefix);
export function battlefieldType(game){
 if(game?.map_environment==='hyperspace')return 'hyperspace';
 if(game?.terrain_type==='nebula')return 'nebula';
 if(game?.terrain_hazards?.some(isGlobalStorm))return 'electromagnetic-storm';
 return 'normal-space';
}
export function battlefieldSettings(type,mapPreset,localHazards=[]){
 if(!Object.hasOwn(BATTLEFIELD_TYPES,type)||!Object.hasOwn(MAP_PRESETS,mapPreset))throw RangeError('Invalid battlefield type or map');
 if(!Array.isArray(localHazards)||localHazards.some(h=>typeof h?.id==='string'&&h.id.startsWith(prefix)))throw RangeError('Board-wide storm IDs are reserved');
 const map=MAP_PRESETS[mapPreset],hazards=[...localHazards];
 if(type==='electromagnetic-storm'){
  if(hazards.some(h=>h.type==='electromagnetic-storm'))throw RangeError('Remove local storm zones before choosing a board-wide electromagnetic storm');
  const cells=[...boardHexes(map)];
  for(let i=0;i<cells.length;i+=10000)hazards.push({id:prefix+(i/10000+1),type:'electromagnetic-storm',hexes:cells.slice(i,i+10000)});
 }
 return {mapEnvironment:type==='hyperspace'?'hyperspace':'normal-space',terrainType:type==='nebula'?'nebula':type==='hyperspace'?'hyperspace':'clear-space',terrainHazards:validateMapHazards(mapPreset,hazards)};
}
export function validateMapHazards(mapPreset,hazards){
 const map=MAP_PRESETS[mapPreset];if(!map)throw RangeError('Invalid terrain map');
 const checked=validateTerrainHazards(hazards);
 for(const h of checked){if(h.hexes.some(x=>!boardContains(map,x))||h.type==='gravity'&&h.source&&!boardContains(map,h.source))throw RangeError('Terrain hazards must be inside the selected map');if(new Set(h.hexes.map(hexKey)).size!==h.hexes.length)throw RangeError('Duplicate hexes in terrain zone');}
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
export function newTerrainZone(type,zones){
 if(!Object.hasOwn(TERRAIN_LABELS,type))throw RangeError('Invalid terrain zone type');
 let n=1;while(zones.some(h=>h.id==='terrain-'+n))n++;
 return {id:'terrain-'+n,type,hexes:[],...(type==='debris'?{strength:1}:type==='atmosphere'?{thickness:1}:type==='gravity'?{strength:1,edge:0}:type==='meteor-swarm'?{classModifier:0}:{})};
}
// Default landscape screen orientation: increasing q goes upwards; r goes right.
export function planetaryEdgeHexes(map,edge,curvature=0){
 if(!['top','bottom','left','right'].includes(edge)||!Number.isInteger(curvature)||curvature<0||curvature>2)throw RangeError('Invalid planetary edge');
 const horizontal=edge==='top'||edge==='bottom',length=horizontal?map.rows:map.columns,depth=horizontal?map.columns:map.rows,out=[];
 for(let i=0;i<length;i++){
  const t=Math.abs((2*i-(length-1))/Math.max(1,length-1)),extra=Math.min(depth-1,Math.floor(curvature*(1-t*t)+.000001+(curvature?0.5:0)));
  for(let d=0;d<=extra;d++){const q=horizontal?(edge==='top'?map.columns-1-d:d):i,index=horizontal?i:(edge==='right'?map.rows-1-d:d);out.push(boardHexAt(map,q,index));}
 }
 return out;
}
