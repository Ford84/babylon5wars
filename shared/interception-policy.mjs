// Kitchen Sink §8.2.13.1: additional Sentinels have no effect against the same shot.
export const defensiveOnly=weapon=>weapon?.specialRules?.offensiveFire===false;
export const nonStackingInterceptionGroup=weapon=>weapon?.specialRules?.nonStackingInterceptionGroup??null;
export function markNonStackingInterceptors(contributions){
 const best=new Map();
 for(const c of contributions){const g=c.nonStackingGroup;if(!g)continue;const previous=best.get(g);if(!previous||c.base+(c.flightReduction??0)<previous.base+(previous.flightReduction??0)||c.base+(c.flightReduction??0)===previous.base+(previous.flightReduction??0)&&c.gunId.localeCompare(previous.gunId)<0)best.set(g,c);}
 return contributions.map(c=>c.nonStackingGroup&&best.get(c.nonStackingGroup)!==c?{...c,suppressedByNonStacking:true}:c);
}
// Suppressed interceptors spend their reserve but do not consume a stacking position.
export function conventionalInterception(contributions,{noDegradation=false}={}){
 let index=0;const items=markNonStackingInterceptors([...contributions].sort((a,b)=>a.gunId.localeCompare(b.gunId))).map(c=>{if(c.suppressedByNonStacking)return {...c,stackingPenalty:0,modifier:0};const stackingPenalty=noDegradation?0:index++;return {...c,stackingPenalty,modifier:Math.min(0,c.base+stackingPenalty+(c.flightReduction??0))};});
 return {total:items.reduce((n,c)=>n+c.modifier,0),contributions:items};
}

// A committed defensive fighter group represents a physical airframe slot.
// Earlier-tier losses remove only that group's contribution; no degradation
// or redistribution of surviving groups (Compendium PDF p57).
export function retainFighterInterception(modifier,slotSurvives){
 const contributions=modifier.contributions??[];
 if(!contributions.length)return {...modifier,contributions:[]};
 const surviving=contributions.filter(c=>{
  let key;try{key=JSON.parse(c.groupId);}catch{return true;}
  return !Array.isArray(key)||key[0]!=='fighter-defence'||slotSurvives(key[1],key[3]);
 });
 return {...modifier,total:surviving.reduce((n,c)=>n+c.modifier,0),contributions:surviving};
}
