// Atlas of Earth Alliance Wars, printed pp30,32. Apply explicit source
// restrictions rather than infer an arbitrary hangar age cutoff.
export const BADGER_ID='earth-badger-v2-2e-sf';
export const THUNDERBOLT_ID='earth-thunderbolt-v3-2e-sf';
export function earthFighterCompatible(hull,fighter){
 if(fighter?.id!==THUNDERBOLT_ID||hull?.faction!=='Earth Alliance')return true;
 return ![hull.id,hull.historicalRefitOf,hull.variantOf].some(id=>typeof id==='string'&&/^earth-(hyperion|nova)-/.test(id));
}
export function validateBadgerDeployment(flights){
 const total=flights.reduce((n,f)=>n+f.count,0),badgers=flights.filter(f=>f.id===BADGER_ID).reduce((n,f)=>n+f.count,0);
 if(badgers*4>total)throw new RangeError('Badger deployment is limited to one flight in four on each carrier and in the fleet');
 return true;
}
