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
 weapon:{name:'Light Particle Gun',guns:2,linked:true,damage:'1d6+2',rangePenaltyPerHex:-2,fireControl:null,rateOfFire:'once per turn',firingArc:'standard-fighter-forward'},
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
 weapon:{name:'Ultralight Particle Beam',guns:2,linked:true,damage:'1d6+1',rangePenaltyPerHex:-2,fireControl:null,rateOfFire:'once per turn',firingArc:'standard-fighter-forward'},
 flightLevelCombat:[{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}]
};

export const FIGHTER_CATALOG=Object.freeze([SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA]);
const factionAliases=Object.freeze({'Centauri':'Centauri Republic'});
const factionKey=value=>factionAliases[value]||value;
export function fighterFlightData(id){
 const data=FIGHTER_CATALOG.find(x=>x.id===id);
 if(!data)throw new RangeError('unknown fighter type');
 return data;
}
export function fighterOptionsForCarrier(ship){
 if(!ship?.faction||!(ship.hangar?.fighters>=6))return [];
 return FIGHTER_CATALOG.filter(f=>factionKey(f.faction)===factionKey(ship.faction)&&f.fighterCount===6&&(!Array.isArray(ship.hangar.allowedFighterIds)||ship.hangar.allowedFighterIds.includes(f.id)));
}
