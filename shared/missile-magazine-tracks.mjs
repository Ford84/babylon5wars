import {SHIP_MISSILE_RACKS} from './ship-missile-technology.mjs';
// Compendium PDF p104: the source's twenty ammunition boxes are a separate
// magazine track, not extra weapon damage capacity. Never project secret stocks.
export const magazineTracks=hull=>hull?.sourceMechanics?.find(r=>['class-s-missile-magazine','ship-missile-magazines'].includes(r.id))?.printedData?.magazines??[];
export function validMagazineTracks(hull){
 const tracks=magazineTracks(hull),racks=[...(hull.weaponMounts??[]).filter(m=>SHIP_MISSILE_RACKS[m.weaponId]&&!SHIP_MISSILE_RACKS[m.weaponId].staged),...(hull.scs?.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>({id:s.id,weaponId:'reload-rack'}))];
 if(!Array.isArray(tracks)||tracks.length!==racks.length)return false;
 const ids=new Set(),rects=new Set((hull.scs?.systems??[]).flatMap(s=>s.damageBoxes??[]).concat(Object.values(hull.smallCraftDamageTracks??{}).flat(2)).map(b=>b.rect?.join(',')));
 for(const t of tracks){
  const rack=SHIP_MISSILE_RACKS[racks.find(m=>m.id===t.mountId)?.weaponId];
  if(!rack||ids.has(t.mountId)||t.capacity!==rack.capacity||!Array.isArray(t.damageBoxes)||t.damageBoxes.length!==rack.capacity)return false;
  ids.add(t.mountId);
  for(const b of t.damageBoxes){const r=b.rect,key=r?.join(',');if(!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[0]>=r[2]||r[1]>=r[3]||rects.has(key))return false;rects.add(key);}
 }
 return true;
}
export function magazineTrackMarkers(hull,ownTrial){
 if(!ownTrial?.ballisticLaunchers)return [];
 return magazineTracks(hull).flatMap(t=>{
  const state=ownTrial.ballisticLaunchers[t.mountId];
  if(!state||!Number.isInteger(state.stored)||state.stored<0||state.stored>t.capacity)return [];
  return t.damageBoxes.slice(0,t.capacity-state.stored).map(b=>({...b,mountId:t.mountId}));
 });
}
