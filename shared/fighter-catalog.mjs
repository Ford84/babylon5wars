import {reviewedShadowFighterCarrier} from './shadow-fighter-bomb-carrier.mjs';
import {isShadowFighter,hasFighterBombCarrier} from './shadow-fighter-bombs.mjs';
import {SHADOW_MEDIUM_FIGHTER_SOURCE} from './shadow-medium-fighter-source.mjs';
import {isVorlonAssaultFighter} from './vorlon-assault-fighter.mjs';
import {reviewedVorlonFighterCarrier} from './vorlon-power.mjs';
import {VORLON_ASSAULT_FIGHTER_STAGED} from './vorlon-assault-fighter-source.mjs';
import {VORLON_HEAVY_FIGHTER_SOURCE} from './vorlon-heavy-fighter-source.mjs';
import {earthFighterCompatible} from './earth-fleet-restrictions.mjs';
import {EARTH_FIGHTER_CATALOG} from './earth-fighter-source.mjs';
export {EARTH_FIGHTER_SOURCES,EARTH_FIGHTER_CATALOG,EARTH_STAGED_FIGHTERS} from './earth-fighter-source.mjs';
import {hasIndependentBays,bayAcceptsFighter} from './hangar-bays.mjs';
import {SITARA_FLIGHT_DATA} from './sitara-fighter.mjs';
export {SITARA_FLIGHT_DATA};
import {BASIC_FIGHTER_MISSILE,LIGHT_BALLISTIC_TORPEDO} from './fighter-ammunition.mjs';
import {fighterWeapon} from './weapon-catalog.mjs';
import {CENTAURI_HISTORICAL_CONFIGURATIONS,historicalCentauriFighter} from './centauri-historical-fighter-source.mjs';
export const SENTRI_FLIGHT_DATA={
 // Source: centauri sentri medium fighters.pdf, Ships of the Fleet, Version 3: 2E/SF.
 id:'centauri-sentri-v3-2e-sf',name:'Sentri Medium Fighter',faction:'Centauri',class:'medium fighter',serviceYear:2202,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints:42,fullFlightCombatPoints:252,
 rammingFactor:21,structureBoxes:10,jinkingLimit:8,freeThrust:12,initiativeBonus:18,offensiveBonus:7,
 defence:{forward:7,aft:7,port:5,starboard:5},
 // Turn cost is the printed ratio; rounding belongs to the fighter movement engine.
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 armour:{forward:3,port:3,starboard:3,aft:2},
 // The sheet uses the standard narrow fighter hex diagram, not a numeric ship arc.
 weapon:fighterWeapon('light-particle-gun',2,true,{firingArc:'standard-fighter-forward'}),
 flightLevelCombat:[{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}]
};
// Source: centauri razik light fighter.pdf, Ships of the Fleet, Version 2: 2E/SF.
export const RAZIK_FLIGHT_DATA={
 id:'centauri-razik-v2-2e-sf',name:'Razik Light Fighter',faction:'Centauri',class:'light fighter',serviceYear:2105,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints:30,fullFlightCombatPoints:180,
 rammingFactor:14,structureBoxes:8,jinkingLimit:10,freeThrust:14,initiativeBonus:20,offensiveBonus:5,
 defence:{forward:6,aft:6,port:5,starboard:5},
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 armour:{forward:1,port:2,starboard:2,aft:1},
 weapon:fighterWeapon('ultralight-particle-beam',2,true,{firingArc:'standard-fighter-forward'}),
 flightLevelCombat:[{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}]
};

// Source: Ships of the Fleet, centauri rutarian strike fighter.pdf, Version 2: 2E/SF, page 1.
// Enabled on development branch for regression verification.
export const RUTARIAN_FLIGHT_DATA={
 id:'centauri-rutarian-v2-2e-sf',name:'Rutarian Strike Fighter',faction:'Centauri',class:'medium fighter',serviceYear:2258,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints:75,fullFlightCombatPoints:450,
 rammingFactor:22,structureBoxes:11,jinkingLimit:8,freeThrust:10,initiativeBonus:18,offensiveBonus:5,
 defence:{forward:6,aft:6,port:4,starboard:4},
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 armour:{forward:4,port:3,starboard:3,aft:1},
 weapon:fighterWeapon('light-particle-gun',2,true,{firingArc:'standard-fighter-forward'}),
 alternateWeapon:fighterWeapon('ion-bolt',1,false),
 specialRules:{stealth:true,mutuallyExclusiveWeapons:true},
 flightLevelCombat:SENTRI_FLIGHT_DATA.flightLevelCombat.map(row=>({...row})),
 selectable:true
};

