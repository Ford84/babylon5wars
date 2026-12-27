// Scenario options for the Churio refits. The suffix identifies a deterministic
// configuration so every combat subsystem resolves the same effective hull.
import {VARLA_PRIDO_ID,CHURIO_MOGRATH_ID} from './churio-ships.mjs';
const suffix='~churio-';
export function churioBonusOptions(id){
 if(id===VARLA_PRIDO_ID)return ['eliteCrew','expertNavigator'];
 if(id===CHURIO_MOGRATH_ID)return ['eliteCrew'];
 return [];
}
export function churioBonuses(id,selection){
 const options=churioBonusOptions(id);
 if(selection===undefined)return Object.fromEntries(options.map(k=>[k,true]));
 if(!selection||typeof selection!=='object'||Array.isArray(selection)||Object.keys(selection).some(k=>!options.includes(k)||typeof selection[k]!=='boolean')||!options.length)throw new RangeError('Invalid Churio bonus selection');
 return Object.fromEntries(options.map(k=>[k,selection[k]??true]));
}
export function churioConfiguredId(id,selection){
 const choices=churioBonuses(id,selection);
 if(!Object.keys(choices).length||Object.values(choices).every(Boolean))return id;
 return id+suffix+(choices.eliteCrew?'1':'0')+(choices.expertNavigator===undefined?'':choices.expertNavigator?'1':'0');
}
export function parseChurioConfiguredId(id){
 if(typeof id!=='string'||!id.includes(suffix))return null;
 const [base,bits,...extra]=id.split(suffix),options=churioBonusOptions(base);
 if(extra.length||!options.length||!new RegExp('^[01]{'+options.length+'}$').test(bits??'')||/^1+$/.test(bits))return null;
 return {base,bonuses:Object.fromEntries(options.map((k,i)=>[k,bits[i]==='1']))};
}
export function resolveChurioConfiguredHull(id,lookup){
 const parsed=parseChurioConfiguredId(id);if(!parsed)return null;
 const base=lookup(parsed.base);if(!base)return null;
 const {bonuses}=parsed,refit={...base.customRefit};
 if(!bonuses.eliteCrew)refit.crew='standard';
 if(bonuses.expertNavigator===false)refit.officers=(refit.officers??[]).filter(x=>x!=='expert-navigator');
 return {...base,id,crewQuality:bonuses.eliteCrew?'elite':'standard',customRefit:refit,combatPoints:churioBonusPoints(base,bonuses)};
}
export function churioBonusPoints(hull,bonuses){
 const p=hull.customRefit?.pricing??{};
 return hull.combatPoints-(bonuses.eliteCrew===false?(p.eliteCrew??0):0)-(bonuses.expertNavigator===false?(p.expertNavigator??0):0);
}
