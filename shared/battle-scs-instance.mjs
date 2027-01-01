import {scsSystemDescriptors} from './compact-scs.mjs';
import {isRuntimeGeometrySystem} from './custom-geometry-review.mjs';

// A sheet supplies the installed systems. Only a deployed ship owns these
// mutable tracks. No SVG cells or catalogue definitions are copied into them.
export function createBattleDamageTracks(hull,systems=scsSystemDescriptors(hull?.scs)){
 const tracks={};
 for(const system of systems){
  if(!isRuntimeGeometrySystem(hull,system)||!Number.isInteger(system.boxes)||system.boxes<0||
     !Number.isInteger(system.armour)||system.armour<0)continue;
  if(Object.hasOwn(tracks,system.id))throw new RangeError('Duplicate battle SCS system: '+system.id);
  Object.defineProperty(tracks,system.id,{value:{marked:0},enumerable:true,writable:true,configurable:true});
 }
 return tracks;
}