// Verified Razarik SCS (Version 2: 2E/SF); independent ballistic launches.
export const RAZARIK_FLIGHT_DATA={...RAZIK_FLIGHT_DATA,id:'centauri-razarik-v2-2e-sf',name:'Razarik Torpedo Fighter',combatPoints:35,fullFlightCombatPoints:210,freeThrust:12,offensiveBonus:4,deployment:'Rare',variantOf:RAZIK_FLIGHT_DATA.id,selectable:true,ammunitionWeapon:LIGHT_BALLISTIC_TORPEDO};
export {NIAL_SOURCE as NIAL_FLIGHT_DATA} from './nial-fighter-source.mjs';
import {NIAL_SOURCE} from './nial-fighter-source.mjs';
import {TISHAT_SOURCE} from './tishat-fighter-source.mjs';
import {TISHANN_SOURCE} from './tishann-fighter-source.mjs';
export {TISHANN_SOURCE as TISHANN_FLIGHT_DATA};
export {TISHAT_SOURCE as TISHAT_FLIGHT_DATA};
// Official Narn Ships of the Fleet, Version 2 (Gorith) / 3 (Frazi).
// The same linked-gun, six-fighter, movement and flight hit chart engine is used.
const narnFighter=(id,name,serviceYear,combatPoints,rammingFactor,structureBoxes,jinkingLimit,freeThrust,initiativeBonus,offensiveBonus,fore,side,sideArmour,weaponId,sha256,revision)=>({
 id,name,faction:'Narn Regime',class:name.includes('Heavy')?'heavy fighter':'medium fighter',serviceYear,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints,fullFlightCombatPoints:6*combatPoints,rammingFactor,structureBoxes,jinkingLimit,freeThrust,initiativeBonus,offensiveBonus,
 defence:{forward:fore,aft:fore,port:side,starboard:side},armour:{forward:2,aft:2,port:sideArmour,starboard:sideArmour},
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 weapon:fighterWeapon(weaponId,2,true,{firingArc:'standard-fighter-forward'}),
 flightLevelCombat:SENTRI_FLIGHT_DATA.flightLevelCombat.map(x=>({...x})),selectable:true,
 source:{publication:'Agents of Gaming — Ships of the Fleet',revision,page:1,sha256}
});
export const GORITH_FLIGHT_DATA=narnFighter('narn-gorith-v2-2e-sf','Gorith Medium Fighter',2210,40,18,10,8,12,18,5,7,9,2,'fighter-light-particle-beam','514ffb762a9ebec246eea00c9e3648c01904bc2f66da9b8a7a43bde27aff483c','2: 2E/SF');
export const FRAZI_FLIGHT_DATA=narnFighter('narn-frazi-v3-2e-sf','Frazi Heavy Fighter',2249,58,22,12,6,10,16,4,6,8,3,'paired-particle-gun','8a06cac0145ed25290d65fc2f3bd301e3599bc5b57ef6494380ef299fb041450','3: 2E/SF');
import {TARZA_SOURCE} from './tarza-fighter-source.mjs';
export {TARZA_SOURCE as TARZA_FLIGHT_DATA};

