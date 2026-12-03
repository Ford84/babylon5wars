// B5W 2E Adaptive Armor; Kitchen Sink 5.10. Pure, serializable per-ship state.
import {WEAPON_TYPES,weaponType,weaponTypeForRecord} from './weapon-types.mjs';
export const CATEGORIES=Object.freeze(Object.keys(WEAPON_TYPES));
export const adaptiveCategoryForWeapon=record=>weaponTypeForRecord(record).id;
const check=(v,m)=>{if(!v)throw new RangeError(m)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const category=c=>weaponType(c).id;
const total=o=>Object.values(o).reduce((a,b)=>a+b,0);
export function createAdaptiveArmour({pool=3,maximumPerCategory=1,priorExposure={}}={}){
 check(int(pool)&&int(maximumPerCategory),'Invalid armour limits');
 const exposure={};for(const [raw,n] of Object.entries(priorExposure)){const c=category(raw);check(int(n),'Invalid prior exposure');exposure[c]=Math.min(n,maximumPerCategory,pool)}
 return {pool,maximumPerCategory,exposure,allocated:{},seen:{},lastEWTurn:0};
}
// One event per individual weapon attack against this ship, AFTER non-armour defences.
// A stable event ID must be shared by all sub-volleys/pulses of the same attack.
export function recordAdaptiveExposure(state,{attackId,weaponCategory,hit,damageBeforeArmour,turn}){
 weaponCategory=category(weaponCategory);check(typeof attackId==='string'&&attackId.length>0&&int(turn)&&turn>0&&typeof hit==='boolean'&&int(damageBeforeArmour),'Invalid exposure event');
 if(!hit||damageBeforeArmour===0)return state;
 const key=JSON.stringify([turn,attackId]);
 if(Object.hasOwn(state.seen,key)){check(state.seen[key]===weaponCategory,'Conflicting attack category');return state;}
 return {...state,seen:{...state.seen,[key]:weaponCategory}};
}
// At EW, release only hits from earlier turns. Exposure is category-specific;
// unallocated eligibility in one category does not consume the global pool.
export function adaptiveOptions(state,turn){
 check(int(turn)&&turn>0,'Invalid EW turn');
 const exposure={...state.exposure};
 for(const [key,c] of Object.entries(state.seen)){if(JSON.parse(key)[0]<turn)exposure[c]=Math.min(state.maximumPerCategory,state.pool,(exposure[c]??0)+1)}
 const remaining=state.pool-total(state.allocated);
 return {remaining,available:Object.fromEntries(CATEGORIES.map(c=>[c,Math.min(remaining,Math.max(0,(exposure[c]??0)-(state.allocated[c]??0)))]))};
}
// Additions only, once per EW turn, including an empty decision to defer.
export function allocateAdaptiveArmour(state,{turn,phase,additions}){
 check(phase==='ew'&&int(turn)&&turn>state.lastEWTurn,'Allocation only once during EW');
 check(additions&&typeof additions==='object'&&!Array.isArray(additions),'Invalid allocation');
 const options=adaptiveOptions(state,turn);const allocated={...state.allocated};
 for(const [raw,n] of Object.entries(additions)){const c=category(raw);check(raw===c,'Use canonical weapon category ID');check(int(n)&&n<=options.available[c],'Allocation exceeds released category points');if(n)allocated[c]=(allocated[c]??0)+n;}
 check(total(allocated)<=state.pool,'Adaptive pool exceeded');
 return {...state,allocated,lastEWTurn:turn};
}
export function adaptiveProtection(state,weaponCategory){return state?.allocated?.[category(weaponCategory)]??0;}
// Caller supplies effective permanent armour after class modifiers/erosion and
// determines the correct armour boundary (standard, raking, pulse, sustained).
export function absorbAdaptiveArmour(state,{weaponCategory,damage,effectivePermanentArmour,applyAdaptive=true}){
 check(int(damage)&&int(effectivePermanentArmour)&&typeof applyAdaptive==='boolean','Invalid armour damage');
 const permanentAbsorbed=Math.min(damage,effectivePermanentArmour);
 const adaptiveAbsorbed=Math.min(damage-permanentAbsorbed,applyAdaptive?adaptiveProtection(state,weaponCategory):0);
 return {damage:damage-permanentAbsorbed-adaptiveAbsorbed,permanentAbsorbed,adaptiveAbsorbed};
}
