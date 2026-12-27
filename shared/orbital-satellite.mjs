// 2E Rules Compendium, printed p170 (PDF p127), Kitchen Sink 9.8.
// Shared by every faction; no race-specific assumptions.
import {isTfsFaction,validateTfsSupplier} from './tfs-equipment-policy.mjs';
export const isOrbitalSatellite=h=>['osat','orbital_satellite'].includes(h?.class);
export const satellitePivotSystem=h=>h?.scs?.systems?.find(s=>s.kind==='thruster');
export const SATELLITE_CONTROL_MODES=Object.freeze(['open-space','planetary']);
export function validateSatelliteDeployment(h,speed,mode,ownerFaction=null){
 if(!isOrbitalSatellite(h)){if(mode!==undefined)throw new RangeError('Satellite control applies only to orbital satellites');return;}
 if(isTfsFaction(ownerFaction))validateTfsSupplier('orbital-satellite',['Drazi','Drazi Freehold'].includes(h.faction)?'Drazi':h.faction);
 if(speed!==0)throw new RangeError('Orbital satellites deploy at speed zero');
 if(mode!==undefined&&!SATELLITE_CONTROL_MODES.includes(mode))throw new RangeError('Choose open-space or planetary satellite control');
}
export function satellitePivotLimit(h,trial,turn){
 if(!isOrbitalSatellite(h)||trial.osatControlLost||trial.osatTowed||trial.osatStabiliseThrough>=turn||trial.osatPivotTurn===turn)return 0;
 const p=satellitePivotSystem(h),n=trial.condition?.damage?.tracks?.[p?.id]?.marked??0;
 if(!p||n>=p.boxes)return 0;
 return n>p.boxes/2?1:3;
}
export function satelliteWeaponsLocked(trial,turn){return !!(trial.osatControlLost||trial.osatTowed||trial.osatStabiliseThrough>=turn);}
export function applySatellitePivot(h,ship,turn,facing){
 const t=ship.private_state.trial,limit=satellitePivotLimit(h,t,turn);
 if(!Number.isInteger(facing)||facing<0||facing>5||!limit)throw new RangeError('Orbital satellite cannot pivot');
 const distance=Math.min((facing-ship.facing+6)%6,(ship.facing-facing+6)%6);
 if(distance===0||distance>limit)throw new RangeError('Illegal satellite facing change');
 ship.facing=facing;
 if(t.movement?.state)Object.assign(t.movement.state,{facing,motionFacing:facing,pivotActive:false,pivotInProgress:false});
 t.osatPivotTurn=turn;
 return {shipId:ship.id,facing,steps:distance,thrustSpent:0,fireModifier:-1};
}
// Command authority is not the satellite's sensor or reactor. Unmanned open
// space installations lose control once the side has no surviving C&C.
export function refreshSatelliteControl(s,lookup,condition){
 for(const u of s.ships){
  const t=u.private_state.trial,h=lookup(t.libraryId);
  if(!isOrbitalSatellite(h)||h.unmanned!==true||t.osatControlLost)continue;
  const mode=t.satelliteControl??'open-space';
  const controller=mode==='planetary'?!(s.scenario?.planetaryControlLostOwners??[]).includes(u.owner_id):s.ships.some(v=>{
   if(v.owner_id!==u.owner_id||v.withdrawn||v.id===u.id)return false;
   const a=v.private_state.trial,d=lookup(a.libraryId);
   if(isOrbitalSatellite(d))return false;
   const e=condition(a,s.turn);
   return !e.shipDestroyed&&(d?.scs?.systems??[]).some(c=>c.kind==='command'&&!e.destroyedSystems.includes(c.id));
  });
  if(!controller){t.osatControlLost=true;s.journal.push({turn:s.turn,phase:s.phase,type:'satellite_deactivated',shipId:u.id,reason:mode==='planetary'?'planetary command lost':'no surviving allied C&C'});}
 }
}
export function satelliteReleased(ship,turn){
 const t=ship.private_state.trial;delete t.osatTowed;t.osatStabiliseThrough=turn+1;
 ship.speed=0;
 if(t.movement?.state)Object.assign(t.movement.state,{speed:0,remaining:0,motionFacing:ship.facing,pivotActive:false,pivotInProgress:false,rollInProgress:false});
}

export function satellitePivotOptions(s,lookup,condition){return s.ships.flatMap(ship=>{const t=ship.private_state.trial,h=lookup(t.libraryId);if(!isOrbitalSatellite(h)||ship.withdrawn)return [];const e=condition(t,s.turn),limit=satellitePivotLimit(h,t,s.turn);if(e.shipDestroyed||e.commandDisabled||e.powerOff||!limit)return [];return [{shipId:ship.id,ownerId:ship.owner_id,label:ship.label,facing:ship.facing,limit,facings:Array.from({length:6},(_,f)=>f).filter(f=>f!==ship.facing&&Math.min((f-ship.facing+6)%6,(ship.facing-f+6)%6)<=limit)}];});}
