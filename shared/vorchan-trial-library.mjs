import {shipWeapon} from './weapon-catalog.mjs';
// Official Centauri Vorchan Warship, Version 3: 2E/SF, single-page SCS.
// Printed values cross-checked against the original vector diagram and icon legend.
import {VORCHAN_SCS_IDENTIFICATION as SCS} from './vorchan-scs-identification.mjs';
import {CENTAURI_HIT_CHARTS} from './centauri-combat-data.mjs';
export const VORCHAN_LIBRARY_RECORD=Object.freeze({
 id:'centauri-vorchan-v3-2e-sf',faction:'Centauri Republic',
 name:'Vorchan Warship',class:'heavy_combat',source:{publication:'Centauri Vorchan Warship SCS',revision:'Version 3: 2E/SF',page:'1'},
 dataRevision:2,sensorStrength:SCS.systems.find(s=>s.id==='sensors').sensorStrength,
 serviceYear:2160,combatPoints:360,rammingFactor:135,jumpDelay:16,
 defence:{forward:12,aft:12,port:14,starboard:14},
 initiativeBonus:8,extraPower:4,engineEfficiency:{power:2,thrust:1},
 accelerationCost:2,pivotCost:[2,2],rollCost:[1,1],
 turnCost:[1,1,2,2,3,3,4,4,5,5,6,6],
 turnDelay:[1,1,1,2,2,2,3,3,3,4,4,4],
 hangar:{fighters:0,shuttles:2,shuttleThrust:4,shuttleDamageBoxes:10,shuttleArmour:0,shuttleDefence:[8,10]},
 weapons:[shipWeapon('plasma-accelerator',1),shipWeapon('twin-array',2)],
 weaponMounts:[
  {id:'plasma_forward',weaponId:'plasma-accelerator',mountNumber:1,section:'forward',armour:4,damageBoxes:SCS.systems.find(s=>s.id==='plasma_forward').boxes,arc:{verified:true,start:300,end:60,coverageDegrees:120,orientation:'forward',source:'Vorchan v3 SCS: reviewed canonical hex-lane sector'}},
  {id:'twin_nose_port',weaponId:'twin-array',mountNumber:2,section:'forward',armour:3,damageBoxes:6,arc:{verified:true,start:240,end:120,coverageDegrees:240,orientation:'forward',source:'Vorchan v3 SCS: reviewed canonical hex-lane sector'}},
  {id:'twin_nose_starboard',weaponId:'twin-array',mountNumber:3,section:'forward',armour:3,damageBoxes:6,arc:{verified:true,start:240,end:120,coverageDegrees:240,orientation:'forward',source:'Vorchan v3 SCS: reviewed canonical hex-lane sector'}}
 ],
 hitCharts:CENTAURI_HIT_CHARTS['centauri-vorchan-v3-2e-sf'],
 // Ship data is verified; full combat automation still has separate integration gaps.
 damageDiagram:{status:'verified',verifiedIndividualBoxes:true,verifiedArmour:true,sourceSha256:SCS.source.sha256,totalBoxes:281},
 completeForAutomaticCombat:true,supportedScenarios:['vorchan-clear-space-duel']
});
export function validateVorchanLibraryRecord(record){
 const problems=[];
 if(record.id!=='centauri-vorchan-v3-2e-sf')problems.push('wrong ship');
 if(record.extraPower!==4)problems.push('extra reactor power mismatch');
 if(record.engineEfficiency?.power!==2||record.engineEfficiency?.thrust!==1)problems.push('engine efficiency mismatch');
 if(record.accelerationCost!==2||record.initiativeBonus!==8)problems.push('movement/initiative mismatch');
 if(record.turnCost?.length!==12||record.turnDelay?.length!==12)problems.push('missing speed tables');
 if(record.weapons?.length!==2||record.weapons[0].mounts!==1||record.weapons[1].mounts!==2)problems.push('weapon inventory mismatch');
 if(!record.hitCharts?.forward||!record.hitCharts?.aft||!record.hitCharts?.primary)problems.push('hit charts missing');
 return {valid:problems.length===0,problems,automaticCombatReady:record.completeForAutomaticCombat===true&&record.damageDiagram?.verifiedIndividualBoxes===true&&record.damageDiagram?.verifiedArmour===true};
}
export function newVorchanTrialState(id,ownerId,q,r,facing){
 if(typeof id!=='string'||!id||typeof ownerId!=='string'||!ownerId||![q,r,facing].every(Number.isInteger)||facing<0||facing>5)throw new RangeError('Invalid trial ship');
 return {id,ownerId,libraryId:VORCHAN_LIBRARY_RECORD.id,shipDataRevision:VORCHAN_LIBRARY_RECORD.dataRevision,q,r,facing,speed:0,
  initiative:null,ew:{defensive:0,offensive:{}},power:{extraThrust:0,powerSpent:0},
  systemDamage:{},weaponsFired:{},version:0};
}
export function vorchanThrustPreview(purchased){
 if(!Number.isInteger(purchased)||purchased<0)throw new RangeError('Invalid thrust');
 return {purchased,powerRequired:purchased*VORCHAN_LIBRARY_RECORD.engineEfficiency.power,accelerationThrustPerSpeed:VORCHAN_LIBRARY_RECORD.accelerationCost};
}
