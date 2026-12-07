// Compendium PDF p104: the source's twenty ammunition boxes are a separate
// magazine track, not extra weapon damage capacity. Never project secret stocks.
export const magazineTracks=hull=>hull?.sourceMechanics?.find(r=>r.id==='class-s-missile-magazine')?.printedData?.magazines??[];
export function validMagazineTracks(hull){
 const tracks=magazineTracks(hull),racks=(hull.weaponMounts??[]).filter(m=>m.weaponId==='class-s-missile-rack');
 if(!Array.isArray(tracks)||tracks.length!==racks.length)return false;
 const ids=new Set(),rects=new Set((hull.scs?.systems??[]).flatMap(s=>s.damageBoxes??[]).concat(Object.values(hull.smallCraftDamageTracks??{}).flat(2)).map(b=>b.rect?.join(',')));
 for(const t of tracks){
  if(!racks.some(m=>m.id===t.mountId)||ids.has(t.mountId)||t.capacity!==20||!Array.isArray(t.damageBoxes)||t.damageBoxes.length!==20)return false;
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
