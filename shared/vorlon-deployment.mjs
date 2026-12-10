// Wars of the Ancients printed pp3–4,54,56; Compendium PDF p114.
// Availability is distinct from catalogue activation and from storage boxes.
import {validateVariantCounts} from './variant-deployment.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {isVorlonAssaultFighter} from './vorlon-assault-fighter.mjs';
export const VORLON_ASSAULT_ID='vorlon-assault-fighter-v2-2e-sf2';
export const VORLON_HEAVY_FIGHTER_ID='vorlon-heavy-fighter-v2-2e-sf';
export const FIRST_ONE_ERAS=Object.freeze(['ancient','primordial']);
export function fleetFirstOneEra(entries){
 const eras=new Set(entries.map(e=>e.firstOneEra??'ancient'));
 if(eras.size!==1||!FIRST_ONE_ERAS.includes([...eras][0]))throw new RangeError('Choose one valid First One age for the entire fleet');
 return [...eras][0];
}
export function vorlonAssaultDeploymentProfile(era='ancient'){
 if(!FIRST_ONE_ERAS.includes(era))throw new RangeError('Invalid First One age');
 const data=fighterFlightData(VORLON_ASSAULT_ID);
 if(!isVorlonAssaultFighter(data))throw new RangeError('Reviewed Assault Fighter source required');
 return {...data,...(era==='ancient'?{deployment:'Uncommon',variantOf:VORLON_HEAVY_FIGHTER_ID,pilotKind:'servant',telepathEligible:false}:{deployment:'Common',variantOf:undefined,pilotKind:'vorlon',telepathEligible:true})};
}
// Do not modify source-reviewed SCS bundles merely to attach availability.
// The printed 33% is a base-hull fleet restriction, not a Heavy Cruiser variant.
export function reviewedVorlonDeploymentHull(h){
 if(h?.id==='vorlon-strike-cruiser-v1-2e-wa'&&h.faction==='Vorlon Empire'&&h.source?.sha256==='b2433715038d00a55dda70080959552897dd41f7c37e9b8287144b0c83f74b10')return {...h,limitedDeploymentPercent:33};
 return h;
}
export function validateVorlonFighterDeployment(entries,era=fleetFirstOneEra(entries)){
 const assault=vorlonAssaultDeploymentProfile(era),heavy=fighterFlightData(VORLON_HEAVY_FIGHTER_ID),counts=[];
 for(const entry of entries){
  const selected=entry.fighterFlights;
  // Legacy prebuilt complements contain one object per actual flight or
  // independent craft. Never multiply the Assault Fighter by six.
  const amounts=selected??(entry.fighterComplement??[]).reduce((a,f)=>({...a,[f.flightType]:(a[f.flightType]??0)+1}),{});
  for(const [id,record] of [[VORLON_ASSAULT_ID,assault],[VORLON_HEAVY_FIGHTER_ID,heavy]]){
   const count=amounts[id]??0;if(!Number.isSafeInteger(count)||count<0)throw new RangeError('Invalid Vorlon fighter deployment count');
   if(count)counts.push({record,count});
  }
 }
 validateVariantCounts(counts,id=>id===heavy.id?heavy.name:id);
 return true;
}
