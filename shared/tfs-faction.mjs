// Raiders, Pirates & Privateers, printed p. 28. Policy metadata only;
// purchase enforcement belongs to TFS5/TFS8/TFS9.
export const TFS_FACTION=Object.freeze({
 id:'tirrith-free-state',name:'Tirrith Free State',independenceYear:2248,
 weaponIds:Object.freeze(['particle-cannon','standard-particle-beam']),
 externalFighterTypes:Object.freeze(['Delta-V']),
 internalFighterTypes:Object.freeze(['Double-V','Gorith','Star Snake','Koist']),
 historicalDeltaVMinimumPercent:50,
 historicalOtherMaximumPercentOfRemainder:25,
 missileTypes:Object.freeze(['basic','heavy','anti-fighter']),
 armedShuttleSuppliers:Object.freeze(['Raiders','Drazi','Gaim']),
 breachingPodSuppliers:Object.freeze(['Raiders','Drazi','Gaim']),
 mineSupplier:'Drazi',orbitalSatelliteSupplier:'Drazi'
});

 // Historical composition is advisory, not a universal purchase prohibition.
export function tfsHistoricalFighterComposition(counts={}){
 const names=['Delta-V',...TFS_FACTION.internalFighterTypes];
 const values=names.map(n=>counts[n]??0);
 if(values.some(n=>!Number.isSafeInteger(n)||n<0))throw new RangeError('Invalid fighter count');
 const total=values.reduce((a,b)=>a+b,0),remainder=total-values[0];
 return {total,remainder,deltaVMinimumMet:2*values[0]>=total,otherTypesWithinLimit:values.slice(1).every(n=>4*n<=remainder),historical:2*values[0]>=total&&values.slice(1).every(n=>4*n<=remainder)};
}
