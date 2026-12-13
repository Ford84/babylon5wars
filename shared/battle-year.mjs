// One Earth calendar year for both fleets. Null is reserved for existing
// undated saves and compatibility callers; it is never a new UI option.
export const DEFAULT_BATTLE_YEAR=2258;
export function validateBattleYear(year){
 if(!Number.isSafeInteger(year)||year<1||year>9999)throw new RangeError('Choose a battle year between 1 and 9999');
 return year;
}
// Official SCS modern upgrade introduction years. Treat the earlier
// configurations as superseded, an explicit simulator policy, not a
// published retirement date for the hull class.
const modernCutoffs=Object.freeze({
 'centauri-kendari-v3-2e-wcr':2193,
 'centauri-talvan-v2-2e-wcr':2202,
 'centauri-optine-v3-2e-wcr':2206,
 'centauri-centaurum-v2-2e-wcr':2209
});
export function availableInBattleYear(record,year){
 if(!record)return false;
 if(year==null)return true;
 validateBattleYear(year);
 const start=record.servicePeriod?.start??record.serviceYear,end=record.servicePeriod?.end;
 if(Number.isSafeInteger(start)&&year<start||Number.isSafeInteger(end)&&year>end)return false;
 const cutoff=modernCutoffs[record.historicalRefitOf??record.id];
 if(cutoff!==undefined&&year>=cutoff)return false;
 return true;
}
export function fleetHullAvailableInYear(h,year,fighterLookup){
 return availableInBattleYear(h,year)&&(!h.fixedFighterComplement||availableInBattleYear(fighterLookup(h.fixedFighterComplement.id),year));
}
// Keep legacy internal purchase fields as derived values, not separate
// player choices. Reject attempts to spoof the common date.
export function dateFleetEntry(entry,year,{isAsturias,hasHistoricalFighters}){
 if(year==null)return entry;
 validateBattleYear(year);
 const x={...entry};
 for(const [field,required] of [['asturiasScenarioYear',isAsturias(x.catalogId)],['historicalFighterYear',hasHistoricalFighters(x.fighterFlights)]]){
  if(x[field]!==undefined&&x[field]!==year)throw new RangeError('Fleet purchases must use the battle year '+year);
  if(required)x[field]=year;else delete x[field];
 }
 return x;
}
export function validateFleetBattleYear(entries,year,{shipLookup,fighterLookup}){
 if(year==null)return true;
 validateBattleYear(year);
 for(const x of entries){
  const h=shipLookup(x.catalogId);
  if(!availableInBattleYear(h,year))throw new RangeError((h?.name??x.catalogId)+' is not available in '+year);
  const ids=[...Object.entries(x.fighterFlights??{}).filter(([,n])=>n>0).map(([id])=>id),...(h.fixedFighterComplement?[h.fixedFighterComplement.id]:[])];
  for(const id of ids){const f=fighterLookup(id);if(!availableInBattleYear(f,year))throw new RangeError((f?.name??id)+' is not available in '+year);}
 }
 return true;
}
