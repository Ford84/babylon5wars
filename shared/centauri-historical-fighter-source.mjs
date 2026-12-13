// Original Centauri fighter SCS, WCR v2 and V6 v1; source-reviewed preparation only.
// Reviewed configurations become selectable only through the generated registration receipts.
import {HISTORICAL_REGISTRATION} from './centauri-historical-fighter-registration.mjs';
import {BASIC_FIGHTER_MISSILE} from './weapons/basic-fighter-missile.mjs';
const source=(archiveMember,revision,sha256)=>({publication:archiveMember.split('/')[0],archiveMember,revision,page:1,sha256});
const glaiveSource=source('Wars of the Centauri Republic/centauri glaive light fighter.pdf','Version 2: 2E/WCR','46b40116adc62bff7430e65118b2f30cecba38337e32722b62282b79bb5d00ab');
const phalanSource=source('Wars of the Centauri Republic/centauri phalan assault fighter.pdf','Version 2: 2E/WCR','ad6e2a151afa2c23d88ed4b661b06c21af6142f2490503b543d098578924e963');
const missileSource=source('Wars of the Centauri Republic/centauri phalan-m missile fighter.pdf','Version 2: 2E/WCR','be8091d681534451462791a86a9766f84aa75ca9ec285d2c799df8bfe0b61715');
const interceptorSource=source('Variants-6/centauri phalan-i hvy interceptor.pdf','Version 1: 2E/V6','c1678606c3eac53d71748b8b9fb287e526a1e4afc66b1efd7ef0c05450f920a2');
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
// These are fighter-only staged cards, not ship plasma cannon modes.
// Generic fighter interception rating -1 per gun: Compendium PDF p57;
// plasma armour interaction and falloff use the shared combat/damage engine.
export const STAGED_PLASMA_BLASTER=freeze({id:'fighter-plasma-blaster',name:'Plasma Blaster',class:'Plasma',weaponClass:'plasma',damage:'1d3+2',damageLossPerHex:1,damageMode:'standard',rangePenaltyPerHex:-2,fireControl:null,rechargeTurns:1,rateOfFire:'once per turn',interceptable:true,interceptRating:-1,source:phalanSource});
export const STAGED_PLASMA_GUN=freeze({id:'fighter-plasma-gun',name:'Plasma Gun',class:'Plasma',weaponClass:'plasma',damage:'1d3+6',damageLossPerHex:1,damageMode:'standard',rangePenaltyPerHex:-3,rangeHexesPerStep:2,fireControl:[4,4,-6],rechargeTurns:2,rateOfFire:'once per two turns',interceptable:true,interceptRating:-1,source:phalanSource});
const install=(card,guns,linked)=>{const {id,...record}=card;return {...record,guns,linked,firingArc:'standard-fighter-forward'};};
// The shared missile identity remains unchanged. The four hardpoints and
// single-launch cadence are properties of this source-specific installation.
export const PHALAN_M_MISSILE=freeze({...BASIC_FIGHTER_MISSILE,capacity:4,launchRate:1,installationSource:missileSource});
const chart=['5 or more above','3–4 above','1–2 above','0–2 below','3–4 below','5–6 below','7 or more below'].map((relative,i)=>({relative,fraction:['0','1/6','1/3','1/2','2/3','5/6','all'][i]}));
const common={faction:'Centauri',fighterCount:6,flightsPerPrintedSheet:8,turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,flightLevelCombat:chart,selectable:false};
const heavy={...common,class:'heavy fighter',rammingFactor:15,structureBoxes:12,jinkingLimit:6,freeThrust:9,initiativeBonus:16,offensiveBonus:3,defence:{forward:9,aft:9,port:8,starboard:8},armour:{forward:2,aft:1,port:1,starboard:1},weapon:install(STAGED_PLASMA_BLASTER,2,true)};
export const GLAIVE_STAGED=freeze({...common,id:'centauri-glaive-v2-2e-wcr',name:'Glaive Light Fighter',class:'light fighter',serviceYear:1995,combatPoints:28,fullFlightCombatPoints:168,rammingFactor:11,structureBoxes:8,jinkingLimit:10,freeThrust:12,initiativeBonus:20,offensiveBonus:4,defence:{forward:7,aft:7,port:7,starboard:7},armour:{forward:1,aft:1,port:1,starboard:1},weapon:install(STAGED_PLASMA_BLASTER,2,true),source:glaiveSource});
export const PHALAN_STAGED=freeze({...heavy,id:'centauri-phalan-v2-2e-wcr',name:'Phalan Assault Fighter',serviceYear:1882,combatPoints:22,fullFlightCombatPoints:132,alternateWeapon:install(STAGED_PLASMA_GUN,1,false),specialRules:{mutuallyExclusiveWeapons:true},source:phalanSource});
export const PHALAN_M_STAGED=freeze({...heavy,id:'centauri-phalan-m-v2-2e-wcr',name:'Phalan-M Missile Fighter',serviceYear:1870,combatPoints:25,fullFlightCombatPoints:150,ammunitionWeapon:PHALAN_M_MISSILE,navigatorSourceNote:'Navigator available; Kitchen Sink §6.4.1 p58: 10 CP per fighter, entire active flight equipped, +1 initiative, independent missile guidance subject to LOS',optionalNavigator:{combatPointsEach:10,initiativeBonus:1},navigatorOption:{points:10,initiativeBonus:1,missileGuidance:true},source:missileSource});
export const PHALAN_I_STAGED=freeze({...heavy,id:'centauri-phalan-i-v1-2e-v6',name:'Phalan-I Heavy Interceptor',serviceYear:2001,combatPoints:30,fullFlightCombatPoints:180,rammingFactor:13,offensiveBonus:4,weapon:install(STAGED_PLASMA_BLASTER,3,true),variantOf:PHALAN_STAGED.id,deployment:'Uncommon',hotRefitSourceNote:'Reduce armor by 1/2 in each direction (round down) and increase free thrust by 1. Reduce point cost by 1 for each point of armor removed after the first 4 points.',source:interceptorSource});
export const CENTAURI_HISTORICAL_FIGHTERS_STAGED=freeze([GLAIVE_STAGED,PHALAN_STAGED,PHALAN_M_STAGED,PHALAN_I_STAGED]);

