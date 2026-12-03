import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {hullSystems} from './hull-registry.mjs';
export const scsSystems=id=>id===WHITE_STAR_SCS.id?WHITE_STAR_SCS.systems:hullSystems(id);
export function scsDamageMarkers(damage,libraryId=damage?.libraryId){
 return scsSystems(libraryId).flatMap(system=>system.damageBoxes.slice(0,Math.max(0,Math.min(system.boxes,Math.floor(damage?.tracks?.[system.id]?.marked||0)))).map(box=>({...box,systemId:system.id})));
}
