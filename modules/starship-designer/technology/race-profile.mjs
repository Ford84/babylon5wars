// Designer-only profile contract. No combat-engine dependency or fallback.
export const TECHNOLOGY_DOMAINS=Object.freeze(['serviceAvailability','hullClasses','armourStructure','reactorPower','engineThrust','movement','sensorsEW','specialDefences','hangarCompatibility','enhancementsOfficers','engineeringRestrictions']);
export const RACE_CAPABILITIES=Object.freeze(['references','construction','valuation','engineering','experimentalCombat']);
export function defineRaceProfile(spec){
 if(!/^[a-z][a-z0-9-]*$/.test(spec.id)||!spec.name||!Array.isArray(spec.factions)||!spec.factions.length)throw new TypeError('Invalid race identity');
 for(const k of RACE_CAPABILITIES)if(!['available','research-pending'].includes(spec.capabilities[k]))throw new TypeError('Missing race capability '+k);
 for(const k of TECHNOLOGY_DOMAINS)if(!spec.technology[k])throw new TypeError('Missing technology domain '+k);
 if((spec.capabilities.valuation==='available')!==Boolean(spec.valuation))throw new TypeError('Inconsistent valuation availability');
 if((spec.capabilities.experimentalCombat==='available')!==Boolean(spec.approval))throw new TypeError('Inconsistent combat approval availability');
 const frozenArray=a=>Object.freeze([...a]);
 return Object.freeze({...spec,factions:frozenArray(spec.factions),capabilities:Object.freeze({...spec.capabilities}),technology:Object.freeze({...spec.technology}),referenceRows:Object.freeze(spec.referenceRows.map(row=>frozenArray(row))),weaponIds:frozenArray(spec.weaponIds),systemTemplateKinds:frozenArray(spec.systemTemplateKinds),enhancementIds:frozenArray(spec.enhancementIds),valuation:spec.valuation?Object.freeze({...spec.valuation}):null,approval:spec.approval?Object.freeze({...spec.approval,weaponIds:frozenArray(spec.approval.weaponIds),enhancementIds:frozenArray(spec.approval.enhancementIds)}):null});
}
