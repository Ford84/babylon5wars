// Ships of the Fleet, Version 3: 2E/SF, Minbari Nial Heavy Fighters.
// Original graphical FCS in supplied minbari.zip, Ships of the Fleet.
// 2 + 4 x 3 damage boxes; same forward hex diagram as the Sentri.
import LIGHT_FUSION_CANNON from './weapons/light-fusion-cannon.mjs';
export const NIAL_SOURCE=Object.freeze({
 id:'minbari-nial-v3-2e-sf',name:'Nial Heavy Fighter',faction:'Minbari',class:'heavy fighter',serviceYear:2050,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints:106,fullFlightCombatPoints:636,
 rammingFactor:30,structureBoxes:14,jinkingLimit:6,freeThrust:14,initiativeBonus:17,offensiveBonus:6,
 defence:Object.freeze({forward:6,aft:6,port:8,starboard:8}),
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 armour:Object.freeze({forward:4,aft:4,port:4,starboard:4}),
 weapon:Object.freeze({...LIGHT_FUSION_CANNON,name:'Light Fusion Cannon',weaponClass:'molecular',guns:3,linked:true,fireControl:null,interceptable:true,firingArc:'standard-fighter-forward'}),
 flightLevelCombat:Object.freeze([{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}].map(Object.freeze)),
 specialRules:Object.freeze({graviticDrive:true,jammer:true}),
 source:Object.freeze({publication:'Agents of Gaming, Ships of the Fleet',revision:'Version 3: 2E/SF',reference:'Minbari/Ships of the Fleet/minbari nial heavy fighter.pdf, page 1',sha256:'9f1b5c92a25210489c40a1139f26473cfdda5983cb648927b778f08b26ee714f'}),
 scsImage:'/images/nial-v3-schematic.svg',selectable:true
});
