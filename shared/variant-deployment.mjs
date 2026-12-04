// Compendium Special Deployment: one rare per nine, one uncommon or rare per three.
export function validateVariantCounts(entries,label=id=>id){
 const limited=r=>['Rare','Uncommon'].includes(r?.deployment)&&r.variantOf;
 for(const parent of new Set(entries.filter(e=>limited(e.record)).map(e=>e.record.variantOf))){
  const family=entries.filter(e=>e.record?.id===parent||e.record?.historicalRefitOf===parent||e.record?.variantOf===parent);
  const total=family.reduce((n,e)=>n+e.count,0);
  const rare=family.filter(e=>e.record.deployment==='Rare').reduce((n,e)=>n+e.count,0);
  const restricted=family.filter(e=>limited(e.record)).reduce((n,e)=>n+e.count,0);
  if(rare>Math.ceil(total/9))throw new RangeError('Rare variant deployment limit exceeded for '+(family.find(e=>e.record.deployment==='Rare')?.record.name??label(parent)));
  if(restricted>Math.ceil(total/3))throw new RangeError('Uncommon or rare variant deployment limit exceeded for '+label(parent));
 }
 return true;
}
