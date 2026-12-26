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
