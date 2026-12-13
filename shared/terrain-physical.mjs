import {isBlackHole} from './terrain-models.mjs';
// 2E Compendium printed pp. 174–178 / PDF pp. 175–179.
import {MAP_PRESETS,boardHexes,boardRowStart} from './battle-setup.mjs';
const key=p=>p.q+','+p.r;
const distance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs((a.q+a.r)-(b.q+b.r)));
const solid=h=>isBlackHole(h)||h.kind==='black-hole'||(['planet','moon'].includes(h.type??h.kind)&&h.modelId!=='planet-gas-giant'&&h.gasGiant!==true);
const objects=s=>{const hazards=s?.terrainHazards??[],linked=new Set(hazards.filter(h=>['planet','moon'].includes(h.type)).map(h=>h.id));return [...hazards,...(s?.planetCracker?.objects??[]).filter(o=>!(o.hazardIds??[]).some(id=>linked.has(id)))];};
export function solidTerrainAt(scenario,p){const source=(scenario?.terrainHazards??[]).find(h=>h.type==='gravity'&&!h.bodyId&&h.physicalSource===true&&h.source&&key(h.source)===key(p));return source?{id:source.id,kind:'black-hole',hexes:[source.source]}:objects(scenario).find(h=>solid(h)&&h.hexes?.some(x=>key(x)===key(p)))??null;}
export function terrainBlockingHexes(scenario){const cells=new Map();for(const h of objects(scenario))if(solid(h)||h.type==='asteroid'||h.kind==='asteroid')for(const p of h.hexes??[])cells.set(key(p),{q:p.q,r:p.r});for(const h of scenario?.terrainHazards??[])if(h.type==='gravity'&&!h.bodyId&&h.physicalSource===true&&h.source)cells.set(key(h.source),{...h.source});return [...cells.values()];}
export function resolveSurfaceEntry({speed,unspentThrust=0,smallCraft=false,atmosphere=false,atmosphericCapable=false,forced=false}){
 if(!Number.isSafeInteger(speed)||speed<0||!Number.isSafeInteger(unspentThrust)||unspentThrust<0)throw RangeError('Invalid surface approach');
 const landed=smallCraft&&!forced&&unspentThrust>=speed&&(!atmosphere||atmosphericCapable);
 return {landed,crashed:!landed,thrustSpent:landed?speed:0};
}
export function crashSurvival(speed,percentile){if(!Number.isSafeInteger(speed)||speed<0||!Number.isSafeInteger(percentile)||percentile<1||percentile>100)throw RangeError('Invalid crash survival roll');return Math.max(0,Math.min(100,percentile-5*Math.max(0,speed-1)));}
export function resolveDebrisImpact({strength,defence,speed,roll,damageRoll,agile=false,smallCraft=false,expert=false,intercept=0}){
 if(![strength,defence,speed,roll,damageRoll,intercept].every(Number.isSafeInteger)||strength<1||strength>20||defence<0||speed<0||roll<1||roll>20||damageRoll<1||damageRoll>(smallCraft?6:10)||intercept>0)throw RangeError('Invalid debris impact');
 const chance=Math.max(0,Math.round(defence*strength/(smallCraft?5:agile?4:3))-(expert?2:0)+intercept);
 return {chance,hit:roll<=chance,damage:roll<=chance?damageRoll+speed+chance-roll:0};
}
const depth=(map,p,edge)=>edge==='top'?map.columns-1-p.q:edge==='bottom'?p.q:edge==='left'?p.r-boardRowStart(map,p.q):map.rows-1-(p.r-boardRowStart(map,p.q));
export function detectPlanetEdge(map,hexes){const keys=new Set(hexes.map(key));for(const edge of ['top','bottom','left','right'])if([...boardHexes(map)].filter(p=>depth(map,p,edge)===0).every(p=>keys.has(key(p))))return edge;return null;}
export function debrisExpansionCells(map,source,age){
 if(!Number.isInteger(age)||age<0)throw RangeError('Invalid debris age');
 if(source.kind==='planet'&&['top','bottom','left','right'].includes(source.edge)){
  const strength=20-age;if(strength<1)return {strength,hexes:[]};
  const from=age===0?0:1+3*(age-1),to=age===0?0:3*age;
  return {strength,hexes:[...boardHexes(map)].filter(p=>{const d=depth(map,p,source.edge);return d>=from&&d<=to;})};
 }
 if(source.kind==='moon'&&source.hexes?.length){
  const q=source.hexes.map(p=>p.q),r=source.hexes.map(p=>p.r),qr=source.hexes.map(p=>p.q+p.r),diameter=1+Math.max(...[q,r,qr].map(a=>Math.max(...a)-Math.min(...a))),strength=Math.min(20,diameter)-age;
  return {strength,hexes:strength<1?[]:[...boardHexes(map)].filter(p=>Math.min(...source.hexes.map(x=>distance(x,p)))===age)};
 }return {strength:0,hexes:[]};
}
export function startPlanetaryDebris(s,object,hazards){
 const map=MAP_PRESETS[s.mapPreset];if(!map||!['planet','moon'].includes(object.kind))return;
 const body=hazards.find(h=>(object.hazardIds??[]).includes(h.id)&&h.type===object.kind),edge=body?.boardEdge??detectPlanetEdge(map,object.hexes);
 if(object.kind==='planet'&&!edge||body?.modelId==='planet-gas-giant'||body?.gasGiant===true)return;
 const source={id:object.id,kind:object.kind,hexes:object.hexes,...(edge?{edge}:{}),turn:s.turn,lastAge:-1};
 s.terrainDebrisSources??=[];if(s.terrainDebrisSources.some(x=>x.id===source.id))return;
 s.terrainDebrisSources.push(source);expandPlanetaryDebris(s,s.turn);
}
export function expandPlanetaryDebris(s,turn=s.turn){
 const map=MAP_PRESETS[s.mapPreset];if(!map)return;
 for(const source of s.terrainDebrisSources??[]){
  const age=turn-source.turn;if(age<=source.lastAge||age<0)continue;
  for(let n=source.lastAge+1;n<=age;n++){
   const {strength,hexes}=debrisExpansionCells(map,source,n);if(!hexes.length)continue;
   const id='debris:'+source.id.slice(0,50)+':'+n;s.scenario.terrainHazards.push({id,type:'debris',strength,hexes});
   s.journal.push({type:'terrain_debris_expanded',phase:s.phase,turn:s.turn,sourceId:source.id,strength,hexes});
  }source.lastAge=age;
 }
}
