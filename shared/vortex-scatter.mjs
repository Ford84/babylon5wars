// Kitchen Sink §10.3.10, Table 11, p188; §10.9 Mass Sensors, p196.
// All bonuses and blockers come from authoritative scenario/hull state.
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {rollDice} from './dice.mjs';
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const mod6=n=>(n+60)%6;
const dir=n=>Number.isInteger(n)&&n>=0&&n<6;
const along=(hex,d,n)=>{let p={q:hex.q,r:hex.r};for(let i=0;i<n;i++)p=advanceHex(p,d);return p};
export function vortexLocationScatter({arrival,mapPreset,sensorRating,table='kitchen-sink',minbari=false,firstOne=false,advancedRace=false,massSensors=false,jumpAccelerator=false,expertJumpOfficer=false,nebula=false,friendlyBase=false,friendlyElint=false,blocked=()=>false,context={}},die){
 const map=MAP_PRESETS[mapPreset];check(boardContains(map,arrival)&&dir(arrival.facing)&&dir(arrival.motionFacing??arrival.facing),'Invalid vortex arrival');
 check(Number.isSafeInteger(sensorRating)&&sensorRating>=0&&typeof blocked==='function','Invalid vortex sensor rating or obstacle predicate');
 const roll=(sides,label,count=1)=>rollDice(die,sides,count,{...context,label});
 const [raw]=roll(20,'Vortex Location');
 // The printed table repeats "Advanced Race" at -1 and -5. §10.9
 // specifically assigns -5 to mass sensors; do not double grant it.
 check(['kitchen-sink','compendium'].includes(table),'Unknown vortex scatter table');
 const modifier=(table==='compendium'?-(minbari?1:0)-(firstOne?5:0):-(advancedRace?1:0)-(massSensors?5:0))-(jumpAccelerator?1:0)-(expertJumpOfficer?1:0)+(nebula?3:0)-(friendlyBase?3:friendlyElint?1:0);
 const adjusted=raw+modifier;
 let distance=0,direction=null,facing=arrival.facing,band='precise';
 if(adjusted>=1){
  if(adjusted<=3){distance=roll(3,'Vortex Scatter Distance')[0];band='short';}
  else if(adjusted<=sensorRating){distance=roll(6,'Vortex Scatter Distance')[0];band='sensor';}
  else if(adjusted<2*sensorRating){distance=roll(10,'Vortex Scatter Distance')[0]+(table==='compendium'?1:0);band='shift';}
  else{distance=roll(10,'Vortex Scatter Distance',2).reduce((n,x)=>n+x,2);band='severe';}
  direction=roll(6,'Vortex Scatter Direction')[0]-1;
  if(band==='shift'){const n=roll(6,'Vortex Facing Shift')[0];facing=mod6(facing+(n<=2?-1:n>=5?1:0));}
  if(band==='severe')facing=roll(6,'Vortex Facing')[0]-1;
 }
 const legal=p=>boardContains(map,p)&&!blocked(p);
 let placed=distance===0&&legal(arrival)?{q:arrival.q,r:arrival.r}:distance>0&&legal(along(arrival,direction,distance))?along(arrival,direction,distance):null;
 let actualDistance=distance,actualDirection=direction;
 if(!placed){
  const side=roll(6,'Vortex Blocked Hex Direction')[0]<=3?-1:1,start=direction??arrival.facing;
  // Preserve distance first, change direction, then reduce distance.
  // A precise but obstructed target begins at the nearest ring.
  const max=distance||1;
  for(let d=max;d>=0&&!placed;d--)for(let i=0;i<6&&!placed;i++){
   const candidateDirection=mod6(start+side*i),p=along(arrival,candidateDirection,d);
   if(legal(p)){placed=p;actualDistance=d;actualDirection=d?candidateDirection:null;}
  }
 }
 check(placed,'No legal vortex arrival hex; scenario requires adjudication');
 const shift=Math.min(mod6(facing-arrival.facing),mod6(arrival.facing-facing));
 return {...placed,facing,motionFacing:mod6((arrival.motionFacing??arrival.facing)+facing-arrival.facing),initiativePenalty:actualDistance+2*shift,scatter:{raw,modifier,adjusted,band,distance,direction,actualDistance,actualDirection,shift}};
}
