// 2E Compendium printed p.153 / PDF p.154. Exact half-point improvement.
export function advancedEngineRatio(r){
 if(!Number.isSafeInteger(r?.power)||!Number.isSafeInteger(r?.thrust)||r.thrust<1||r.power<=r.thrust)throw new RangeError('Advanced Engine Module requires efficiency worse than 1:1');
 let power=Math.max(2*r.thrust,2*r.power-r.thrust),thrust=2*r.thrust;
 const gcd=(a,b)=>b?gcd(b,a%b):a,g=gcd(power,thrust);return {power:power/g,thrust:thrust/g};
}
export function effectiveEngineHull(hull,trial){
 if(!hull?.advancedEngineModule||!trial?.advancedEngineModuleDestroyed)return hull;
 return {...hull,engineEfficiency:{...hull.advancedEngineModule.original}};
}
