import {isStarbase,weightedDamageMarkers,systemDamageCapacity} from './starbase-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isAssaultShuttle} from './combat-flyers.mjs';
import {isYacht} from './armed-yacht.mjs';
import {isEliteArmedShuttle} from './elite-shuttle.mjs';
import {isBreachingPod} from './breaching-pod-rules.mjs';
import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {hullSystems} from './hull-registry.mjs';
export const scsSystems=id=>id===WHITE_STAR_SCS.id?WHITE_STAR_SCS.systems:hullSystems(id);
export function scsDamageMarkers(damage,libraryId=damage?.libraryId){
 const hull=hullProfile(libraryId);
 if(isStarbase(hull))return scsSystems(libraryId).flatMap(system=>weightedDamageMarkers(hull,system,Math.max(0,Math.min(systemDamageCapacity(hull,system),Math.floor(damage?.tracks?.[system.id]?.marked||0)))));
 return scsSystems(libraryId).flatMap(system=>system.damageBoxes.slice(0,Math.max(0,Math.min(system.boxes,Math.floor(damage?.tracks?.[system.id]?.marked||0)))).map(box=>({...box,systemId:system.id})));
}

// Individual shuttle tracks on any registered carrier's SCS, not a flight total.
export function carrierSmallCraftMarkers(hull,carrierId,craft=[]){
 const tracks=hull?.smallCraftDamageTracks;if(!tracks)return [];
 return Object.entries(tracks).flatMap(([type,slots])=>slots.flatMap((track,i)=>{
  const n=i+1,armed=type==='assaultShuttles',dedicated=type==='breachingPods';
  // Some source sheets print surplus shuttle tracks beyond the stated complement.
  // Preserve the original artwork, but never bind those tracks to real craft.
  if(type==='sourceOnlySurplusShuttleTracks')return track.map((b,j)=>({...b,slot:n,craftType:type,purchased:false,marked:false,replaced:false,first:j===0,status:'source-only'}));
  const c=type==='yachts'?craft.find(x=>isYacht(x)&&x.id===carrierId+'-yacht-'+n):craft.find(x=>x.carrierId===carrierId&&(dedicated?isBreachingPod(x)&&x.podSlot==='dedicated'&&x.podSlotNumber===n:(x.slot===n||x.id===carrierId+'-shuttle-'+n)&&(armed?isAssaultShuttle(x):(!x.craftType||isEliteArmedShuttle(x)))));
  const replacement=type!=='yachts'&&!dedicated&&craft.find(x=>isBreachingPod(x)&&x.carrierId===carrierId&&x.podSlot===(armed?'assault':'shuttles')&&x.podSlotNumber===n);
  const marked=Math.max(0,Math.min(track.length,c?.status==='destroyed'?track.length:Math.floor(c?.public_state?.damage?.shuttleDamage??c?.damage??0)));
  return track.map((b,j)=>({...b,slot:n,craftType:type,purchased:!!c&&!replacement,marked:!replacement&&j<marked,replaced:!!replacement,replacementId:replacement?.id,first:j===0,status:replacement?'replaced-by-pod':c?.status??'not-purchased',...(c?{craftId:c.id}:{})}));
 }));
}

// A source sheet may print a bay but omit its individual craft tracks.
// Supply separate semantic damage records, never fabricated PDF coordinates.
// The caller supplies the authorised craft view; this function does not reveal hidden units.
export function carrierExternalShuttleTracks(hull,carrierId,craft=[]){
 const bays=(hull?.hangar?.bays??[]).filter(b=>b.externalShuttleTracks>0);
 return bays.map(b=>({bayId:b.systemId,capacity:b.externalShuttleTracks,craft:craft.filter(c=>c.carrierId===carrierId&&c.hangarBayId===b.systemId).map(c=>{
  const boxes=c.stats?.boxes??hull.hangar.shuttleDamageBoxes;
  if(!Number.isSafeInteger(boxes)||boxes<1)throw new RangeError('Invalid external shuttle damage track');
  const damage=Math.max(0,Math.min(boxes,c.status==='destroyed'?boxes:Math.floor(c.public_state?.damage?.shuttleDamage??c.damage??0)));
  return {id:c.id,label:c.label,status:c.status,boxes,damage,markers:Array.from({length:boxes},(_,i)=>({number:i+1,marked:i<damage}))};
 })}));
}
