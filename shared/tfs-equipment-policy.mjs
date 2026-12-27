// Raiders, Pirates & Privateers, printed p. 28.
import {TFS_FACTION} from './tfs-faction.mjs';
export function tfsSupplierAllowed(kind,supplier){
 if(kind==='mine')return supplier===TFS_FACTION.mineSupplier;
 if(kind==='orbital-satellite')return supplier===TFS_FACTION.orbitalSatelliteSupplier;
 return false;
}
export function validateTfsSupplier(kind,supplier){
 if(!tfsSupplierAllowed(kind,supplier))throw new RangeError('TFS '+kind+' requires Drazi equipment');
}
export const isTfsFaction=faction=>faction===TFS_FACTION.name||faction===TFS_FACTION.id;
