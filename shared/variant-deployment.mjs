// Original Variants-6 V1 source records two rarity categories but no condition.
// Keep source identity blocked until an authoritative condition is reviewed.
export const SOLADON_DEPLOYMENT_BLOCKER='Soladon deployment condition unresolved: Uncommon/Rare requires source resolution';
export function unresolvedVariantDeployment(record){
 return record?.id==='centauri-soladon-v1-2e-v6'||record?.source?.sha256==='d568a9bce910ed5e96839045c6b9da21723c3755e76ce71ab4863a955b234589'?SOLADON_DEPLOYMENT_BLOCKER:null;
}
// Compendium Special Deployment: Specialty counts as Rare, plus individually reviewed restrictions.
const rareVariant=r=>['Rare','Specialty'].includes(r?.deployment);
export function validateVariantCounts(entries,label=id=>id){
 for(const e of entries)if(e.count>0){const blocker=unresolvedVariantDeployment(e.record);if(blocker)throw new RangeError(blocker);}
 const limited=r=>(rareVariant(r)||r?.deployment==='Uncommon')&&r.variantOf;
 for(const parent of new Set(entries.filter(e=>limited(e.record)).map(e=>e.record.variantOf))){
  const family=entries.filter(e=>e.record?.id===parent||e.record?.historicalRefitOf===parent||e.record?.variantOf===parent);
  const total=family.reduce((n,e)=>n+e.count,0);
  const rare=family.filter(e=>rareVariant(e.record)).reduce((n,e)=>n+e.count,0);
  const restricted=family.filter(e=>limited(e.record)).reduce((n,e)=>n+e.count,0);
  if(rare>Math.ceil(total/9))throw new RangeError('Rare variant deployment limit exceeded for '+(family.find(e=>rareVariant(e.record))?.record.name??label(parent)));
  if(restricted>Math.ceil(total/3))throw new RangeError('Uncommon or rare variant deployment limit exceeded for '+label(parent));
 }
 return true;
}
