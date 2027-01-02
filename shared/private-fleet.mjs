import {validateFleet,validateFleetPurchaseGroups,fleetEntryPoints} from './fleet-setup.mjs';
const fields=['ownerId','catalogId','q','r','facing','speed','fighterFlights','fighterAmmo','fleetService','firstOneEra','asturiasScenarioYear','historicalFighterYear','baseRotation','satelliteControl','combatFlyers','boarding','hangarConversions','missileLoadout','blastLoadout','vesselName','churioBonuses'];
const purchases=fields.slice(6);
export function validatePrivateFleet(entries,members,ownerId,mapPreset,mode,{allowCSS=false,battleYear=null}={}){
 if(!Array.isArray(entries)||entries.some(x=>!x||typeof x!=='object'||Array.isArray(x)||x.ownerId!==ownerId||Object.keys(x).some(k=>!fields.includes(k))))throw new RangeError('Submit only your own fleet and verified purchase fields');
 const result=validateFleet(entries,members,mapPreset,mode,{ownerId,allowPrivateCSS:allowCSS,battleYear});
 validateFleetPurchaseGroups(result,members.filter(m=>m.user_id===ownerId));
 return result;
}
export function privateFleetPurchases(t){return Object.fromEntries(purchases.filter(k=>Object.hasOwn(t,k)).map(k=>[k,structuredClone(t[k])]));}
export function privateFleetOwnerView(t){const entry={catalogId:t.libraryId,...privateFleetPurchases(t)};return {libraryId:t.libraryId,trial:true,combatPoints:fleetEntryPoints(entry),...privateFleetPurchases(t)};}
