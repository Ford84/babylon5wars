import {TIRRITH_STATION_EDGE_COLUMN} from './tirrith-layout.mjs';
import {isGlobalBlackHole,isCloseBlackHole,CLOSE_BLACK_HOLE_EDGE} from './black-hole-battlefield.mjs';
// Terrain assets are independent of ship/SCS registration. Geometry is visual;
 // the server-owned hex lists remain the authoritative terrain footprint.
import {boardHexAt,boardContains,boardCentre,boardHexes} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';
export const PLANET_MODELS=Object.freeze(Object.fromEntries([
 ['planet-continental','Continental','#467fb8','earth'],['planet-gas-giant','Gas Giant','#bf9b72'],['planet-frozen','Frozen','#aac9e2','theia_prime_g'],['planet-lava','Lava','#af5632'],['planet-barren','Barren','#a59a87'],['planet-smac','SMAC','#718c70']
].map(([id,label,colour,replacement])=>[id,Object.freeze({id,label,colour,...(replacement?{format:'glb',url:'/models/terrain/high/'+replacement+'_1k.glb'}:{format:'glb-gzip',url:'/models/terrain/'+id+'.glb.gz'})})])));
// Internal asset tiers only: live texture choice comes from Tactical Graphics.
export const TIRRITH_MODEL=Object.freeze({id:'planet-tirrith',label:'Tirrith',colour:'#718c70',format:'glb',url:'/models/terrain/tirrith_low.glb',stationary:true,backgroundOnly:true});
export const BACKGROUND_PLANET_MODELS=Object.freeze({[TIRRITH_MODEL.id]:TIRRITH_MODEL});
export const DEFAULT_PLANET_QUALITY='high';
export function normalisePlanetQuality(value){return value==='standard'||value==='ultra'||value==='4k'?value:DEFAULT_PLANET_QUALITY;}
export function planetModelChoices(model,quality=DEFAULT_PLANET_QUALITY){
 const standard={...model,quality:'standard'};
 const high={...model,quality:'high',url:'/models/terrain/high/'+model.id+'.glb.gz'};
 const selected=normalisePlanetQuality(quality);
 // For the two replacement planets every quality uses the same source
 // geometry/materials and corresponding captured rendering profile.
 const rank={ultra:8,'4k':4,high:2,standard:1}[selected];
 if(model.id===TIRRITH_MODEL.id)return [[4,'high','4k'],[2,'medium','high'],[1,'low','standard']].filter(([k])=>k<=rank).map(([resolution,tier,quality])=>({...model,resolution,quality,format:'glb',url:'/models/terrain/tirrith_'+tier+'.glb'}));
 if(model.id==='planet-moon')return [8,4,2,1].filter(k=>k<=rank).map(k=>({...model,quality:({8:'ultra',4:'4k',2:'high',1:'standard'})[k],resolution:k,format:'glb',url:'/models/terrain/high/luna_'+k+'k.glb'}));
 if(model.id==='planet-continental'||model.id==='planet-frozen'){
  const earth=model.id==='planet-continental',profile=earth?'earth':'theia',prefix=earth?'earth':'theia_prime_g';
  return (earth?[8,4,2,1]:[4,2,1]).filter(k=>k<=rank).map(k=>{
   const asset={...model,quality:({8:'ultra',4:'4k',2:'high',1:'standard'})[k],resolution:k,renderProfile:profile,format:'glb',url:'/models/terrain/high/'+prefix+'_'+k+'k.glb'};
   return k===8?{...asset,url:'/models/terrain/high/earth_surface_8k.glb',layers:[{format:'glb',url:'/models/terrain/high/earth_atmosphere_8k.glb'}]}:asset;
  });
 }
 if(selected==='standard')return [standard];
 return [high,standard];
}
// Moon / Planetoid appearance choices exclude Earth-backed models at every
// quality tier. Keep the full catalogue for edge planets and legacy saves.
export const LUNA_MODEL=Object.freeze({id:'planet-moon',label:'Luna',colour:'#aaa9a7',format:'glb',url:'/models/terrain/high/luna_1k.glb'});
export const PLANETOID_MODELS=Object.freeze({...Object.fromEntries(Object.entries(PLANET_MODELS).filter(([,model])=>!planetModelChoices(model,'ultra').some(asset=>asset.renderProfile==='earth'))),[LUNA_MODEL.id]:LUNA_MODEL});
// Continental moons saved before its retirement remain valid, but cannot be selected again.
export const moonModel=id=>Object.hasOwn(PLANETOID_MODELS,id)?PLANETOID_MODELS[id]:Object.hasOwn(PLANET_MODELS,id)?PLANET_MODELS[id]:undefined;
export const BLACK_HOLE_MODEL=Object.freeze({id:'stellar-black-hole',label:'Black Hole',colour:'#090909',format:'glb-gzip',url:'/models/terrain/black-hole.glb.gz'});
export const EDGE_BODY_MODELS=Object.freeze({...PLANET_MODELS,[BLACK_HOLE_MODEL.id]:BLACK_HOLE_MODEL});
export const isBlackHole=h=>h?.modelId===BLACK_HOLE_MODEL.id;
export const DEFAULT_PLANET_MODEL='planet-continental';
export const ASTEROID_ROCK_LIBRARY=Object.freeze({id:'asteroid-rocks',format:'glb-gzip',url:'/models/terrain/asteroid-rocks.glb.gz',sceneLibrary:true});
// Legacy metadata name now resolves to the shared rock library used by the renderer.
export const ASTEROID_FIELD_MODEL=Object.freeze({...ASTEROID_ROCK_LIBRARY,id:'asteroid-field',label:'Asteroid Field'});
export const ASTEROID_MODELS=Object.freeze(Object.fromEntries(Array.from({length:10},(_,scene)=>{
 const number=String(scene+1).padStart(2,'0'),id='asteroid-'+number;
 return [id,Object.freeze({id,label:'Asteroid '+number,scene})];
})));
export const isAsteroidModel=id=>Object.hasOwn(ASTEROID_MODELS,id);
export const isIndividualAsteroid=h=>h?.type==='asteroid'&&h.modelId!==undefined;
export const hasAsteroidPlacement=h=>['modelId','asteroidCentre','asteroidRadius','asteroidRotation'].some(k=>h[k]!==undefined);
// The occupied hexes are the existing asteroid hazard, not a new solid body.
// The selected radius is a number of full hex rings around the centre.
export function asteroidFootprint(h){
 const c=h.asteroidCentre,n=h.asteroidRadius,a=h.asteroidRotation;
 if(!isAsteroidModel(h.modelId)||!c||!Number.isInteger(c.q)||!Number.isInteger(c.r)||Math.abs(c.q)>10000||Math.abs(c.r)>10000||!Number.isInteger(n)||n<0||n>4||!Number.isInteger(a)||a<0||a>=360)throw RangeError('Invalid individual asteroid placement');
 const cells=[];
 for(let q=-n;q<=n;q++)for(let r=-n;r<=n;r++)if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=n)cells.push({q:c.q+q,r:c.r+r});
 return cells;
}
export function placeIndividualAsteroid(map,h,patch={}){
 const next={...h,...patch},hexes=asteroidFootprint(next);
 if(hexes.some(p=>!boardContains(map,p)))throw RangeError('The entire asteroid footprint must be inside the map');
 return {...next,hexes};
}
export const PLANET_EDGES=Object.freeze(['top','bottom','left','right']);
export const isPlanetModel=id=>Object.hasOwn(PLANET_MODELS,id);
export const CONTINENTAL_DISTANCES=Object.freeze({distant:'Distant — Minimal Atmosphere',intermediate:'Intermediate — Extended Atmosphere',close:'Close — Surface And Atmosphere'});
export const hasContinentalDistance=h=>h?.type==='planet'&&h.modelId===DEFAULT_PLANET_MODEL&&Object.hasOwn(CONTINENTAL_DISTANCES,h.planetDistance);
export const isPlanetAtmosphere=h=>h?.type==='atmosphere'&&typeof h.id==='string'&&h.id.startsWith('planet-air:');
// One fixed globe and shell for all three distances on a given board/edge.
// Work in the same world coordinates as the renderer, including staggered boards.
// The shell depth is a scenario/display convention, not a scale in kilometres.
export function continentalPlacement(map,h){
 if(!hasContinentalDistance(h)||!PLANET_EDGES.includes(h.boardEdge))throw RangeError('Invalid continental planet distance');
 const edge=planetaryEdgeHexes(map,h.boardEdge,0),a=pos(edge[0]),b=pos(edge.at(-1)),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
 const span=Math.hypot(b.x-a.x,b.z-a.z),centre=pos(boardCentre(map));let nx=-(b.z-a.z)/span,nz=(b.x-a.x)/span;
 if((centre.x-mid.x)*nx+(centre.z-mid.z)*nz>0){nx=-nx;nz=-nz;}
 const coordinates=cell=>{const p=pos(cell),dx=p.x-mid.x,dz=p.z-mid.z;return {cell,u:dx*nx+dz*nz,t:dx*(-nz)+dz*nx};};
 const cells=[...boardHexes(map)].map(coordinates),edgeCells=edge.map(coordinates),depth=Math.max(24,...cells.map(c=>-c.u));
 const shellDepth=Math.max(60,depth*.42),radius=Math.max(span*2,depth*2,shellDepth/.12),atmosphereRadius=radius+shellDepth;
 // For a centre at outward distance d, a hex is inside a sphere of radius r
 // iff d <= u + sqrt(r²-t²) (the centre is outside the board).
 const threshold=(c,r)=>Math.abs(c.t)<=r?c.u+Math.sqrt(r*r-c.t*c.t):-Infinity;
 const closestSurface=Math.max(...cells.map(c=>threshold(c,radius)));
 const firstAir=Math.max(...cells.map(c=>threshold(c,atmosphereRadius)));
 const close=Math.min(...edgeCells.map(c=>threshold(c,radius)))-.01;
 const distant=firstAir-8;
 const intermediate=(closestSurface+12+distant)/2;
 const distance={distant,intermediate,close}[h.planetDistance];
 const surface=cells.filter(c=>threshold(c,radius)>=distance).map(c=>c.cell);
 const atmosphere=cells.filter(c=>threshold(c,atmosphereRadius)>=distance&&threshold(c,radius)<distance).map(c=>c.cell);
 return {x:mid.x+nx*distance,z:mid.z+nz*distance,radius,normal:{x:nx,z:nz},atmosphereRadius,atmosphereHexCount:atmosphere.length,atmosphereMode:'edge',surface,atmosphere};
}
export function placeContinentalPlanet(map,h,patch={}){
 const next={...h,...patch},placement=continentalPlacement(map,next);
 return {...next,hexes:placement.surface};
}
export function continentalAtmosphere(map,h){
 const {atmosphere}=continentalPlacement(map,h);
 return {id:'planet-air:'+h.id,type:'atmosphere',bodyId:h.id,thickness:1,hexes:atmosphere};
}
// Used on both setup preview and the server. Persist generated ordinary
// hazards so all existing atmospheric movement/landing rules work unchanged.
export function withPlanetAtmospheres(map,hazards=[]){
 const bodies=hazards.filter(hasContinentalDistance),ids=new Set(bodies.map(h=>h.id));
 const ordinary=hazards.filter(h=>!isPlanetAtmosphere(h)&&!(h.type==='atmosphere'&&ids.has(h.bodyId))).map(h=>hasContinentalDistance(h)?placeContinentalPlanet(map,h):h);
 return [...ordinary,...bodies.map(h=>continentalAtmosphere(map,h)).filter(h=>h.hexes.length)];
}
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
 if(!Object.hasOwn(EDGE_BODY_MODELS,h.modelId)||!PLANET_EDGES.includes(h.boardEdge)||!Number.isInteger(h.curvature)||h.curvature<0||h.curvature>2)throw RangeError('Invalid planet model or edge placement');
 if(h.planetDistance!==undefined){if(!hasContinentalDistance(h))throw RangeError('Invalid continental planet distance');return continentalPlacement(map,h).surface;}
 return planetaryEdgeHexes(map,h.boardEdge,h.curvature);
}
export function sameFootprint(a,b){const keys=new Set(a.map(key));return a.length===b.length&&keys.size===a.length&&b.every(p=>keys.has(key(p)));}
export function terrainPhysicalObjects(hazards=[]){
 return hazards.filter(h=>(h.type==='planet'||h.type==='moon')&&h.hexes?.length).map(h=>({id:'terrain-object:'+h.id,kind:isBlackHole(h)?'black-hole':h.type,label:isBlackHole(h)?'Black Hole':((h.type==='moon'?moonModel(h.modelId):PLANET_MODELS[h.modelId])?.label??'Planet')+' '+(h.type==='moon'?'Moon':'Planet'),hexes:h.hexes,hazardIds:[h.id,...hazards.filter(x=>x.bodyId===h.id&&['atmosphere','gravity'].includes(x.type)).map(x=>x.id)]}));
}
// Linked gravity keeps its configured strength and coverage, but its target
// follows the parent's current geometry. Edge planets use general gravity;
// painted moon footprints use the occupied cell nearest their centroid.
export function planetaryGravityTarget(map,body){
 if(body.type==='planet')return {edgeCells:planetaryEdgeHexes(map,body.boardEdge,0)};
 const cells=body.hexes??[];
 if(!cells.length)throw RangeError('A linked moon requires an occupied source hex');
 const q=cells.reduce((n,p)=>n+p.q,0)/cells.length,r=cells.reduce((n,p)=>n+p.r,0)/cells.length;
 const distance=p=>Math.max(Math.abs(p.q-q),Math.abs(p.r-r),Math.abs(p.q+p.r-q-r));
 return {source:[...cells].sort((a,b)=>distance(a)-distance(b)||a.q-b.q||a.r-b.r)[0]};
}
export const TERRAIN_DISPLAY_COLOURS=Object.freeze({debris:'#b68e80',atmosphere:'#71c6df',gravity:'#ddba68',asteroid:'#b8b9bb',dust:'#b9906a',nebula:'#b599ee','meteor-swarm':'#f59756','electromagnetic-storm':'#79a9ff','dark-matter-cloud':'#766c9d',planet:'#4c9abe',moon:'#9cb8ce'});
const terrainLabels=Object.freeze({asteroid:'Asteroid Field',debris:'Debris Field',atmosphere:'Atmosphere',gravity:'Gravity Well',dust:'Dust Cloud',nebula:'Local Nebula (Visual Only)', 'meteor-swarm':'Meteor Swarm','electromagnetic-storm':'Electromagnetic Storm','dark-matter-cloud':'Dark Matter Cloud'});
// Planet sphere tangent to a board edge. Position is calculated in world
// coordinates so both axial and staggered rectangular boards remain stable.
// The radius is deliberately a display convention, not a physical kilometre scale.
export function planetGlobePlacement(map,h){
 if(hasContinentalDistance(h)){const {surface,atmosphere,...geometry}=continentalPlacement(map,h);return geometry;}
 const edge=planetaryEdgeHexes(map,h.boardEdge,0),a=pos(edge[0]),b=pos(edge.at(-1)),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz),centre=pos(boardCentre(map));
 let nx=-dz/span,nz=dx/span;if((centre.x-mid.x)*nx+(centre.z-mid.z)*nz>0){nx=-nx;nz=-nz;}
 // Match a shallow limb to the chosen footprint: greater curvature gives a
 // deeper visible cap. Keep the full globe outside the playable centre.
 const half=span/2+12,sag=Math.max(12,12+18*(h.curvature??0)),radius=(half*half+sag*sag)/(2*sag),inset=sag+6;
 return {x:mid.x+nx*(radius-inset),z:mid.z+nz*(radius-inset),radius,normal:{x:nx,z:nz}};
}
// Fit a shallow enlarged limb to the existing surface footprint. The
// authoritative surface and atmosphere hexes never change. The envelope
// includes the farthest linked atmospheric cell, not an invented rule zone.
export function atmosphericPlanetPlacement(map,h,hazards=[]){
 if(hasContinentalDistance(h))return planetGlobePlacement(map,h);
 const standard=planetGlobePlacement(map,h);
 const linked=hazards.filter(a=>a.type==='atmosphere'&&a.bodyId===h.id);
 const surface=new Set(canonicalPlanetFootprint(map,h).map(key)),affected=new Set(linked.flatMap(a=>a.hexes??[]).filter(c=>boardContains(map,c)&&!surface.has(key(c))).map(key));
 if(!affected.size)return standard;
 const edge=planetaryEdgeHexes(map,h.boardEdge,0),a=pos(edge[0]),b=pos(edge.at(-1)),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},n=standard.normal;
 const cells=[...boardHexes(map)].filter(c=>!surface.has(key(c)));
 if(!cells.length)return standard;
 const span=Math.hypot(b.x-a.x,b.z-a.z)+24;
 const depth=Math.max(...cells.map(c=>{const p=pos(c);return Math.hypot(p.x-mid.x,p.z-mid.z);}));
 const radius=Math.max(standard.radius,2*span,2*depth);
 // Keep all non-surface hex centres and their inscribed hex radius outside
 // the opaque sphere; flattening the original cap must not swallow ships.
 const margin=Math.sqrt(3)*6+.1;
 let inset=standard.radius-Math.hypot(standard.x-mid.x,standard.z-mid.z);
 for(const c of cells){
  const p=pos(c),dx=p.x-mid.x,dz=p.z-mid.z,u=-(dx*n.x+dz*n.z),t=dx*(-n.z)+dz*n.x;
  const limit=(radius+margin)**2-t*t;
  if(limit>0)inset=Math.min(inset,radius+u-Math.sqrt(limit));
 }
 const x=mid.x+n.x*(radius-inset),z=mid.z+n.z*(radius-inset);
 const atmosphereRadius=Math.max(radius+1,...cells.filter(c=>affected.has(key(c))).map(c=>{const p=pos(c);return Math.hypot(p.x-x,p.z-z)+12;}));
 return {x,z,radius,normal:n,atmosphereRadius,atmosphereHexCount:affected.size,atmosphereMode:affected.size===cells.length?'full':'edge'};
}
// Fit the outer disc (nominal GLB radius ratio 4.34) to the bottom edge, not the event horizon.
// Model centre stays outside the grid; display scale never changes the rules footprint.
export function closeBlackHolePlacement(map){
 const edge=planetaryEdgeHexes(map,CLOSE_BLACK_HOLE_EDGE,0),a=pos(edge[0]),b=pos(edge.at(-1));
 const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},span=Math.hypot(b.x-a.x,b.z-a.z);
 const {normal}=planetGlobePlacement(map,{boardEdge:CLOSE_BLACK_HOLE_EDGE,curvature:0});
 const discRadius=span+12,radius=discRadius/4.34,offset=discRadius+Math.sqrt(3)*6;
 return {x:mid.x+normal.x*offset,z:mid.z+normal.z*offset,radius,normal,discRadius};
}
export const isTirrithBoard=map=>map?.columns===140&&map?.rows===80&&map?.shape==='rectangular';
// Earth–Moon analogue. Tirrith's published radius and lunar orbit are unknown.
// The existing displayed lunar radius is the scale reference for both bodies.
export const TIRRITH_EARTH_RADIUS_RATIO=6371/1737.4;
export const TIRRITH_LUNAR_ORBIT_RADII=384400/1737.4;
export const TIRRITH_MOON_VISUAL_SCALE=1.25;
export function tirrithCelestialPlacement(map){
 if(!isTirrithBoard(map))return [];
 const edge=planetaryEdgeHexes(map,'left',0),a=pos(edge[0]),b=pos(edge.at(-1));
 const mid=pos(boardHexAt(map,TIRRITH_STATION_EDGE_COLUMN,0));
 const {normal}=planetGlobePlacement(map,{boardEdge:'left',curvature:0});
 const span=Math.hypot(b.x-a.x,b.z-a.z);
 const moonRadius=span*.20,visibleMoonRadius=moonRadius*TIRRITH_MOON_VISUAL_SCALE;
 const moonOffset=visibleMoonRadius-6;
 const at=d=>({x:mid.x+normal.x*d,z:mid.z+normal.z*d});
 const moonCentre=at(moonOffset);
 return [
  {id:'tirrith-background',model:TIRRITH_MODEL,...at(moonOffset+visibleMoonRadius*TIRRITH_LUNAR_ORBIT_RADII),
   radius:visibleMoonRadius*TIRRITH_EARTH_RADIUS_RATIO,
   backgroundAnchor:{...moonCentre,radius:visibleMoonRadius,normal}},
  {id:'tirrith-fixed-moon',model:{...LUNA_MODEL,stationary:true},...moonCentre,radius:moonRadius}
 ];
}
// Orthographic tactical maps need a compressed background presentation. Preserve
// the planet's angular size from the camera while keeping its physical orbit
// in the placement record. The moon and all tactical hexes stay unchanged.
export function tirrithBackgroundDisplay(body,camera){
 const anchor=body.backgroundAnchor;
 if(!anchor||!camera)return body;
 const moonDistance=Math.hypot(camera.x-anchor.x,camera.y??0,camera.z-anchor.z);
 const planetDistance=Math.hypot(camera.x-body.x,camera.y??0,camera.z-body.z);
 const radius=body.radius*moonDistance/Math.max(1,planetDistance);
 const offset=9*anchor.radius+radius;
 return {...body,x:anchor.x+anchor.normal.x*offset,z:anchor.z+anchor.normal.z*offset,radius};
}
export function tirrithMoonHazard(map){
 const moon=tirrithCelestialPlacement(map).find(p=>p.id==='tirrith-fixed-moon');
 if(!moon)return null;
 const hexes=[...boardHexes(map)].filter(h=>{const p=pos(h);return Math.hypot(p.x-moon.x,p.z-moon.z)<=moon.radius*1.25;});
 if(!hexes.length)throw Error('Fixed lunar limb must intersect the board');
 return {id:moon.id,type:'moon',modelId:'planet-moon',hexes};
}
export function terrainModelPlan(map,hazards=[]){
 const planets=[],asteroids=new Map(),rocks=[];
 const tirrith=isTirrithBoard(map);
 if(tirrith)planets.push(...tirrithCelestialPlacement(map));
 for(const h of hazards){
  if(tirrith&&h.id==='tirrith-fixed-moon')continue;
  if(isCloseBlackHole(h)){
   planets.push({id:h.id,model:BLACK_HOLE_MODEL,...closeBlackHolePlacement(map)});
  }else if(isGlobalBlackHole(h)&&boardContains(map,h.source)){
   planets.push({id:h.id,model:BLACK_HOLE_MODEL,...pos(h.source),radius:Math.sqrt(3)*6});
  }else if(h.type==='planet'&&Object.hasOwn(EDGE_BODY_MODELS,h.modelId)&&PLANET_EDGES.includes(h.boardEdge)){
   planets.push({id:h.id,model:EDGE_BODY_MODELS[h.modelId],...(isBlackHole(h)?planetGlobePlacement(map,h):atmosphericPlanetPlacement(map,h,hazards))});
  }else if(h.type==='moon'&&moonModel(h.modelId)){
   const cells=h.hexes.filter(p=>boardContains(map,p)).map(pos);if(!cells.length)continue;
   const x=cells.reduce((n,p)=>n+p.x,0)/cells.length,z=cells.reduce((n,p)=>n+p.z,0)/cells.length,radius=Math.max(9,...cells.map(p=>Math.hypot(p.x-x,p.z-z)+9));
   planets.push({id:h.id,model:tirrith?{...moonModel(h.modelId),stationary:true}:moonModel(h.modelId),x,z,radius});
  }else if(isIndividualAsteroid(h)){
   if(!isAsteroidModel(h.modelId)||!boardContains(map,h.asteroidCentre))continue;
   // Unit bounding radius from the extracted library; use the inscribed
   // world-space radius of the ring footprint, preserving original proportions.
   rocks.push({id:h.id,model:ASTEROID_MODELS[h.modelId],...pos(h.asteroidCentre),radius:Math.sqrt(3)*6+18*h.asteroidRadius,rotation:h.asteroidRotation*Math.PI/180});
  }else if(h.type==='asteroid')for(const p of h.hexes??[])if(boardContains(map,p))asteroids.set(key(p),{...p,...pos(p)});
 }
 return {planets,asteroids:[...asteroids.values()].sort((a,b)=>a.q-b.q||a.r-b.r),rocks};
}
export function terrainDisplayObjects(hazards=[],existing=[]){
 const bodies=terrainPhysicalObjects(hazards).map(o=>{const h=hazards.find(x=>x.id===o.hazardIds[0]);return {...o,terrainKind:isBlackHole(h)?'stellar':h.type,...(h.modelId==='planet-gas-giant'||h.gasGiant===true?{kind:'zone',label:o.label+' (No Solid Surface)'}:{})};});
 const objects=new Map(existing.map(o=>[o.id,o]));
 for(const o of bodies)objects.set(o.id,o);
 for(const h of hazards){
  if(isGlobalBlackHole(h)){
   if(!isCloseBlackHole(h))objects.set('terrain-object:'+h.id,{id:'terrain-object:'+h.id,kind:'black-hole',terrainKind:'stellar',label:'Black Hole · Event Horizon',hexes:[{...h.source}]});
   objects.set('terrain-zone:'+h.id,{id:'terrain-zone:'+h.id,kind:'gravity',terrainKind:'gravity',label:'Black Hole Gravity · Strength '+h.strength+(isCloseBlackHole(h)?' (Board-wide · Bottom Edge)':' (Board-wide)'),hexes:h.hexes,overlay:false});continue;
  }
  if(!Object.hasOwn(terrainLabels,h.type))continue;
  const id=(h.type==='asteroid'?'terrain-asteroid:':'terrain-zone:')+h.id,body=hazards.find(x=>x.id===h.bodyId),parent=body?EDGE_BODY_MODELS[body.modelId]?.label:null;
  const detail=h.type==='atmosphere'?' · Thickness '+h.thickness:['gravity','debris'].includes(h.type)?' · Strength '+h.strength:h.type==='electromagnetic-storm'&&h.turns?.length?' · Turns '+h.turns.join(', '):'';
  const global=h.type==='electromagnetic-storm'&&h.id.startsWith('battlefield-storm:');
  objects.set(id,{id,kind:h.type,label:(isIndividualAsteroid(h)?ASTEROID_MODELS[h.modelId]?.label??'Individual Asteroid':terrainLabels[h.type])+detail+(parent?' · '+parent:'')+(global?' (Board-wide)':''),hexes:h.hexes,terrainKind:h.type,...(global?{overlay:false}:{})});
 }
 return [...objects.values()];
}
