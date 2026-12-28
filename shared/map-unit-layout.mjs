import {boardContains} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';

// Tactical display magnification shared with browser footprint checks.
export const MAP_MODEL_SCALE=2;

const isMarker = unit => unit.kind === 'ballistic-marker' || unit.kind === 'jump-point' || unit.kind === 'patrol-marker';
const defaultSize = unit => unit.kind === 'fighter-flight' ? 2 : unit.kind === 'shuttle' ? 3 : 14;

// Rendering only. Coordinates and facing remain the authoritative game values.
// The largest hull sits at the base, with stable IDs breaking equal-size ties.
export function mapUnitLayout(units, columns, rows, shape, sizeFor=defaultSize) {
 const entries=[], occupants=new Map();
 for(const unit of units){
  const {q,r}=unit;
  if(!boardContains({columns,rows,shape},{q,r}))continue;
  const anchor=hexWorld(q,r),measured=sizeFor(unit);
  const size=Number.isFinite(measured)&&measured>0?measured:defaultSize(unit);
  const entry={unit,anchor,x:anchor.x,z:anchor.z,shared:false,stackIndex:0,stackHeight:0,size};
  entries.push(entry);
  if(isMarker(unit))continue;
  const key=q+','+r;
  if(!occupants.has(key))occupants.set(key,[]);
  occupants.get(key).push(entry);
 }
 for(const group of occupants.values()){
  if(group.length<2)continue;
  group.sort((a,b)=>b.size-a.size||String(a.unit.id).localeCompare(String(b.unit.id)));
  let height=0;
  group.forEach((entry,index)=>{
   entry.shared=true;entry.stackIndex=index;entry.stackHeight=height;
   height+=Math.max(4,entry.size*.65);
  });
 }
 return entries;
}
