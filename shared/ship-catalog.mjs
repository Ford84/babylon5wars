import {CHURIO_SHIPS} from './churio-ships.mjs';
import {DEMOS} from './demos.mjs';
import {SECUNDUS} from './secundus.mjs';
import {CIVILIAN_LINER} from './civilian-liner.mjs';
import {WHITE_STAR} from './white-star.mjs';
import {WHITE_STAR_VARIANTS} from './white-star-variants.mjs';
import {IMPORTED_SHIPS} from './imported-ships.mjs';
import {validateShipRecord} from './ship-validation.mjs';
import {PRIMUS,auditPrimusIdentification} from './primus.mjs';
import {MOGRATTI,auditMograttiIdentification} from './mogratti.mjs';
import {MOGRATH,auditMograthIdentification} from './mograth.mjs';
import {VORCHAR,auditVorcharIdentification} from './vorchar.mjs';
import {VORCHAN_LIBRARY_RECORD,validateVorchanLibraryRecord} from './vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION,auditVorchanIdentification} from './vorchan-scs-identification.mjs';

// Built-in, versioned, source-backed ship catalogue. Do not treat incomplete
// structural tracks as verified or substitute fabricated hit points.
export const BUILTIN_SHIP_CATALOG=Object.freeze([Object.freeze({
 ...VORCHAN_LIBRARY_RECORD,
 scs:VORCHAN_SCS_IDENTIFICATION,
 verification:{...auditVorchanIdentification(),library:validateVorchanLibraryRecord(VORCHAN_LIBRARY_RECORD)},
 selectable:true,
 automaticCombatReady:true,
 supportedScenarios:Object.freeze(['vorchan-clear-space-duel']),
}),Object.freeze({...VORCHAR,verification:auditVorcharIdentification()}),Object.freeze({...MOGRATH,verification:auditMograthIdentification()}),Object.freeze({...MOGRATTI,verification:auditMograttiIdentification()}),Object.freeze({...PRIMUS,verification:auditPrimusIdentification()}),SECUNDUS,...IMPORTED_SHIPS,CIVILIAN_LINER,DEMOS,WHITE_STAR,...WHITE_STAR_VARIANTS,...CHURIO_SHIPS]);
export function auditBuiltinShipRecords(){return BUILTIN_SHIP_CATALOG.map(ship=>({id:ship.id,...validateShipRecord(ship)}));}
export function getBuiltinShip(id){return BUILTIN_SHIP_CATALOG.find(s=>s.id===id)||null;}
export function listBuiltinShips(){return BUILTIN_SHIP_CATALOG.map(({id,name,faction,class:shipClass,shuttles,source,dataRevision,sensorStrength,elint,combatPoints,hangar,combatFlyers,assaultShuttleComplement,assaultShip,marineComplement,variantOf,deployment,historicalRefitOf,limitedDeploymentFamily,limitedDeploymentPercent,limitedDeploymentException,fighterComplement,fixedFighterComplement,customRefit,uniqueVessel,defence,initiativeBonus,weapons,weaponMounts,scs,verification,selectable,automaticCombatReady,supportedScenarios})=>({id,name,faction,class:shipClass,shuttles,source,dataRevision,sensorStrength,elint,combatPoints,hangar,...(combatFlyers?{combatFlyers}:{}),...(assaultShuttleComplement?{assaultShuttleComplement}:{}),...(assaultShip===true?{assaultShip:true}:{}),...(marineComplement?{marineComplement}:{}),...(variantOf?{variantOf,deployment}:{}),...(historicalRefitOf?{historicalRefitOf}:{}),...(limitedDeploymentPercent!=null?{limitedDeploymentPercent,limitedDeploymentException,...(limitedDeploymentFamily?{limitedDeploymentFamily}:{})}:{}),fighterComplement,...(fixedFighterComplement?{fixedFighterComplement}:{}),...(customRefit?{customRefit}:{}),...(uniqueVessel?{uniqueVessel}:{}),defence,initiativeBonus,weapons,weaponMounts,systems:scs.systems.map(({id,kind,section,armour,boxes,rows,verified})=>({id,kind,section,armour,boxes,rows,verified})),verification,selectable,automaticCombatReady,supportedScenarios}));}
