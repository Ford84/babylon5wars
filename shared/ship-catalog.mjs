import {scsSystemDescriptors} from './compact-scs.mjs';
import {validateShipRecord} from './ship-validation.mjs';
import {PRIMUS,auditPrimusIdentification} from './primus.mjs';
import {MOGRATTI,auditMograttiIdentification} from './mogratti.mjs';
import {MOGRATH,auditMograthIdentification} from './mograth.mjs';
import {VORCHAR,auditVorcharIdentification} from './vorchar-data.mjs';
import {VORCHAN_LIBRARY_RECORD,validateVorchanLibraryRecord} from './vorchan-trial-library.mjs';
import {auditVorchanIdentification} from './vorchan-scs-identification.mjs';

import {HULL_PROFILES,experimentalHull,enhancedShadowHull,scenarioOutpostHull} from './hull-registry.mjs';

// One authoritative hull list; catalogue adds legacy verification metadata only.
const audits=[()=>({...auditVorchanIdentification(),library:validateVorchanLibraryRecord(VORCHAN_LIBRARY_RECORD)}),auditVorcharIdentification,auditMograthIdentification,auditMograttiIdentification,auditPrimusIdentification];
const legacyIds=[VORCHAN_LIBRARY_RECORD,VORCHAR,MOGRATH,MOGRATTI,PRIMUS].map(h=>h.id);
const auditById=new Map(legacyIds.map((id,i)=>[id,audits[i]]));
export const BUILTIN_SHIP_CATALOG=Object.freeze(HULL_PROFILES.map(h=>{const audit=auditById.get(h.id);return audit?Object.freeze({...h,verification:audit(),...(h.id===legacyIds[0]?{selectable:true,automaticCombatReady:true,supportedScenarios:Object.freeze(['vorchan-clear-space-duel'])}:{})}):h;}));
const catalogueById=new Map(BUILTIN_SHIP_CATALOG.map(h=>[h.id,h]));
export function auditBuiltinShipRecords(){return BUILTIN_SHIP_CATALOG.map(ship=>({id:ship.id,...validateShipRecord(ship)}));}
export function getBuiltinShip(id){return catalogueById.get(id)||scenarioOutpostHull(id)||enhancedShadowHull(id)||experimentalHull(id)||null;}
export function listBuiltinShips(){return BUILTIN_SHIP_CATALOG.map(({id,name,faction,class:shipClass,shuttles,source,dataRevision,sensorStrength,elint,combatPoints,provisionalCombatPoints,hangar,combatFlyers,assaultShuttleComplement,assaultShip,marineComplement,variantOf,deployment,historicalRefitOf,limitedDeploymentFamily,limitedDeploymentPercent,limitedDeploymentException,fighterComplement,fixedFighterComplement,customRefit,uniqueVessel,traits,servicePeriod,defence,initiativeBonus,fleetInitiativeBonus,weapons,weaponMounts,scs,verification,selectable,automaticCombatReady,supportedScenarios})=>({id,name,faction,class:shipClass,shuttles,source,dataRevision,sensorStrength,elint,combatPoints,...(provisionalCombatPoints?{provisionalCombatPoints}:{}),hangar,...(combatFlyers?{combatFlyers}:{}),...(assaultShuttleComplement?{assaultShuttleComplement}:{}),...(assaultShip===true?{assaultShip:true}:{}),...(marineComplement?{marineComplement}:{}),...(variantOf?{variantOf,deployment}:{}),...(historicalRefitOf?{historicalRefitOf}:{}),...(limitedDeploymentPercent!=null?{limitedDeploymentPercent,limitedDeploymentException,...(limitedDeploymentFamily?{limitedDeploymentFamily}:{})}:{}),fighterComplement,...(fixedFighterComplement?{fixedFighterComplement}:{}),...(customRefit?{customRefit}:{}),...(uniqueVessel?{uniqueVessel}:{}),...(traits?.length?{traits:[...traits]}:{}),...(servicePeriod?{servicePeriod:{...servicePeriod}}:{}),defence,initiativeBonus,...(fleetInitiativeBonus?{fleetInitiativeBonus}:{}),weapons,weaponMounts,systems:scsSystemDescriptors(scs).map(({id,kind,section,armour,boxes,rows,verified})=>({id,kind,section,armour,boxes,rows,verified})),verification,selectable,automaticCombatReady,supportedScenarios}));}
