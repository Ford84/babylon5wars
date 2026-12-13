import {isFirstOneTechnology} from './first-one-technology.mjs';
// 2E Compendium printed p.153 / PDF p.154. Exact half-point improvement.
export function advancedEngineRatio(r){
 if(!Number.isSafeInteger(r?.power)||!Number.isSafeInteger(r?.thrust)||r.thrust<1||r.power<=r.thrust)throw new RangeError('Advanced Engine Module requires efficiency worse than 1:1');
 let power=Math.max(2*r.thrust,2*r.power-r.thrust),thrust=2*r.thrust;
 const gcd=(a,b)=>b?gcd(b,a%b):a,g=gcd(power,thrust);return {power:power/g,thrust:thrust/g};
}
export function effectiveEngineHull(hull,trial){
 if(hull?.advancedEngineModule&&trial?.advancedEngineModuleDestroyed)hull={...hull,engineEfficiency:{...hull.advancedEngineModule.original}};
 if(trial?.shadowCloud?.exposure?.inside&&!isFirstOneTechnology(hull)&&Number.isFinite(hull?.engineEfficiency?.power))return {...hull,engineEfficiency:{...hull.engineEfficiency,power:hull.engineEfficiency.power*2}};
 return hull;
}
