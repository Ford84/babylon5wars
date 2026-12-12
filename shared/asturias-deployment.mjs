// Asturias Carrier, Variants-6, Version 1: 2E/V6, p1; Compendium PDF p114.
// Historical availability is independent of the hardware refit dates.
// The printed "after Y2002 / after Y2008" is interpreted strictly after each year.
export const ASTURIAS_SOURCE_HASH='d1528df4b4267ec833d191ef67be2c26e34ac064aabf44adf144d3d9c7853c39';
export const ASTURIAS_PARENT='centauri-astur-v2-2e-wcr';
export const ASTURIAS_BASE='centauri-asturias-v1-2e-v6';
const periods=Object.freeze({
 [ASTURIAS_BASE]:Object.freeze({start:1985,end:2004}),
 [ASTURIAS_BASE+'-2005']:Object.freeze({start:2005,end:2011}),
 [ASTURIAS_BASE+'-2012']:Object.freeze({start:2012,end:null})
});
export const isAsturiasId=id=>Object.hasOwn(periods,id);
export function asturiasAvailability(year){
 if(!Number.isSafeInteger(year)||year<1985)throw new RangeError('Choose an Asturias scenario year of 1985 or later');
 return year<=2002?'Unique':year<=2008?'Rare':'Uncommon';
}
export function asturiasConfiguration(year){
 asturiasAvailability(year);
 return year<2005?ASTURIAS_BASE:year<2012?ASTURIAS_BASE+'-2005':ASTURIAS_BASE+'-2012';
}
// Exact catalogue identity and original digest, not a client-supplied rule.
export function asturiasDeploymentRecord(h,year){
 if(!isAsturiasId(h?.id))return h;
 if(h.faction!=='Centauri Republic'||h.source?.sha256!==ASTURIAS_SOURCE_HASH||h.variantOf!==ASTURIAS_PARENT)throw new RangeError('Unreviewed Asturias deployment source');
 const availability=asturiasAvailability(year);
 if(h.id!==asturiasConfiguration(year))throw new RangeError('Asturias configuration is not in service in scenario year '+year);
 return {...h,deployment:availability==='Unique'?'Specialty':availability,uniqueVessel:availability==='Unique'};
}
// Called on the whole submitted roster, or the visible private roster at save.
// The combined roster is checked again at battle start.
export function validateAsturiasDeployment(entries,lookup){
 const carriers=entries.filter(e=>isAsturiasId(e.catalogId));
 if(entries.some(e=>!isAsturiasId(e.catalogId)&&e.asturiasScenarioYear!==undefined))throw new RangeError('Asturias scenario year belongs only to an Asturias carrier');
 if(!carriers.length)return true;
 const years=new Set(carriers.map(e=>e.asturiasScenarioYear));
 if(years.size!==1)throw new RangeError('All Asturias carriers must use the same scenario year');
 const year=carriers[0].asturiasScenarioYear;
 const availability=asturiasAvailability(year);
 for(const e of carriers){
  const h=lookup(e.catalogId);
  if(!h||h.id!==e.catalogId)throw new RangeError('Unknown Asturias configuration');
  asturiasDeploymentRecord(h,year);
 }
 if(availability==='Unique'&&carriers.length>1)throw new RangeError('Unique Asturias: maximum one per battle');
 return true;
}

// Representative legal service year for synthetic test deployments only.
export const asturiasTestYear=id=>periods[id]?.start;
