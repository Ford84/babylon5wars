// 2E Rules Compendium PDF p243, Energy Damping Field.
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {cloudExposure,cloudEffects,cloudShutdown,cloudResetHistories} from './shadow-special-scenarios.mjs';
import {crewJumpDelay,crewQuality} from './crew-rules.mjs';
export const energyCloudContext=({operations=true,privateFleets=false,environment='normal-space',terrainType='clear-space',hazards=[],planetCracker=false,dimensional=false}={})=>operations===true&&!privateFleets&&environment==='normal-space'&&terrainType==='clear-space'&&Array.isArray(hazards)&&!hazards.length&&!planetCracker&&!dimensional;
export function validateEnergyCloud(config,mapPreset){
 if(config===undefined)return null;
 const map=MAP_PRESETS[mapPreset];
 if(!map||!config||config.agreed!==true||Object.keys(config).some(k=>!['agreed','hexes'].includes(k))||!Array.isArray(config.hexes)||!config.hexes.length||config.hexes.length>map.columns*map.rows)throw new RangeError('Agree to an Energy Cloud scenario and select its occupied hexes');
 const keys=new Set(),hexes=config.hexes.map(p=>{if(!p||Object.keys(p).some(k=>!['q','r'].includes(k))||!Number.isSafeInteger(p.q)||!Number.isSafeInteger(p.r)||!boardContains(map,p)||keys.has(p.q+','+p.r))throw new RangeError('Energy Cloud requires unique on-map hexes');keys.add(p.q+','+p.r);return {q:p.q,r:p.r};});
 return {hexes};
}
export const cloudMapObjects=cloud=>cloud?[{id:'shadow-energy-cloud',kind:'zone',terrainKind:'shadow-energy-cloud',label:'Shadow Energy Cloud',hexes:cloud.hexes}]:[];
export const fighterCloudGroup=id=>id==='tail'?'tail':id==='alternate'?'alternate':id?.startsWith('snap-')||id==='ammunition'?'ammunition':'main';
export function fighterCloudGroups(d){return ['main',...(d.alternateWeapon?['alternate']:[]),...(d.tailWeapon?['tail']:[]),...(d.ammunitionWeapon?['ammunition']:[])];}
export function cloudMountSelection(exposure,mounts,previous=[]){
 const n=cloudEffects(exposure,{freeThrust:0,sensors:0,weaponCount:mounts.length}).disabledWeaponCount;
 return [...new Set([...previous.filter(id=>mounts.some(m=>m.id===id)),...mounts.map(m=>m.id).sort()])].slice(0,n);
}
export function sampleEnergyCloud(s){
 const cloud=s.scenario?.shadowEnergyCloud;if(!cloud||s.energyCloudTurn===s.turn)return;
 const occupied=new Set(cloud.hexes.map(p=>p.q+','+p.r)),inside=u=>occupied.has(u.q+','+u.r);
 for(const u of s.ships){
  const t=u.private_state.trial;if(u.withdrawn||u.escaped||t.condition.damage.shipDestroyed)continue;
  const h=hullProfile(t.libraryId),prior=t.shadowCloud,exposure=cloudExposure(prior?.exposure,{turn:s.turn,inside:inside(u)});
  if(!exposure.inside&&!prior?.exposure?.inside)continue;
  const mounts=h.weaponMounts.map(m=>({id:m.id,powerRequired:h.scs.systems.find(x=>x.id===m.id)?.powerRequired??h.weapons.find(w=>w.id===m.weaponId)?.powerRequired??0}));
  const selected=cloudMountSelection(exposure,mounts,prior?.disabled??[]),shutdown=cloudShutdown({exposure,mounts,selected,previousDisabled:prior?.disabled??[]});
  t.weaponReadiness=cloudResetHistories(t.weaponReadiness,shutdown);t.shadowCloud={exposure,...shutdown};
  if(exposure.inside&&h.jumpDelay&&t.jump){t.jump.readyTurn=s.turn+Math.max(1,crewJumpDelay(h.jumpDelay,crewQuality(h)));delete t.jump.extraRechargePoints;delete t.jump.extraRechargeTurn;for(const p of s.jumpPoints??[])if(p.shipId===u.id&&p.status==='open')p.forcedClose=true;}
  s.journal.push({turn:s.turn,phase:'power',type:'shadow_energy_cloud_exposure',shipId:u.id,consecutive:exposure.consecutive,disabledCount:shutdown.disabled.length});
 }
 for(const f of s.fighterFlights??[]){
  if(f.status!=='deployed')continue;const d=fighterFlightData(f.flightType),prior=f.shadowCloud,exposure=cloudExposure(prior?.exposure,{turn:s.turn,inside:inside(f)});
  if(!exposure.inside&&!prior?.exposure?.inside&&!Object.keys(prior?.rearm??{}).length)continue;
  const groups=fighterCloudGroups(d).map(id=>({id,powerRequired:0})),disabled=cloudMountSelection(exposure,groups,prior?.disabled??[]),rearm={...prior?.rearm};
  for(const id of prior?.disabled??[])if(!disabled.includes(id)){
   const w=id==='tail'?d.tailWeapon:id==='alternate'?d.alternateWeapon:d.weapon;rearm[id]=s.turn+Math.max(0,(w?.rechargeTurns??1)-1);
  }
  for(const id of disabled)delete rearm[id];
  f.shadowCloud={exposure,disabled,rearm};s.journal.push({turn:s.turn,phase:'power',type:'shadow_energy_cloud_exposure',flightId:f.id,consecutive:exposure.consecutive,disabledCount:disabled.length});
 }
 s.energyCloudTurn=s.turn;
}