// Source: Raiders and Privateers PDF pp54–55, original printed fighter sheets.
// Staged until special equipment and source artwork integration are reviewed.
const raiderFighter=(id,name,cls,year,cp,ram,boxes,jink,thrust,init,off,side,frontArmour,sideArmour,weaponId,page,revision)=>({
 id,name,faction:'Raiders',class:cls,serviceYear:year,combatPoints:cp,fullFlightCombatPoints:cp*6,
 fighterCount:6,flightsPerPrintedSheet:8,rammingFactor:ram,structureBoxes:boxes,jinkingLimit:jink,freeThrust:thrust,initiativeBonus:init,offensiveBonus:off,
 defence:{forward:5,aft:5,port:side,starboard:side},armour:{forward:frontArmour,aft:0,port:sideArmour,starboard:sideArmour},
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 weapon:fighterWeapon(weaponId,2,true,{firingArc:'standard-fighter-forward'}),
 flightLevelCombat:SENTRI_FLIGHT_DATA.flightLevelCombat.map(x=>({...x})),selectable:true,
 source:{publication:'Agents of Gaming — Raiders and Privateers',page,revision,sha256:'5f03cc4e848d25d5b46acb89ebcf3c79194ec930315857b50b402e6536e44635'}
});
export const DELTA_V_SOURCE=raiderFighter('raider-delta-v-v2-2e-rpp','Delta-V Light Fighter','light fighter',2190,32,11,7,10,9,20,3,5,2,1,'light-particle-gun',54,'2: 2E/RPP');
export const DELTA_V_BEAM_SOURCE={...DELTA_V_SOURCE,id:'raider-delta-v-beam-v2-2e-rpp',name:'Delta-V Light Fighter (Ultralight Particle Beam)',variantOf:DELTA_V_SOURCE.id,combatPoints:28,fullFlightCombatPoints:168,weapon:fighterWeapon('ultralight-particle-beam',2,true,{firingArc:'standard-fighter-forward'}),selectable:false};
export const DOUBLE_V_SOURCE={...raiderFighter('raider-double-v-v1-2e-rpp','Double-V Medium Fighter','medium fighter',2236,48,17,10,8,10,18,4,7,3,2,'fighter-light-particle-beam',55,'1: 2E/RPP'),navigatorOption:{points:10,initiativeBonus:1,missileGuidance:true},optionalNavigator:{combatPointsEach:10},ammunitionWeapon:{...BASIC_FIGHTER_MISSILE,capacity:2,launchRate:1,oneTargetPerFighter:true},specialRules:{externalRailSlots:2}};

// Visually verified Ships of the Fleet 1-2, PDF pages 265 and 276.
const leagueFighter=(id,name,faction,cls,year,ram,boxes,jink,thrust,init,off,fore,side,armour,weapon,page)=>({
 id,name,faction,class:cls,serviceYear:year,combatPoints:40,fullFlightCombatPoints:240,
 fighterCount:6,flightsPerPrintedSheet:8,rammingFactor:ram,structureBoxes:boxes,jinkingLimit:jink,freeThrust:thrust,initiativeBonus:init,offensiveBonus:off,
 defence:{forward:fore,aft:fore,port:side,starboard:side},armour,
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 weapon,flightLevelCombat:SENTRI_FLIGHT_DATA.flightLevelCombat.map(x=>({...x})),selectable:true,
 source:{publication:'Agents of Gaming — Ships of the Fleet',revision:'2: 2E/SF',page,sha256:'c3bd6bed4dcf2c66ce7dee3acab6429b2d377cde78fa232585644c8e65bb56e2'}
});
export const STAR_SNAKE_SOURCE=leagueFighter('drazi-star-snake-v2-2e-sf','Star Snake Light Fighter','Drazi','light fighter',2110,12,8,10,13,22,5,6,8,{forward:1,aft:1,port:1,starboard:1},fighterWeapon('light-particle-gun',2,true,{name:'Light Particle Blaster',class:'Particle',damage:'1d3+5',rangePenaltyPerHex:-2,firingArc:'standard-fighter-forward'}),265);
export const KOIST_SOURCE=leagueFighter('gaim-koist-v2-2e-sf','Koist Medium Fighter','Gaim','medium fighter',2252,20,11,8,10,18,4,7,8,{forward:2,aft:1,port:3,starboard:3},fighterWeapon('fighter-light-particle-beam',2,true,{firingArc:'standard-fighter-forward'}),276);

