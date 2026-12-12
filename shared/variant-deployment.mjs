// Compendium Special Deployment: Specialty counts as Rare, plus individually reviewed restrictions.
const rareVariant=r=>['Rare','Specialty'].includes(r?.deployment);
export function validateVariantCounts(entries,label=id=>id){
 // Soladon V6 p1 prints Uncommon/Rare, but the transition is not supplied.
 // Do not let the unresolved label silently behave as an unlimited variant.
 if(entries.some(e=>e.count>0&&e.record?.id==='centauri-soladon-v1-2e-v6'&&e.record.deployment==='Uncommon/Rare'))throw new RangeError('Soladon deployment condition unresolved: Uncommon/Rare requires source resolution');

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
