// Source-backed capability identifiers, not historical-date logic.
export const SHIP_TRAITS=Object.freeze(["vulnerable-to-criticals","ablated-armour","sluggish","communications-problems","sensor-fluctuations","engine-fluctuations","weapon-misfirings","pre-existing-damage"]);
export function shipTraitIssues(hull){
 const traits=hull?.traits;if(traits===undefined)return [];
 if(!Array.isArray(traits))return [{path:'traits',message:'Expected an array of registered ship traits'}];
 const issues=[],seen=new Set();
 for(const [i,trait] of traits.entries()){
  if(!SHIP_TRAITS.includes(trait))issues.push({path:'traits.'+i,message:'Unknown ship trait'});
  else if(seen.has(trait))issues.push({path:'traits.'+i,message:'Duplicate ship trait'});
  seen.add(trait);
 }
 return issues;
}
export const hasShipTrait=(hull,id)=>Array.isArray(hull?.traits)&&hull.traits.includes(id);
