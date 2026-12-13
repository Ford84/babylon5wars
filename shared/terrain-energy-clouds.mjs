// Presentation only. Local nebulae are scenic; storm activity follows the
// existing scenario schedule. Neither changes the environmental rules.
import {connectedTerrainClusters} from './terrain-debris.mjs';
import {hexWorld} from './map-camera.mjs';
export const ENERGY_CLOUD_LIMITS=Object.freeze({nebulaWisps:480,stormWisps:320,stormArcs:96});
export const STORM_PERIOD_SECONDS=12;
const TAU=Math.PI*2;
function random(q,r,kind){let x=(Math.imul(q+10000,65537)+r+10000+kind*7919)>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function allocate(budgets,limit){
 const counts=budgets.map(()=>0);
 for(let pass=0;limit>0;pass++){
  let used=0;
  for(let i=0;i<counts.length&&limit>0;i++)if(pass<budgets[i]){counts[i]++;limit--;used++;}
  if(!used)break;
 }
 return counts;
}
function scatter(clusters,limit,budget,kind,build){
 const counts=allocate(clusters.map(c=>budget(c.length)),limit);
 return clusters.flatMap((cells,i)=>{
  const rng=random(cells[0].q,cells[0].r,kind),count=counts[i];
  return Array.from({length:count},(_,j)=>{const c=cells[Math.floor((j+.5)*cells.length/count)];return build(c,hexWorld(c.q,c.r),rng,j);});
 });
}
function summary(clusters){return {hexCount:clusters.reduce((n,c)=>n+c.length,0),clusterCount:clusters.length};}
function wisps(clusters,storm){
 const limit=storm?ENERGY_CLOUD_LIMITS.stormWisps:ENERGY_CLOUD_LIMITS.nebulaWisps;
 return scatter(clusters,limit,n=>Math.min(limit,Math.ceil(n+ (storm?4:8)*Math.sqrt(n))),storm?32:31,(c,p,rng,j)=>{
  const angle=rng()*TAU,offset=Math.sqrt(rng())*3.4;
  return {q:c.q,r:c.r,x:p.x+Math.cos(angle)*offset,y:(rng()-.5)*(storm?12:22),z:p.z+Math.sin(angle)*offset,
   size:(storm?12:17)+rng()*(storm?7:10),phase:rng()*TAU,tint:rng(),drift:storm?.9:1.25,band:j%2};
 });
}
export function isLocalStormActive(h,turn=null){
 return h.type==='electromagnetic-storm'&&!String(h.id??'').startsWith('battlefield-storm:')&&(turn===null||!h.turns||h.turns.includes(turn));
}
export function energyCloudPlan(map,hazards=[],turn=null){
 const nebula=connectedTerrainClusters(map,hazards,'nebula');
 const active=connectedTerrainClusters(map,hazards.filter(h=>isLocalStormActive(h,turn)),'electromagnetic-storm');
 const all=connectedTerrainClusters(map,hazards.filter(h=>h.type==='electromagnetic-storm'&&!String(h.id??'').startsWith('battlefield-storm:')),'electromagnetic-storm');
 const arcs=scatter(active,ENERGY_CLOUD_LIMITS.stormArcs,n=>Math.min(96,Math.ceil(3*Math.sqrt(n)+n*.5)),33,(c,p,rng)=>{
  const a=rng()*TAU,dx=Math.cos(a),dz=Math.sin(a),length=5+rng()*9,offset=(rng()-.5)*3,y=(rng()-.5)*8;
  const points=Array.from({length:9},(_,i)=>{const t=i/8,along=(t-.5)*length,jitter=i===0||i===8?0:(rng()-.5)*2.8;
   return [p.x+dx*along-dz*(offset+jitter),y+(t-.5)*4+(rng()-.5)*2,p.z+dz*along+dx*(offset+jitter)];});
  return {q:c.q,r:c.r,points,phase:rng(),cycles:1+Math.floor(rng()*3),duration:.055+rng()*.065};
 });
 return {nebula:{...summary(nebula),wisps:wisps(nebula,false)},storm:{...summary(active),configuredHexCount:summary(all).hexCount,wisps:wisps(active,true),arcs}};
}
