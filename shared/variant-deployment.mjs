// Compendium Special Deployment: Specialty counts as Rare, plus individually reviewed restrictions.
const rareVariant=r=>['Rare','Specialty'].includes(r?.deployment);
export function validateVariantCounts(entries,label=id=>id){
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
