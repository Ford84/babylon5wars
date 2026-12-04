import {boardContains} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';

const isMarker = unit => unit.kind === 'ballistic-marker' || unit.kind === 'jump-point';
const isShuttle = unit => unit.kind === 'shuttle';

export function mapUnitLayout(units, columns, rows,shape) {
 const entries = [];
 const occupants = new Map();
 for (const unit of units) {
  const {q,r} = unit;
  if (!boardContains({columns,rows,shape},{q,r})) continue;
  const anchor = hexWorld(q,r);
  const entry = {unit,anchor,x:anchor.x,z:anchor.z,shared:false};
  entries.push(entry);
  if (isMarker(unit)) continue;
  const key = q+','+r;
  if (!occupants.has(key)) occupants.set(key,[]);
  occupants.get(key).push(entry);
 }
 for (const group of occupants.values()) {
  if (group.length < 2) continue;
  group.sort((a,b) => String(a.unit.id).localeCompare(String(b.unit.id)));
  const central = group.find(entry => entry.unit.kind !== "fighter-flight" && !isShuttle(entry.unit))
   ?? group.find(entry => !isShuttle(entry.unit));
  const orbit = group.filter(entry => entry !== central);
  const footprint = orbit.every(entry => isShuttle(entry.unit)) ? 7 : 12;
  const spacing = 2*footprint+2;
  const clearance = central ? 12+footprint+2 : 0;
  const radius = Math.max(clearance,orbit.length > 1 ? spacing/(2*Math.sin(Math.PI/orbit.length)) : 0);
  for (const entry of group) entry.shared = true;
  orbit.forEach((entry,index) => {
   const angle = index*2*Math.PI/orbit.length;
   entry.x += radius*Math.cos(angle);
   entry.z += radius*Math.sin(angle);
  });
 }
 return entries;
}
