// B5W 2E Adaptive Armor; Kitchen Sink 5.10. Pure, serializable per-ship state.
import {WEAPON_TYPES,weaponType,weaponTypeForRecord,weaponClasses} from './weapon-types.mjs';
export const CATEGORIES=Object.freeze(Object.keys(WEAPON_TYPES));
export const adaptiveCategoryForWeapon=record=>{const type=weaponTypeForRecord(record);return type.classes??type.id;};
const check=(v,m)=>{if(!v)throw new RangeError(m)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const category=c=>weaponType(c).id;
const total=o=>Object.values(o).reduce((a,b)=>a+b,0);
export function createAdaptiveArmour({pool=3,maximumPerCategory=1,categoryLimits={},preAvailable=0,priorExposure={}}={}){
 check(int(pool)&&int(maximumPerCategory),'Invalid armour limits');
 check(int(preAvailable)&&preAvailable<=pool,'Invalid starting allowance');
 const limits={};for(const [raw,n] of Object.entries(categoryLimits)){const c=category(raw);check(int(n),'Invalid category limit');limits[c]=n;}
 const exposure={};for(const [raw,n] of Object.entries(priorExposure)){const c=category(raw);check(int(n),'Invalid prior exposure');exposure[c]=Math.min(n,limits[c]??maximumPerCategory,pool)}
 return {pool,maximumPerCategory,categoryLimits:limits,preAvailable,preUsed:0,learnedAllocated:{},exposure,allocated:{},seen:{},lastEWTurn:0};
}
// One event per individual weapon attack against this ship, AFTER non-armour defences.
// A stable event ID must be shared by all sub-volleys/pulses of the same attack.
export function recordAdaptiveExposure(state,{attackId,weaponCategory,hit,damageBeforeArmour,turn}){
 const classes=weaponClasses(weaponCategory);weaponCategory=classes.length===1?classes[0]:classes;check(typeof attackId==='string'&&attackId.length>0&&int(turn)&&turn>0&&typeof hit==='boolean'&&int(damageBeforeArmour),'Invalid exposure event');
 if(!hit||damageBeforeArmour===0)return state;
 const key=JSON.stringify([turn,attackId]);
 if(Object.hasOwn(state.seen,key)){check(JSON.stringify(state.seen[key])===JSON.stringify(weaponCategory),'Conflicting attack category');return state;}
 return {...state,seen:{...state.seen,[key]:weaponCategory}};
}
// At EW, release only hits from earlier turns. Exposure is category-specific;
// unallocated eligibility in one category does not consume the global pool.
export function adaptiveOptions(state,turn){
 check(int(turn)&&turn>0,'Invalid EW turn');
 const exposure={...state.exposure};
 for(const [key,classes] of Object.entries(state.seen)){if(JSON.parse(key)[0]<turn)for(const c of weaponClasses(classes))exposure[c]=Math.min(state.categoryLimits?.[c]??state.maximumPerCategory,state.pool,(exposure[c]??0)+1)}
 const remaining=state.pool-total(state.allocated);
 const preRemaining=(state.preAvailable??0)-(state.preUsed??0);
 const learned=Object.fromEntries(CATEGORIES.map(c=>[c,Math.max(0,(exposure[c]??0)-(state.learnedAllocated?.[c]??state.allocated[c]??0))]));
 return {remaining,preRemaining,learned,available:Object.fromEntries(CATEGORIES.map(c=>[c,Math.max(0,Math.min(remaining,(state.categoryLimits?.[c]??state.maximumPerCategory)-(state.allocated[c]??0),learned[c]+preRemaining))]))};
}
// Additions only, once per EW turn, including an empty decision to defer.
export function allocateAdaptiveArmour(state,{turn,phase,additions}){
 check(phase==='ew'&&int(turn)&&turn>state.lastEWTurn,'Allocation only once during EW');
 check(additions&&typeof additions==='object'&&!Array.isArray(additions),'Invalid allocation');
 const options=adaptiveOptions(state,turn);const allocated={...state.allocated},learnedAllocated={...(state.learnedAllocated??state.allocated)};let preUsed=state.preUsed??0;
 for(const [raw,n] of Object.entries(additions)){const c=category(raw);check(raw===c,'Use canonical weapon category ID');check(int(n)&&n<=options.available[c],'Allocation exceeds released category points');if(n){const learned=Math.min(n,options.learned[c]);learnedAllocated[c]=(learnedAllocated[c]??0)+learned;preUsed+=n-learned;allocated[c]=(allocated[c]??0)+n;}}
 check(total(allocated)<=state.pool,'Adaptive pool exceeded');
 check(preUsed<=(state.preAvailable??0),'Starting allowance exceeded');
 return {...state,allocated,learnedAllocated,preUsed,lastEWTurn:turn};
}
export function adaptiveProtection(state,weaponCategory,{triPhasic=false}={}){
 const amount=Math.min(...weaponClasses(weaponCategory).map(c=>state?.allocated?.[c]??0));
 return triPhasic?Math.floor(amount/2):amount;
}
// Caller supplies effective permanent armour after class modifiers/erosion and
// determines the correct armour boundary (standard, raking, pulse, sustained).
export function absorbAdaptiveArmour(state,{weaponCategory,damage,effectivePermanentArmour,applyAdaptive=true}){
 check(int(damage)&&int(effectivePermanentArmour)&&typeof applyAdaptive==='boolean','Invalid armour damage');
 const permanentAbsorbed=Math.min(damage,effectivePermanentArmour);
 const adaptiveAbsorbed=Math.min(damage-permanentAbsorbed,applyAdaptive?adaptiveProtection(state,weaponCategory):0);
 return {damage:damage-permanentAbsorbed-adaptiveAbsorbed,permanentAbsorbed,adaptiveAbsorbed};
}
