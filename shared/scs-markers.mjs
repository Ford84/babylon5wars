import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {hullSystems} from './hull-registry.mjs';
export const scsSystems=id=>id===WHITE_STAR_SCS.id?WHITE_STAR_SCS.systems:hullSystems(id);
export function scsDamageMarkers(damage,libraryId=damage?.libraryId){
 return scsSystems(libraryId).flatMap(system=>system.damageBoxes.slice(0,Math.max(0,Math.min(system.boxes,Math.floor(damage?.tracks?.[system.id]?.marked||0)))).map(box=>({...box,systemId:system.id})));
}

// Individual shuttle tracks on any registered carrier's SCS, not a flight total.
export function carrierSmallCraftMarkers(hull,carrierId,craft=[]){
 const tracks=hull?.smallCraftDamageTracks;if(!tracks)return [];
 return Object.entries(tracks).flatMap(([type,slots])=>slots.flatMap((track,i)=>{
  const n=i+1,armed=type==='assaultShuttles';
  const c=craft.find(x=>x.carrierId===carrierId&&(x.slot===n||x.id===carrierId+'-shuttle-'+n)&&(armed?x.craftType==='centauri-larisi-assault-shuttle':!x.craftType));
  const marked=Math.max(0,Math.min(track.length,c?.status==='destroyed'?track.length:Math.floor(c?.public_state?.damage?.shuttleDamage??c?.damage??0)));
  return track.map((b,j)=>({...b,slot:n,craftType:type,purchased:!!c,marked:j<marked,status:c?.status??'not-purchased'}));
 }));
}