// HOT reduces each remaining armour facing to half, rounded down, then increases
// free thrust by one. The first four removed armour points do not reduce cost.
export function hotRefitPhalanI(profile=PHALAN_I_STAGED){
 if(profile.id!==PHALAN_I_STAGED.id||profile.source?.sha256!==PHALAN_I_STAGED.source.sha256)throw new RangeError('H.O.T. refit only applies to the reviewed Phalan-I');
 const armour=Object.fromEntries(Object.entries(profile.armour).map(([direction,value])=>[direction,Math.floor(value/2)]));
 const removed=Object.keys(armour).reduce((n,k)=>n+profile.armour[k]-armour[k],0);
 const combatPoints=profile.combatPoints-Math.max(0,removed-4);
 return freeze({...profile,id:profile.id+'-hot',name:'Phalan-I Heavy Interceptor (H.O.T.)',armour,freeThrust:profile.freeThrust+1,combatPoints,fullFlightCombatPoints:combatPoints*profile.fighterCount,hotRefit:true});
}
export const PHALAN_I_HOT_STAGED=hotRefitPhalanI();
export const CENTAURI_HISTORICAL_CONFIGURATIONS=freeze([...CENTAURI_HISTORICAL_FIGHTERS_STAGED,PHALAN_I_HOT_STAGED].map(f=>({...f,...HISTORICAL_REGISTRATION[f.id],selectable:!!HISTORICAL_REGISTRATION[f.id]})));
export const historicalCentauriFighter=id=>CENTAURI_HISTORICAL_CONFIGURATIONS.find(f=>f.id===id)??null;
export function validateHistoricalCentauriFighterYear(selection,year){
 const chosen=Object.entries(selection??{}).filter(([id,n])=>n>0&&historicalCentauriFighter(id)).map(([id])=>historicalCentauriFighter(id));
 if(!chosen.length)return true;
 if(!Number.isSafeInteger(year)||year<1)throw new RangeError('Choose a historical fighter scenario year');
 for(const f of chosen)if(year<f.serviceYear)throw new RangeError(f.name+' did not enter service until '+f.serviceYear);
 return true;
}

// Historical purchases share one explicit scenario date across the visible
// roster and, at battle start, both sides. Unrestricted legacy fleets retain
// their existing behaviour. Asturias is another historical date constraint.
export function hasHistoricalCentauriFighters(selection){
 return Object.entries(selection??{}).some(([id,n])=>n>0&&historicalCentauriFighter(id));
}
export function validateHistoricalCentauriFleetYear(entries){
 const historical=entries.filter(e=>hasHistoricalCentauriFighters(e.fighterFlights));
 if(!historical.length)return true;
 for(const e of historical)validateHistoricalCentauriFighterYear(e.fighterFlights,e.historicalFighterYear);
 const years=new Set(historical.map(e=>e.historicalFighterYear));
 for(const e of entries)if(e.asturiasScenarioYear!==undefined)years.add(e.asturiasScenarioYear);
 if(years.size!==1)throw new RangeError('Historical fighters and Asturias carriers must share one scenario year');
 return true;
}
