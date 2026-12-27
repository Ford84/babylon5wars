import {weightedDamageMarkers,systemDamageCapacity,isStarbase} from './starbase-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isAssaultShuttle} from './combat-flyers.mjs';
import {isYacht} from './armed-yacht.mjs';
import {isEliteArmedShuttle} from './elite-shuttle.mjs';
import {isBreachingPod} from './breaching-pod-rules.mjs';
import {WHITE_STAR_SCS} from './white-star-scs-view.mjs';
import {hullSystems} from './hull-registry.mjs';
export const scsSystems=id=>id===WHITE_STAR_SCS.id?WHITE_STAR_SCS.systems:hullSystems(id);
export function scsDamageMarkers(damage,libraryId=damage?.libraryId){
 // Federation source-cell artwork owns its damage painting; no rectangular markers exist.
 if(libraryId==='federation-constellation-v4-2e-st'||libraryId==='custom-test:federation-constellation')return [];
 const hull=hullProfile(libraryId);
 return scsSystems(libraryId).flatMap(system=>{const capacity=systemDamageCapacity(hull,system),marked=Math.max(0,Math.min(capacity,Math.floor(damage?.tracks?.[system.id]?.marked||0)));return (isStarbase(hull)||capacity!==system.boxes)?weightedDamageMarkers(hull,system,marked):system.damageBoxes.slice(0,marked).map(box=>({...box,systemId:system.id}));});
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

// Canonical runtime energy records, not physical damage boxes. Never infer
// stored energy from the printed capacity or from a hidden trial.
export function shadowTendrilMarkers(hull,damage){
 const state=damage?.specialist?.diffusers?.segments;
 if(!Array.isArray(state))return [];
 return (hull?.shadowEquipment?.segments??[]).flatMap(t=>{
  const a=state.find(s=>s.id===t.id&&s.systemId===t.systemId&&s.side===t.side);
  const r=t.recordRect;
  if(!a||!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[2]>612||r[3]>792||r[2]<=r[0]||r[3]<=r[1]||!Number.isSafeInteger(a.capacity)||a.capacity<0||!Number.isSafeInteger(a.stored)||a.stored<0||typeof a.destroyed!=='boolean')return [];
  return [{id:t.id,systemId:t.systemId,side:t.side,rect:[...r],stored:a.stored,capacity:a.capacity,destroyed:a.destroyed}];
 });
}

 // Ammunition is a private consumable, not a damage track. Missing history
 // must never imply a full or empty magazine on an opponent's sheet.
export function blastAmmunitionMarkers(hull,trial){
 if(!trial)return [];
 return Object.entries(hull?.scs?.ammunitionTracks??{}).flatMap(([mountId,track])=>{
  const ammo=trial.weaponReadiness?.[mountId]?.[1]?.ammo;
  if(!ammo||!['basic','penetrating','cluster'].every(k=>Number.isSafeInteger(ammo[k])&&ammo[k]>=0))return [];
  const remaining=ammo.basic+ammo.penetrating+ammo.cluster;
  if(!Array.isArray(track.cells)||track.cells.length!==track.capacity||remaining>track.capacity)return [];
  return track.cells.map((cell,i)=>({...cell,mountId,remaining,capacity:track.capacity,marked:i<track.capacity-remaining}));
 });
}

import {hangarBayStates} from './hangar-bays.mjs';
export function stationHangarSummary(hull,trial,carrierId,shuttles=[],flights=[]){
 if(hull?.id!=='civilian-freedom-station-2258'||!trial?.condition?.damage)return [];
 return hangarBayStates(hull,trial).map(b=>{
  const fighters=flights.filter(f=>f.carrierId===carrierId&&f.hangarBayId===b.systemId&&f.status==='aboard').reduce((n,f)=>n+(f.fighters??[]).filter(c=>!c.destroyed&&(!c.droppedOut||c.repairing)).length,0);
  const craft=shuttles.filter(c=>c.carrierId===carrierId&&c.hangarBayId===b.systemId&&c.status==='aboard');
  return {...b,fighterCount:fighters,shuttleCount:craft.length,craft:craft.map(c=>({id:c.id,label:c.label,damage:c.damage??0,boxes:c.stats?.boxes??hull.hangar.shuttleDamageBoxes})),lossRequired:Math.max(0,fighters+craft.length-b.capacity)};
 });
}
