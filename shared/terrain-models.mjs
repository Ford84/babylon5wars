// Terrain assets are independent of ship/SCS registration. Geometry is visual;
 // the server-owned hex lists remain the authoritative terrain footprint.
import {boardHexAt,boardContains,boardCentre} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';
export const PLANET_MODELS=Object.freeze(Object.fromEntries([
 ['planet-continental','Continental','#467fb8'],['planet-gas-giant','Gas Giant','#bf9b72'],['planet-frozen','Frozen','#aac9e2'],['planet-lava','Lava','#af5632'],['planet-barren','Barren','#a59a87'],['planet-smac','SMAC','#718c70']
].map(([id,label,colour])=>[id,Object.freeze({id,label,colour,format:'glb-gzip',url:'/models/terrain/'+id+'.glb.gz'})])));
export const DEFAULT_PLANET_MODEL='planet-continental';
export const ASTEROID_FIELD_MODEL=Object.freeze({id:'asteroid-field',label:'Asteroid Field',format:'glb-gzip',url:'/models/terrain/asteroid-field.glb.gz'});
export const PLANET_EDGES=Object.freeze(['top','bottom','left','right']);
export const isPlanetModel=id=>Object.hasOwn(PLANET_MODELS,id);
export function planetaryEdgeHexes(map,edge,curvature=0){
 if(!PLANET_EDGES.includes(edge)||!Number.isInteger(curvature)||curvature<0||curvature>2)throw RangeError('Invalid planetary edge');
 const horizontal=edge==='top'||edge==='bottom',length=horizontal?map.rows:map.columns,depth=horizontal?map.columns:map.rows,out=[];
 for(let i=0;i<length;i++){
  const t=Math.abs((2*i-(length-1))/Math.max(1,length-1)),extra=Math.min(depth-1,Math.floor(curvature*(1-t*t)+.000001+(curvature?0.5:0)));
  for(let d=0;d<=extra;d++){const q=horizontal?(edge==='top'?map.columns-1-d:d):i,index=horizontal?i:(edge==='right'?map.rows-1-d:d);out.push(boardHexAt(map,q,index));}
 }
 return out;
}
const pos=p=>hexWorld(p.q,p.r),key=p=>p.q+','+p.r;
export function canonicalPlanetFootprint(map,h){
 if(!isPlanetModel(h.modelId)||!PLANET_EDGES.includes(h.boardEdge)||!Number.isInteger(h.curvature)||h.curvature<0||h.curvature>2)throw RangeError('Invalid planet model or edge placement');
 return planetaryEdgeHexes(map,h.boardEdge,h.curvature);
}
export function sameFootprint(a,b){const keys=new Set(a.map(key));return a.length===b.length&&keys.size===a.length&&b.every(p=>keys.has(key(p)));}
export function terrainPhysicalObjects(hazards=[]){
 return hazards.filter(h=>h.type==='planet'||h.type==='moon').map(h=>({id:'terrain-object:'+h.id,kind:h.type,label:(PLANET_MODELS[h.modelId]?.label??'Planet')+' '+(h.type==='moon'?'Moon':'Planet'),hexes:h.hexes,hazardIds:[h.id]}));
}
// Planet sphere tangent to a board edge. Position is calculated in world
// coordinates so both axial and staggered rectangular boards remain stable.
// The radius is deliberately a display convention, not a physical kilometre scale.
export function planetGlobePlacement(map,h){
 const edge=planetaryEdgeHexes(map,h.boardEdge,0),a=pos(edge[0]),b=pos(edge.at(-1)),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz),centre=pos(boardCentre(map));
 let nx=-dz/span,nz=dx/span;if((centre.x-mid.x)*nx+(centre.z-mid.z)*nz>0){nx=-nx;nz=-nz;}
 // Match a shallow limb to the chosen footprint: greater curvature gives a
 // deeper visible cap. Keep the full globe outside the playable centre.
 const half=span/2+12,sag=Math.max(12,12+18*(h.curvature??0)),radius=(half*half+sag*sag)/(2*sag),inset=sag+6;
 return {x:mid.x+nx*(radius-inset),z:mid.z+nz*(radius-inset),radius,normal:{x:nx,z:nz}};
}
export function terrainModelPlan(map,hazards=[]){
 const planets=[],asteroids=new Map();
 for(const h of hazards){
  if(h.type==='planet'&&isPlanetModel(h.modelId)&&PLANET_EDGES.includes(h.boardEdge)){
   planets.push({id:h.id,model:PLANET_MODELS[h.modelId],...planetGlobePlacement(map,h)});
  }else if(h.type==='moon'&&isPlanetModel(h.modelId)){
   const cells=h.hexes.filter(p=>boardContains(map,p)).map(pos);if(!cells.length)continue;
   const x=cells.reduce((n,p)=>n+p.x,0)/cells.length,z=cells.reduce((n,p)=>n+p.z,0)/cells.length,radius=Math.max(9,...cells.map(p=>Math.hypot(p.x-x,p.z-z)+9));
   planets.push({id:h.id,model:PLANET_MODELS[h.modelId],x,z,radius});
  }else if(h.type==='asteroid')for(const p of h.hexes??[])if(boardContains(map,p))asteroids.set(key(p),{...p,...pos(p)});
 }
 return {planets,asteroids:[...asteroids.values()].sort((a,b)=>a.q-b.q||a.r-b.r)};
}
export function terrainDisplayObjects(hazards=[],existing=[]){
 const covered=new Set(existing.filter(x=>x.id.startsWith('terrain-object:')).map(x=>x.id));
 return [...existing,...terrainPhysicalObjects(hazards).filter(x=>!covered.has(x.id)),...hazards.filter(h=>h.type==='asteroid').map(h=>({id:'terrain-asteroid:'+h.id,kind:'asteroid',label:'Asteroid Field',hexes:h.hexes}))];
}
