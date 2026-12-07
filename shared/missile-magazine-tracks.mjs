import {SHIP_MISSILE_RACKS} from './ship-missile-technology.mjs';
// Printed ammunition cells are independent of hull/system damage. Only owner
// launcher state may mark them; never derive or expose an opponent's inventory.
import {shipBallisticProfile} from './ballistic-profiles.mjs';
export function validateMissileMagazineTracks(hull){
 const tracks=canonicalMagazineTracks(hull);
 if(tracks===undefined)return ((hull?.weaponMounts??[]).some(m=>shipBallisticProfile(m.weaponId)?.magazine)||(hull?.scs?.systems??[]).some(s=>s.kind==='reload-rack'))?[{path:'missileMagazines',message:'Installed missile racks require printed ammunition tracks'}]:[];
 const issues=[],bad=(path,message)=>issues.push({path,message});
 if(!Array.isArray(tracks)){bad('missileMagazines','Expected printed magazine tracks');return issues;}
 const expected=[...(hull.weaponMounts??[]).filter(m=>shipBallisticProfile(m.weaponId)?.magazine),...(hull.scs?.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>({id:s.id,weaponId:s.kind}))];
 const mounts=new Set(),ids=new Set(),rects=new Set((hull.scs?.systems??[]).flatMap(s=>(Array.isArray(s.damageBoxes)?s.damageBoxes:[]).filter(b=>Array.isArray(b?.rect)).map(b=>b.rect.join(','))));
 for(const slots of Object.values(hull.smallCraftDamageTracks??{}))if(Array.isArray(slots))for(const track of slots)if(Array.isArray(track))for(const b of track)if(Array.isArray(b?.rect))rects.add(b.rect.join(','));
 for(const t of tracks){
  const path='missileMagazines.'+t?.mountId,m=expected.find(x=>x.id===t?.mountId),p=SHIP_MISSILE_RACKS[m?.weaponId]??shipBallisticProfile(m?.weaponId);
  if(!m||mounts.has(t?.mountId)||t.capacity!==p?.capacity||!Array.isArray(t.rectangles)||t.rectangles.length!==t.capacity){bad(path,'Magazine must match one installed finite-ammunition rack and its printed capacity');continue;}
  mounts.add(t.mountId);
  for(const b of t.rectangles){
   const r=b?.rect;
   if(typeof b?.id!=='string'||!b.id||ids.has(b.id)||!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||rects.has(r.join(','))){bad(path,'Invalid or duplicate ammunition cell');continue;}
   ids.add(b.id);rects.add(r.join(','));
  }
 }
 if(expected.some(m=>!mounts.has(m.id)))bad('missileMagazines','Missing printed rack track');
 return issues;
}
export function missileMagazineMarkers(hull,launchers){
 if(!launchers)return [];
 return (canonicalMagazineTracks(hull)??[]).flatMap(t=>{
  const stored=launchers[t.mountId]?.stored;
  if(!Number.isInteger(stored)||stored<0||stored>t.capacity)return [];
  return t.rectangles.map((b,i)=>({...b,mountId:t.mountId,marked:i<t.capacity-stored,remaining:stored,capacity:t.capacity}));
 });
}

// Read old EA source-backed records without changing acceptance fingerprints.
function canonicalMagazineTracks(hull){
 if(hull?.missileMagazines!==undefined)return hull.missileMagazines;
 const old=hull?.sourceMechanics?.find(r=>['class-s-missile-magazine','ship-missile-magazines'].includes(r.id))?.printedData?.magazines;
 return Array.isArray(old)?old.map(t=>({...t,rectangles:t.damageBoxes})):old;
}
export const magazineTracks=hull=>(canonicalMagazineTracks(hull)??[]).map(t=>({...t,damageBoxes:t.rectangles}));
export const validMagazineTracks=hull=>validateMissileMagazineTracks(hull).length===0;
export const magazineTrackMarkers=(hull,ownTrial)=>missileMagazineMarkers(hull,ownTrial?.ballisticLaunchers).filter(b=>b.marked).map(({marked,remaining,capacity,...b})=>b);
