// Ships of the Fleet, Version 3: 2E/SF, Minbari Nial Heavy Fighters.
// Original graphical FCS in supplied minbari.zip, Ships of the Fleet.
// 2 + 4 x 3 damage boxes; same forward hex diagram as the Sentri.
import {fighterWeapon} from './weapon-catalog.mjs';
// Exact vector coordinates of all 768 distinct source cells, verified against page 1.
// Same flightTracks schema as Sitara, with the Nial's 2+4×3 structure arrangement.
const rect=(x,y)=>Object.freeze([x,y,x+9,y+9]);
const flightTracks=Object.freeze(Array.from({length:8},(_,i)=>{
 const col=i%2,row=Math.floor(i/2),y=253+131*row;
 return Object.freeze({flight:i+1,fighters:Object.freeze(Array.from({length:6},(_,j)=>{
  const x=101.25+290.25*col+36*j,damageBoxes=[rect(x-4.5,y),rect(x+4.5,y)];
  for(let r=1;r<=4;r++)for(const dx of [-9,0,9])damageBoxes.push(rect(x+dx,y+9*r));
  return Object.freeze({slot:j+1,damageBoxes:Object.freeze(damageBoxes),droppedOutRect:rect(x,y+49.5-.5*col),destroyedRect:rect(x,y+60.75-.5*col)});
 }))});
}));
export const NIAL_SOURCE=Object.freeze({
 id:'minbari-nial-v3-2e-sf',name:'Nial Heavy Fighter',faction:'Minbari',class:'heavy fighter',serviceYear:2050,
 fighterCount:6,flightsPerPrintedSheet:8,combatPoints:106,fullFlightCombatPoints:636,
 rammingFactor:30,structureBoxes:14,jinkingLimit:6,freeThrust:14,initiativeBonus:17,offensiveBonus:6,
 defence:Object.freeze({forward:6,aft:6,port:8,starboard:8}),
 turnCostDivisor:3,turnDelay:0,accelerationCost:1,decelerationCost:1,pivotCost:1,rollCost:1,
 armour:Object.freeze({forward:4,aft:4,port:4,starboard:4}),
 weapon:Object.freeze(fighterWeapon('light-fusion-cannon',3,true,{weaponClass:'molecular',firingArc:'standard-fighter-forward'})),
 flightLevelCombat:Object.freeze([{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}].map(Object.freeze)),
 specialRules:Object.freeze({graviticDrive:true,jammer:true}),
 source:Object.freeze({publication:'Agents of Gaming, Ships of the Fleet',revision:'Version 3: 2E/SF',reference:'Minbari/Ships of the Fleet/minbari nial heavy fighter.pdf, page 1',sha256:'9f1b5c92a25210489c40a1139f26473cfdda5983cb648927b778f08b26ee714f'}),
 scsImage:'/images/nial-v3-schematic.svg',flightTracks,presentation:'catalogue',selectable:true
});