export const ITTAKA_SOURCE={...leagueFighter('gaim-ittaka-v3-2e-s6',"It'Taka Assault Shuttle",'Gaim','medium fighter',2251,20,12,0,9,9,2,8,7,{forward:2,aft:2,port:2,starboard:2},fighterWeapon('fighter-light-particle-beam',1,false,{firingArc:'standard-fighter-forward'}),1),combatPoints:30,fullFlightCombatPoints:180,selectable:false,source:{publication:"Gaim It'Taka Assault Shuttles",revision:'3: 2E/S6',page:1}};
export const TFS_FIGHTER_IDS=Object.freeze([DELTA_V_SOURCE.id,DOUBLE_V_SOURCE.id,GORITH_FLIGHT_DATA.id,STAR_SNAKE_SOURCE.id,KOIST_SOURCE.id]);
export const FREEDOM_DEFAULT_FIGHTERS=Object.freeze(Object.fromEntries(TFS_FIGHTER_IDS.map((id,i)=>[id,i===0?4:1])));
export const FIGHTER_CATALOG=Object.freeze([ITTAKA_SOURCE,STAR_SNAKE_SOURCE,KOIST_SOURCE,DELTA_V_SOURCE,DOUBLE_V_SOURCE,DELTA_V_BEAM_SOURCE,SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA,RUTARIAN_FLIGHT_DATA,RAZARIK_FLIGHT_DATA,SITARA_FLIGHT_DATA,NIAL_SOURCE,TISHAT_SOURCE,TISHANN_SOURCE,GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA,TARZA_SOURCE,VORLON_HEAVY_FIGHTER_SOURCE,VORLON_ASSAULT_FIGHTER_STAGED,SHADOW_MEDIUM_FIGHTER_SOURCE,...EARTH_FIGHTER_CATALOG,...CENTAURI_HISTORICAL_CONFIGURATIONS.filter(f=>f.selectable!==false)]);
const factionAliases=Object.freeze({'Centauri':'Centauri Republic'});
const factionKey=value=>factionAliases[value]||value;
// Server-owned, isolated test profiles. These never enter the purchase catalogue.
let fighterScope=()=>null;
export function setFighterScopeResolver(resolve){fighterScope=resolve;}
export function fighterFlightData(id){
 const data=(typeof id==='string'&&id.startsWith('custom-test:')?fighterScope()?.get(id):null)??FIGHTER_CATALOG.find(x=>x.id===id)??historicalCentauriFighter(id)??(id===VORLON_ASSAULT_FIGHTER_STAGED.id?VORLON_ASSAULT_FIGHTER_STAGED:null);
 if(!data)throw new RangeError('unknown fighter type');
 return data;
}
// The publisher FAQ expressly permits the reviewed Vorlon Assault Fighter
// to use normal Vorlon fighter bays, occupying two boxes, without catapults.
// Restrict the exception to the already reviewed single-bay carrier profiles.
export function fighterHangarBoxCost(f){
 return isVorlonAssaultFighter(f)&&f.specialRules?.hangarBoxesPerFighter===2&&f.specialRules?.usesCatapult===false?2:1;
}
export function fighterComplementBoxes(flights){
 return (flights??[]).reduce((n,f)=>n+f.fighters.length*fighterHangarBoxCost(fighterFlightData(f.flightType)),0);
}
export function itTakaSpecialistEligible(ship){return ship?.id==='civilian-freedom-station-2258'&&ship.serviceYear>=ITTAKA_SOURCE.serviceYear&&hasIndependentBays(ship)&&ship.hangar.bays.some(b=>b.fighterInstallation==='internal'&&b.fighters>=ITTAKA_SOURCE.fighterCount&&bayAcceptsFighter(ship,b,ITTAKA_SOURCE));}
export function fighterAllowedInHangar(ship,f){
 if(f?.id===ITTAKA_SOURCE.id)return itTakaSpecialistEligible(ship);
 // Shadow fighters are essence purchases, not normal hangar occupants.
 // Do not open the ordinary hangar path on a staged Fighter Bomb profile.
 if(isShadowFighter(f)||hasFighterBombCarrier(ship))return false;
 if(isVorlonAssaultFighter(f))return fighterHangarBoxCost(f)===2&&reviewedVorlonFighterCarrier(ship)&&ship.hangar.fighters>=2;
 const h=ship?.hangar;
 // Freedom Station is independent; permit conventional contemporary six-craft flights.
 // Keep this exception hull-specific, not a blanket Civilian faction exemption.
 const freedom=['civilian-freedom-station','civilian-freedom-station-2258'].includes(ship?.id)&&TFS_FIGHTER_IDS.includes(f?.id)&&f.selectable!==false&&f.serviceYear<=ship.serviceYear;
 return !!(h?.fighters&&f&&earthFighterCompatible(ship,f)&&(['civilian-freedom-station','civilian-freedom-station-2258'].includes(ship.id)?freedom:ship.id==='tfs-system-monitor-v2-2e-sf2'?TFS_FIGHTER_IDS.slice(1).includes(f.id)&&f.selectable!==false:factionKey(f.faction)===factionKey(ship.faction))&&(!Array.isArray(h.allowedFighterIds)||h.allowedFighterIds.includes(f.id))&&(!h.allowedFighterClass||h.allowedFighterClass===f.class)&&(!hasIndependentBays(ship)||h.bays.some(b=>bayAcceptsFighter(ship,b,f))));
}
// Shared purchase-unit accounting: ordinary flight = six boxes; reviewed
// super-heavy singleton = two. The same helper drives the fleet UI.
export const fighterPurchaseIsIndividual=f=>isShadowFighter(f)||f.fighterCount===1;
export const fighterPurchaseBoxCost=f=>isShadowFighter(f)?1:f.fighterCount*fighterHangarBoxCost(f);
export function fighterSelectionBoxes(selection={},exceptId=null){
 return Object.entries(selection).reduce((n,[id,count])=>id===exceptId||!count?n:n+count*fighterPurchaseBoxCost(fighterFlightData(id)),0);
}
export function fighterPurchaseLimit(ship,f,selection={},reserved=0){
 if(!Number.isSafeInteger(reserved)||reserved<0)return 0;
 if(isShadowFighter(f)){if(f.selectable===false||!reviewedShadowFighterCarrier(ship)||reserved!==0)return 0;return Math.max(0,ship.hangar.fighters-fighterSelectionBoxes(selection,f.id));}
 if(!fighterAllowedInHangar(ship,f))return 0;
 const total=Math.max(0,Math.floor(((ship.hangar?.fighters??0)-reserved-fighterSelectionBoxes(selection,f.id))/fighterPurchaseBoxCost(f)));
 if(!ship.hangar?.bays?.some(b=>b.fighterInstallation))return total;
 const bays=ship.hangar.bays.filter(b=>bayAcceptsFighter(ship,b,f));
 const capacity=bays.reduce((n,b)=>n+b.fighters,0);
 const used=Object.entries(selection).filter(([id,n])=>id!==f.id&&n&&bays.some(b=>bayAcceptsFighter(ship,b,fighterFlightData(id)))).reduce((n,[id,count])=>n+count*fighterPurchaseBoxCost(fighterFlightData(id)),0);
 return Math.min(total,Math.max(0,Math.floor((capacity-used)/fighterPurchaseBoxCost(f))));
}
export function fighterOptionsForCarrier(ship,{stagedAssault=false,stagedHistorical=false}={}){
 if(hasFighterBombCarrier(ship))return reviewedShadowFighterCarrier(ship)&&SHADOW_MEDIUM_FIGHTER_SOURCE.selectable!==false?[SHADOW_MEDIUM_FIGHTER_SOURCE]:[];
 const capacity=ship?.hangar?.fighters??0;
 const available=[...FIGHTER_CATALOG,...(stagedHistorical?CENTAURI_HISTORICAL_CONFIGURATIONS.filter(f=>f.selectable===false):[])].filter(f=>(f.selectable!==false||f.id===ITTAKA_SOURCE.id&&itTakaSpecialistEligible(ship)||stagedHistorical&&historicalCentauriFighter(f.id))&&(f.fighterCount===6||isVorlonAssaultFighter(f))&&capacity>=fighterPurchaseBoxCost(f)&&fighterAllowedInHangar(ship,f));
 return stagedAssault&&!available.some(f=>f.id===VORLON_ASSAULT_FIGHTER_STAGED.id)&&fighterAllowedInHangar(ship,VORLON_ASSAULT_FIGHTER_STAGED)?[...available,VORLON_ASSAULT_FIGHTER_STAGED]:available;
}
