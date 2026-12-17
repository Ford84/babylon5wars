// Phase 9 §17: a reviewed rocket-pod option is chosen at fleet construction.
export function fighterRocketSacrificeConfig(data){
 const c=data?.rocketSacrifice;
 if(!c||c.verified!==true)return null;
 const weapons={alternate:data.alternateWeapon,tail:data.tailWeapon};
 if(!Object.hasOwn(weapons,c.weaponId)||!weapons[c.weaponId]||!Number.isSafeInteger(c.thrustBonus)||c.thrustBonus<0||!Number.isSafeInteger(c.initiativeBonus)||c.initiativeBonus<0)
  throw new RangeError('Incomplete fighter rocket sacrifice specification');
 return c;
}
export function fighterRocketSacrifice(flight,data){
 const c=fighterRocketSacrificeConfig(data);
 return c&&flight.rocketPodsSacrificed===true?c:null;
}
export function purchaseFighterRocketSacrifice(flights,choices={},lookup){
 if(!choices||typeof choices!=='object'||Array.isArray(choices))throw new RangeError('Invalid rocket sacrifice selection');
 const counts=new Map();
 for(const f of flights)counts.set(f.flightType,(counts.get(f.flightType)??0)+1);
 for(const [id,n] of Object.entries(choices)){
  if(!Number.isSafeInteger(n)||n<0||n>(counts.get(id)??0)||!fighterRocketSacrificeConfig(lookup(id)))throw new RangeError('Invalid rocket sacrifice selection');
 }
 const seen=new Map();
 return flights.map(f=>{
  const n=seen.get(f.flightType)??0;seen.set(f.flightType,n+1);
  return n<(choices[f.flightType]??0)?{...f,rocketPodsSacrificed:true}:f;
 });
}
