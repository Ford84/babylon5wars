// B5W Confederation compendium §7. Reserves belong to sections, not systems.
// Only explicitly reviewed hull data may install a reserve.
const sections=new Set(['forward','aft','port','starboard','primary']);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const check=(ok,message)=>{if(!ok)throw new RangeError(message);};
export function initialAblativeReserves(config){
 if(config===undefined)return undefined;
 check(config&&typeof config==='object'&&!Array.isArray(config),'Invalid ablative reserve configuration');
 const result={};
 for(const [section,capacity] of Object.entries(config)){
  check(sections.has(section)&&nat(capacity),'Invalid ablative reserve section or capacity');
  result[section]={capacity,remaining:capacity};
 }
 return result;
}
// The caller supplies the actual hit section and damage after armour.
// Internal explosions bypass reserves. Destruction discards remaining boxes.
export function consumeAblativeReserve(reserves,{section,damage,internal=false}){
 check(nat(damage)&&sections.has(section)&&typeof internal==='boolean','Invalid ablative damage');
 const reserve=reserves?.[section];
 if(!reserve||internal)return {reserves,absorbed:0,damage};
 check(nat(reserve.capacity)&&nat(reserve.remaining)&&reserve.remaining<=reserve.capacity,'Invalid ablative checkpoint');
 const absorbed=Math.min(damage,reserve.remaining);
 return {reserves:{...reserves,[section]:{...reserve,remaining:reserve.remaining-absorbed}},absorbed,damage:damage-absorbed};
}
export function discardAblativeSections(reserves,destroyed){
 if(!reserves)return reserves;
 check(Array.isArray(destroyed)&&destroyed.every(s=>sections.has(s)),'Invalid destroyed section');
 return Object.fromEntries(Object.entries(reserves).map(([section,r])=>[section,destroyed.includes(section)?{...r,remaining:0}:r]));
}
