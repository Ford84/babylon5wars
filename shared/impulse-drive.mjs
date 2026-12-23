// STW Conversion Guide §2.1 and Confederation compendium §3.
export function impulseConfig(hull){
 const c=hull?.impulseDrive;if(c===undefined)return null;
 if(c?.verified!==true||hull.graviticDrive!==true||!Array.isArray(c.thrusterIds)||!c.thrusterIds.length||new Set(c.thrusterIds).size!==c.thrusterIds.length)throw new RangeError('Verified impulse drive and gravitic capability required');
 for(const id of c.thrusterIds){
  const s=hull.scs.systems.find(x=>x.id===id);
  if(!s?.verified||s.kind!=='thruster'||!Number.isSafeInteger(s.boxes)||s.boxes<1)throw new RangeError('Verified impulse thruster required');
 }
 return c;
}
export function impulseEmergency(hull,trial){
 const c=impulseConfig(hull);if(!c)return false;
 return !!trial.condition?.effects?.impulseEmergency||c.thrusterIds.every(id=>trial.condition.damage.tracks[id]?.marked>=hull.scs.systems.find(s=>s.id===id).boxes);
}
